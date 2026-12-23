/* WUM CS&IT Assistant: drop-in chat widget (vanilla JS, Shadow DOM, no dependencies)
 *
 * <script type="module" src="/chat-widget/wum-chat.js"
 *         data-kb="/data/wum-knowledge.json"
 *         data-endpoint="/chat-widget/server/chat.php"   (optional: omit for offline FAQ mode)
 *         data-name="CS&IT Assistant"></script>
 *
 * Modes: AI (endpoint answers) -> automatically falls back to OFFLINE (local FAQ search) if the
 * endpoint is missing or fails. Fonts (Thunder / Space Grotesk) are used if the host page loads them.
 */
import { buildIndex, search, detectIntent } from './search.js';

const script = document.currentScript || document.querySelector('script[data-kb][src*="wum-chat"]');
const BASE = new URL('.', import.meta.url);
const cfg = {
  kb: script?.dataset.kb || '/data/wum-knowledge.json',
  endpoint: script?.dataset.endpoint || '',
  name: script?.dataset.name || 'CS&IT Assistant',
  contactUrl: script?.dataset.contactUrl || '/contact/',
  faqUrl: script?.dataset.faqUrl || '/faq/',
  logo: script?.dataset.logo || '',
  open: script?.dataset.open === 'true'
};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE = 'wum-chat-v1';
const SUGGESTIONS = ['How do I apply?', 'BSCS eligibility', 'Where is the campus?', 'Contact admissions'];

let kb = null, index = null;
const state = { messages: [], busy: false, mode: cfg.endpoint ? 'ai' : 'offline' };

/* ---------- helpers ---------- */
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^(https?:|mailto:|tel:|\/)/i.test(u) ? u : '#';

// Tiny, safe markdown: **bold**, [text](url), "- " bullets, line breaks.
export function md(text) {
  const lines = esc(String(text)).split(/\n/);
  let html = '', inList = false;
  for (let line of lines) {
    const li = /^\s*[-•*]\s+(.*)$/.exec(line);
    if (li) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(li[1])}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    html += line.trim() ? `<p>${inline(line)}</p>` : '';
  }
  if (inList) html += '</ul>';
  return html;
}
function inline(s) {
  return s
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${safeUrl(u.replace(/&amp;/g, '&'))}" target="_blank" rel="noopener">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])([\w.+-]+@[\w-]+\.[\w.]+)/g, '$1<a href="mailto:$2">$2</a>')
    .replace(/(^|[\s(])(0\d{2}-\d{7})/g, '$1<a href="tel:$2">$2</a>');
}

const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(state.messages.slice(-30))); } catch {} };
const load = () => { try { return JSON.parse(sessionStorage.getItem(STORE) || '[]'); } catch { return []; } };

/* ---------- offline brain ---------- */
function contactActions(kind) {
  const c = kb?.contact?.channels || [];
  const g = c.find(x => x.id === 'general'), a = c.find(x => x.id === 'admissions');
  const loc = kb?.contact?.campuses?.[0];
  const acts = [];
  if (kind === 'phone') {
    if (a) acts.push({ label: 'Call admissions', href: 'tel:' + a.phone[0].replace(/-/g, '') });
    if (g) acts.push({ label: 'Call front desk', href: 'tel:' + g.phone[0].replace(/-/g, '') });
  }
  if (kind === 'email') {
    if (a) acts.push({ label: 'Email admissions', href: 'mailto:' + a.email });
    if (g) acts.push({ label: 'Email info desk', href: 'mailto:' + g.email });
  }
  if (kind === 'location' && loc) acts.push({ label: 'Open in Maps', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(loc.mapQuery) });
  if (kind === 'human' || kind === 'phone' || kind === 'email' || kind === 'location') acts.push({ label: 'Contact page', href: cfg.contactUrl });
  return acts;
}

function offlineAnswer(text) {
  const intent = detectIntent(text);
  const g = kb?.contact?.channels?.find(x => x.id === 'general');
  const a = kb?.contact?.channels?.find(x => x.id === 'admissions');
  if (intent === 'greeting') return { text: `Hello! I'm the ${cfg.name}. Ask me about admissions, programmes, campus life or how to reach us.`, chips: SUGGESTIONS };
  if (intent === 'thanks') return { text: "You're welcome! Anything else I can help with?" };
  if (intent === 'phone' && g && a) return { text: `**University front desk:** ${g.phone[0]}\n**Admissions:** ${a.phone.join(', ')}`, actions: contactActions('phone') };
  if (intent === 'email' && g && a) return { text: `**Admissions:** ${a.email}\n**General:** ${g.email}`, actions: contactActions('email') };
  if (intent === 'location') {
    const cs = kb?.contact?.campuses || [];
    return { text: cs.map(c => `**${c.name}:** ${c.address}`).join('\n'), actions: contactActions('location') };
  }
  if (intent === 'human') return { text: 'Of course. Our team can answer personally. Use the contact form and we will get back to you, or call the front desk.', actions: contactActions('human') };

  const hits = search(index, text, 3);
  if (!hits.length || hits[0].score < 2.2) {
    return { text: "I couldn't find that in my notes. A person can help better. Please use the contact page or call the university.", actions: contactActions('human'), chips: SUGGESTIONS };
  }
  const best = hits[0].item;
  const more = hits.slice(1).filter(h => h.score > hits[0].score * 0.6).map(h => h.item.q);
  return { text: best.a + (best.verify ? '\n\nPlease confirm this with the department before relying on it.' : ''), chips: more, actions: best.category === 'admissions' ? [{ label: 'Admissions portal', href: kb?.university?.admissionsPortal || '#' }] : [] };
}

/* ---------- AI endpoint ---------- */
async function aiAnswer() {
  const history = state.messages.filter(m => m.role === 'user' || m.role === 'assistant').slice(-10).map(({ role, content }) => ({ role, content }));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history }), signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.reply) throw new Error('empty');
    return { text: data.reply };
  } finally { clearTimeout(timer); }
}

/* ---------- UI ---------- */
const root = document.createElement('div');
root.id = 'wum-chat-root';
const shadow = root.attachShadow({ mode: 'open' });
shadow.innerHTML = `
<link rel="stylesheet" href="${new URL('wum-chat.css', BASE).href}">
<button class="launcher" aria-label="Open chat assistant" aria-expanded="false">
  <span class="ico ico-chat" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="currentColor"/></svg></span>
  <span class="ico ico-x" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></span>
  <span class="tip">Ask me anything</span>
</button>
<section class="panel" role="dialog" aria-label="${esc(cfg.name)}" aria-modal="false" hidden>
  <header>
    <div class="avatar">${cfg.logo ? `<img src="${esc(cfg.logo)}" alt="">` : '<span>CS</span>'}</div>
    <div class="title"><strong>${esc(cfg.name)}</strong><small class="mode"></small></div>
    <button class="reset" aria-label="Start a new conversation" title="New chat"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button class="close" aria-label="Close chat"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
  </header>
  <div class="log" role="log" aria-live="polite" tabindex="0"></div>
  <div class="chips" aria-label="Suggested questions"></div>
  <form class="composer" autocomplete="off">
    <input type="text" name="q" maxlength="500" placeholder="Type your question…" aria-label="Your question" dir="auto">
    <button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 11l18-8-8 18-2-8-8-2z" fill="currentColor"/></svg></button>
  </form>
  <p class="note">AI answers can be wrong. Confirm important details with the university.</p>
</section>`;
const $ = s => shadow.querySelector(s);
const launcher = $('.launcher'), panel = $('.panel'), log = $('.log'), chips = $('.chips'), form = $('.composer'), input = form.q;

function setMode() { $('.mode').textContent = state.mode === 'ai' ? 'AI assistant' : 'Quick answers'; }
function scrollDown() { log.scrollTo({ top: log.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' }); }

function addBubble(role, html, actions = []) {
  const el = document.createElement('div');
  el.className = 'msg ' + role;
  el.innerHTML = `<div class="bubble" dir="auto">${html}</div>`;
  if (actions.length) {
    const row = document.createElement('div'); row.className = 'actions';
    for (const a of actions) { const l = document.createElement('a'); l.href = safeUrl(a.href); l.textContent = a.label; if (/^http/.test(a.href)) { l.target = '_blank'; l.rel = 'noopener'; } row.append(l); }
    el.append(row);
  }
  log.append(el); scrollDown();
  return el;
}
function setChips(list) {
  chips.innerHTML = '';
  for (const c of (list || []).slice(0, 4)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.addEventListener('click', () => send(c)); chips.append(b); }
}
function typing() {
  const el = document.createElement('div'); el.className = 'msg bot typing';
  el.innerHTML = '<div class="bubble"><i></i><i></i><i></i></div>'; log.append(el); scrollDown(); return el;
}

async function revealBot(res) {
  const el = addBubble('bot', '', res.actions);
  const bubble = el.querySelector('.bubble');
  const words = res.text.split(/(\s+)/);
  if (reduceMotion || words.length > 160) { bubble.innerHTML = md(res.text); }
  else {
    let acc = '';
    for (let i = 0; i < words.length; i++) {
      acc += words[i];
      if (i % 2 === 0 || i === words.length - 1) { bubble.innerHTML = md(acc); scrollDown(); await new Promise(r => setTimeout(r, 22)); }
    }
  }
  setChips(res.chips);
}

async function send(text) {
  text = String(text || '').trim();
  if (!text || state.busy) return;
  state.busy = true; form.classList.add('busy');
  state.messages.push({ role: 'user', content: text });
  addBubble('user', esc(text)); setChips([]); input.value = '';
  const t = typing();
  let res;
  const intent = detectIntent(text);
  try {
    if (state.mode === 'ai' && !['greeting', 'thanks'].includes(intent)) {
      res = await aiAnswer();
      const extra = contactActions(intent);               // add handy buttons next to AI text
      if (extra.length) res.actions = extra;
    } else { res = offlineAnswer(text); await new Promise(r => setTimeout(r, reduceMotion ? 0 : 450)); }
  } catch (e) {
    console.warn('[wum-chat] AI unavailable, using offline answers:', e.message);
    state.mode = 'offline'; setMode();
    res = offlineAnswer(text);
  }
  t.remove();
  state.messages.push({ role: 'assistant', content: res.text });
  save();
  await revealBot(res);
  state.busy = false; form.classList.remove('busy'); input.focus({ preventScroll: true });
}

function openPanel(open) {
  panel.hidden = !open;
  launcher.setAttribute('aria-expanded', String(open));
  launcher.setAttribute('aria-label', open ? 'Close chat assistant' : 'Open chat assistant');
  root.classList.toggle('is-open', open);
  if (open) { requestAnimationFrame(() => panel.classList.add('in')); setTimeout(() => input.focus({ preventScroll: true }), 250); }
  else panel.classList.remove('in');
}
function resetChat() { state.messages = []; save(); log.innerHTML = ''; greet(); }
function greet() {
  addBubble('bot', md(`Hi! I'm the **${cfg.name}** for the Institute of Computer Science & IT, The Women University Multan.\nAsk me about admissions, programmes, faculty, campus life or contact details.`));
  setChips(SUGGESTIONS);
}

launcher.addEventListener('click', () => openPanel(panel.hidden));
$('.close').addEventListener('click', () => { openPanel(false); launcher.focus(); });
$('.reset').addEventListener('click', resetChat);
form.addEventListener('submit', e => { e.preventDefault(); send(input.value); });
shadow.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { openPanel(false); launcher.focus(); } });
// magnetic launcher
if (!reduceMotion && matchMedia('(pointer:fine)').matches) {
  window.addEventListener('mousemove', e => {
    const r = launcher.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    launcher.style.setProperty('--mx', d < 110 ? dx * 0.25 + 'px' : '0px');
    launcher.style.setProperty('--my', d < 110 ? dy * 0.25 + 'px' : '0px');
  }, { passive: true });
}
// let any element on the host page open the chat: <button data-open-chat>
document.addEventListener('click', e => { if (e.target.closest?.('[data-open-chat]')) { openPanel(true); } });
window.WUMChat = { open: () => openPanel(true), close: () => openPanel(false), ask: q => { openPanel(true); send(q); } };

/* ---------- boot ---------- */
(async function init() {
  try {
    kb = await (await fetch(cfg.kb)).json();
    index = buildIndex(kb.faq.items);
  } catch (e) { console.error('[wum-chat] could not load knowledge base', e); kb = { faq: { items: [] }, contact: {} }; index = buildIndex([]); }
  document.body.append(root); setMode();
  const prev = load();
  if (prev.length) { for (const m of prev) addBubble(m.role === 'user' ? 'user' : 'bot', m.role === 'user' ? esc(m.content) : md(m.content)); state.messages = prev; }
  else greet();
  if (cfg.open) openPanel(true);
})();
