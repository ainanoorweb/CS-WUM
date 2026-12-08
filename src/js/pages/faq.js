/**
 * FAQ — "The Filing Cabinet".
 * Hero (layered ? glyphs, ANY QUESTIONS?, typewriter search, popular chips) → the cabinet
 * (tabs, search, accordion cards, counter) → "Still stuck?" hand-off (assistant, contact, call)
 * with a scripted laptop mini-conversation. Data: public/data/wum-knowledge.json.
 */
import { initLenis, scrollTo } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$, whileVisible } from '../core/utils.js';
import { prefersReducedMotion, isTouch } from '../core/motion.js';
import { loadKB, esc, telHref } from '../core/knowledge.js';
import { initCursor } from '../core/cursor.js';
import { initMagnetic } from '../core/magnetic.js';
import { initCopy } from '../core/copy.js';
import { initPageTransition } from '../core/page-transition.js';
import { splitLetters, revealLetters, scrambleOnHover } from '../core/split-text.js';
import { initFaqCabinet } from '../components/faq-cabinet.js';
import { createFaqSearch } from '../components/faq-search.js';

const reduced = prefersReducedMotion();
const POPULAR = ['how-to-apply', 'bscs-eligibility', 'hostels', 'scholarships'];

initLenis();
initHeader();
initFooter();
initCopy();
initCursor();
initPageTransition();
scrambleOnHover($$('.site-header__links a'));

/** Ask the assistant; the widget loads after first paint, so wait for it if needed. */
function askAssistant(q) {
  const go = () => (q ? window.WUMChat.ask(q) : window.WUMChat.open());
  if (window.WUMChat) return go();
  let n = 0;
  const t = setInterval(() => { if (window.WUMChat || ++n > 40) { clearInterval(t); window.WUMChat && go(); } }, 150);
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-open-chat]')) { e.preventDefault(); askAssistant(); }
});

/* ---------------- hero ---------------- */
function heroMotion() {
  const hero = $('[data-fq-hero]');
  const title = $('[data-fq-title]');
  const marks = $$('[data-mark]');
  splitLetters(title);
  if (reduced) return;
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo('.fq-hero__glow', { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.4 }, 0)
    .fromTo(marks, { yPercent: 30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: (i) => [0.35, 0.6, 1][i], duration: 1.2, stagger: 0.12 }, 0.1)
    .add(revealLetters(title, { duration: 1, stagger: 0.035 }), 0.25)
    .fromTo(['.fq-hero__eyebrow', '.fq-hero__sub', '.fq-search', '.fq-popular'], { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08 }, 0.8);

  marks.forEach((m, i) => gsap.to(m.firstElementChild || m, { y: 14, rotation: i % 2 ? 4 : -4, duration: 3 + i * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  if (!isTouch()) {
    const movers = marks.map((m) => ({ x: gsap.quickTo(m, 'x', { duration: 1 }), y: gsap.quickTo(m, 'y', { duration: 1 }), d: +m.dataset.depth }));
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      movers.forEach((m) => { m.x(-nx * 80 * m.d); m.y(-ny * 50 * m.d); });
    });
  }
  gsap.to(marks, { yPercent: -30, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
}

/* faint grid of ? glyphs that slide away from the cursor */
function questionField() {
  const field = $('[data-qfield]');
  if (!field) return;
  const cols = 14, rows = 7;
  field.innerHTML = Array.from({ length: cols * rows }, (_, i) => `<span style="left:${((i % cols) + 0.5) / cols * 100}%;top:${(Math.floor(i / cols) + 0.5) / rows * 100}%">?</span>`).join('');
  if (reduced || isTouch()) return;
  const glyphs = $$('span', field).map((el) => ({ el, x: gsap.quickTo(el, 'x', { duration: 0.6 }), y: gsap.quickTo(el, 'y', { duration: 0.6 }) }));
  let rects = null;
  const measure = () => { rects = glyphs.map((g) => { const r = g.el.getBoundingClientRect(); return [r.left + r.width / 2 - (gsap.getProperty(g.el, 'x') || 0), r.top + r.height / 2 - (gsap.getProperty(g.el, 'y') || 0)]; }); };
  const hero = $('[data-fq-hero]');
  hero.addEventListener('pointerenter', measure);
  addEventListener('scroll', () => { rects = null; }, { passive: true });
  hero.addEventListener('pointermove', (e) => {
    if (!rects) measure();
    glyphs.forEach((g, i) => {
      const dx = rects[i][0] - e.clientX, dy = rects[i][1] - e.clientY;
      const d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 170);
      g.x(f ? (dx / d) * f * 34 : 0); g.y(f ? (dy / d) * f * 34 : 0);
    });
  });
}

/* placeholder types real questions from the JSON until the field gets focus */
function typewriter(input, questions) {
  if (reduced || !questions.length) return;
  let qi = 0, ci = 0, dir = 1, t = 0, stopped = false;
  const tick = () => {
    if (stopped) return;
    const q = questions[qi];
    ci += dir;
    input.placeholder = q.slice(0, ci) + (dir > 0 ? '▍' : '');
    let wait = dir > 0 ? 55 : 22;
    if (ci >= q.length) { dir = -1; wait = 1800; }
    if (ci <= 0) { dir = 1; qi = (qi + 1) % questions.length; wait = 350; }
    t = setTimeout(tick, wait);
  };
  const stop = () => { stopped = true; clearTimeout(t); input.placeholder = 'Search the questions'; };
  const start = () => { if (!stopped || input.value) return; stopped = false; ci = 0; dir = 1; tick(); };
  input.addEventListener('focus', stop);
  input.addEventListener('blur', start);
  whileVisible(input, () => { if (document.activeElement !== input && !input.value) { stopped = false; clearTimeout(t); tick(); } }, () => { stopped = true; clearTimeout(t); });
}

/* ---------------- search wiring ---------------- */
async function initSearch(kb, cabinet) {
  const form = $('[data-search]');
  const input = $('[data-search-input]');
  const clear = $('[data-search-clear]');
  const count = $('[data-search-count]');
  const emptyText = $('[data-empty-text]');
  const total = kb.faq.items.length;
  let engine = null;
  try { engine = await createFaqSearch(kb.faq.items); } catch (err) { console.error(err); }

  let timer = 0;
  const run = () => {
    const q = input.value.trim();
    clear.hidden = !q;
    if (!q || !engine) { cabinet.filter(null); count.textContent = ''; return; }
    const n = cabinet.filter(engine.query(q));
    count.textContent = n ? `${n} of ${total} answers match` : 'No answers match';
    emptyText.textContent = `We couldn't find “${q}”.`;
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
    const first = $('.fq-card:not([hidden])') || $('[data-empty]');
    scrollTo('#questions', { immediate: reduced });
    first?.querySelector('.fq-card__btn')?.focus({ preventScroll: true });
  });
  clear.addEventListener('click', () => { input.value = ''; run(); input.focus(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { input.value = ''; run(); } });

  // "/" focuses search from anywhere (not while typing elsewhere)
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
    input.focus();
    input.select();
  });

  $('[data-ask-query]').addEventListener('click', () => askAssistant(input.value.trim()));
  typewriter(input, kb.faq.items.slice(0, 8).map((i) => i.q));
}

/* ---------------- popular chips ---------------- */
function popular(kb, cabinet) {
  const ul = $('[data-popular]');
  const items = POPULAR.map((id) => kb.faq.items.find((i) => i.id === id)).filter(Boolean);
  ul.innerHTML = items.map((i) => `<li><a class="fq-chip" href="#q-${esc(i.id)}" data-pop="${esc(i.id)}">${esc(i.q)}</a></li>`).join('');
  ul.addEventListener('click', (e) => {
    const a = e.target.closest('[data-pop]');
    if (!a) return;
    e.preventDefault();
    history.replaceState(null, '', `#q-${a.dataset.pop}`);
    cabinet.reveal(a.dataset.pop);
  });
}

/* ---------------- still stuck ---------------- */
function stuck(kb) {
  const adm = kb.contact.channels.find((c) => c.id === 'admissions');
  const phone = adm?.phone?.[0];
  const text = $('[data-call-text]'), acts = $('[data-call-acts]');
  if (phone) {
    text.innerHTML = `Admissions Office: <b>${esc(phone)}</b>`;
    acts.innerHTML = `<a class="btn-ink" href="${telHref(phone)}" data-cursor="CALL">Call</a><button class="btn-ghost" type="button" data-copy="${esc(phone)}" data-cursor="COPY">Copy number</button>`;
  } else {
    $('[data-call-tile]').hidden = true;
  }

  // scripted mini-conversation, using a real question and the start of its real answer
  const item = kb.faq.items.find((i) => i.id === 'how-to-apply') || kb.faq.items[0];
  const answer = item.a.split(/(?<=\.)\s/)[0];
  const log = $('[data-demo-log]');
  const bubble = (who, html) => { const b = document.createElement('div'); b.className = `fq-chat__msg fq-chat__msg--${who}`; b.innerHTML = html; log.append(b); return b; };
  if (reduced) { bubble('me', esc(item.q)); bubble('bot', esc(answer)); return; }

  let tl = null;
  const play = () => {
    log.innerHTML = '';
    const me = bubble('me', '');
    const dots = bubble('bot', '<span class="fq-dots"><i></i><i></i><i></i></span>');
    const bot = bubble('bot', esc(answer));
    gsap.set([me, dots, bot], { autoAlpha: 0, y: 10 });
    const typed = { n: 0 };
    tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2, onRepeat: () => { me.textContent = ''; } })
      .to(me, { autoAlpha: 1, y: 0, duration: 0.3 })
      .to(typed, { n: item.q.length, duration: item.q.length * 0.05, ease: 'none', onUpdate: () => { me.textContent = item.q.slice(0, Math.round(typed.n)); } })
      .to(dots, { autoAlpha: 1, y: 0, duration: 0.3 }, '+=0.3')
      .to(dots, { autoAlpha: 0, duration: 0.2, display: 'none' }, '+=1.1')
      .to(bot, { autoAlpha: 1, y: 0, duration: 0.5 })
      .to([me, bot], { autoAlpha: 0, duration: 0.4 }, '+=4')
      .set(dots, { display: '' });
  };
  play();
  whileVisible(log, () => tl?.play(), () => tl?.pause());

  // entrance: the laptop rises and tilts to face the camera, tiles stagger in
  gsap.fromTo('[data-fq-laptop] .fq-laptop__device', { y: 120, rotationX: 38, autoAlpha: 0 }, { y: 0, rotationX: 0, autoAlpha: 1, duration: 1.3, ease: 'power3.out', scrollTrigger: { trigger: '.fq-stuck', start: 'top 70%' } });
  gsap.fromTo('.fq-tile', { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12, duration: 0.8, scrollTrigger: { trigger: '.fq-stuck', start: 'top 70%' } });
}

/* after 12 s with no interaction, the chat launcher bounces once with a hint (once per session) */
function launcherHint() {
  if (reduced) return;
  const KEY = 'wum-faq-hint';
  try { if (sessionStorage.getItem(KEY)) return; } catch {}
  let timer = 0;
  const reset = () => { clearTimeout(timer); timer = setTimeout(fire, 12000); };
  const stop = () => { clearTimeout(timer); ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => removeEventListener(ev, reset)); };
  function fire() {
    const sr = document.getElementById('wum-chat-root')?.shadowRoot;
    const launcher = sr?.querySelector('.launcher');
    if (!launcher || launcher.getAttribute('aria-expanded') === 'true') return;
    stop();
    try { sessionStorage.setItem(KEY, '1'); } catch {}
    const tip = launcher.querySelector('.tip');
    const old = tip?.textContent;
    if (tip) { tip.textContent = "Can't find it? Ask me."; tip.style.opacity = '1'; tip.style.transform = 'none'; }
    launcher.animate([{ translate: '0 0' }, { translate: '0 -18px' }, { translate: '0 0' }, { translate: '0 -7px' }, { translate: '0 0' }], { duration: 900, easing: 'ease-out' });
    setTimeout(() => { if (tip) { tip.style.opacity = ''; tip.style.transform = ''; tip.textContent = old; } }, 5000);
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, reset, { passive: true }));
  reset();
}

/* ---------------- section headings ---------------- */
function sectionMotion() {
  if (reduced) return;
  $$('[data-split]').forEach((h) => {
    splitLetters(h);
    ScrollTrigger.create({ trigger: h, start: 'top 85%', once: true, onEnter: () => revealLetters(h) });
  });
}

/* ---------------- boot ---------------- */
heroMotion();
questionField();
sectionMotion();
launcherHint();

loadKB().then(async (kb) => {
  const cabinet = initFaqCabinet(kb, { onAsk: askAssistant });
  popular(kb, cabinet);
  stuck(kb);
  await initSearch(kb, cabinet);
  initMagnetic();
  ScrollTrigger.refresh();
  // deep link: /faq/#q-<id> opens and highlights that answer
  const id = decodeURIComponent(location.hash).match(/^#q-(.+)$/)?.[1];
  if (id) setTimeout(() => cabinet.reveal(id), reduced ? 0 : 400);
}).catch((err) => {
  console.error(err);
  $('[data-faq-list]').innerHTML = `<li class="fq-fail">The questions couldn't load. Please refresh, or <a href="${import.meta.env.BASE_URL}contact/">contact us</a>.</li>`;
});
