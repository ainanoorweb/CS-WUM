/**
 * FAQ "filing cabinet": category tabs (Flip drawer re-order + sliding yellow indicator),
 * accordion cards (spring open, paper slide, staggered lines, cursor tilt), helpful votes
 * (stored on this device only), copy deep link (#q-<id>), verify pill, sticky "07 / 22" counter.
 * Everything renders from kb.faq — categories and items in JSON order.
 */
import { gsap, ScrollTrigger, Flip } from '../core/gsap.js';
import { $, $$ } from '../core/utils.js';
import { prefersReducedMotion, isTouch, isMobile } from '../core/motion.js';
import { esc, telHref } from '../core/knowledge.js';
import { showToast } from '../core/copy.js';
import { scrollTo } from '../core/lenis.js';
import { highlight } from './faq-search.js';

const BASE = import.meta.env.BASE_URL || '/';
const VOTES = 'wum-faq-votes';
const pad = (n) => String(n).padStart(2, '0');

/** Plain answer text → safe HTML with emails, phones, site addresses and page names linked. */
function linkify(text) {
  let h = esc(text);
  h = h.replace(/\b([\w.+-]+@[\w-]+(?:\.[\w-]+)+)\b/g, '<a href="mailto:$1" data-cursor="SEND">$1</a>');
  h = h.replace(/(^|[\s(])((?:[a-z0-9-]+\.)*wum\.edu\.pk(?:\/[\w\-/]*)?)(?=[\s).,]|$)/gi, (m, pre, url) => (/@/.test(pre) ? m : `${pre}<a href="https://${url}" target="_blank" rel="noopener" data-cursor="OPEN">${url}</a>`));
  h = h.replace(/\b(0\d{2}-\d{7})\b/g, (m) => `<a href="${telHref(m)}" data-cursor="CALL">${m}</a>`);
  h = h.replace(/\bFaculty page\b/g, `<a href="${BASE}faculty/">Faculty page</a>`);
  h = h.replace(/\bcontact form\b/g, `<a href="${BASE}contact/#letter">contact form</a>`);
  return h;
}
const readVotes = () => { try { return JSON.parse(localStorage.getItem(VOTES) || '{}'); } catch { return {}; } };

export function initFaqCabinet(kb, { onAsk } = {}) {
  const reduced = prefersReducedMotion();
  const { categories, items } = kb.faq;
  const list = $('[data-faq-list]');
  const tabs = $('[data-tabs]');
  const ind = $('[data-tab-ind]');
  const empty = $('[data-empty]');
  const sources = kb._meta?.sources || {};
  const votes = readVotes();
  const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));

  /* ---------- cards ---------- */
  list.innerHTML = items.map((it, i) => {
    const v = votes[it.id];
    const src = sources[it.source];
    return `<li class="fq-card" id="q-${esc(it.id)}" data-id="${esc(it.id)}" data-cat="${esc(it.category)}">
      <div class="fq-card__tab" aria-hidden="true"></div>
      <h3 class="fq-card__head">
        <button class="fq-card__btn" type="button" aria-expanded="false" aria-controls="a-${esc(it.id)}" id="b-${esc(it.id)}">
          <span class="fq-card__num" data-num>${pad(i + 1)}</span>
          <span class="fq-card__q" data-q>${esc(it.q)}</span>
          <span class="fq-card__cat">${esc(catLabel[it.category] || '')}</span>
          <span class="fq-card__plus" aria-hidden="true"><i></i><i></i></span>
        </button>
      </h3>
      <div class="fq-card__panel" id="a-${esc(it.id)}" role="region" aria-labelledby="b-${esc(it.id)}" hidden>
        <div class="fq-card__paper">
          ${it.verify ? '<p class="fq-verify">Please confirm with the department</p>' : ''}
          <p class="fq-card__a" data-a>${linkify(it.a)}</p>
          ${src ? `<p class="fq-card__src">Source: <a href="${esc(src)}" target="_blank" rel="noopener">${esc(src.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 48))}${src.length > 60 ? '…' : ''}</a></p>` : ''}
          <div class="fq-card__foot">
            <div class="fq-help" role="group" aria-label="Was this helpful?">
              <span class="fq-help__label">Was this helpful?</span>
              <button class="fq-help__btn" type="button" data-vote="up" aria-pressed="${v === 'up'}"><span aria-hidden="true">👍</span><span class="visually-hidden">Yes</span></button>
              <button class="fq-help__btn" type="button" data-vote="down" aria-pressed="${v === 'down'}"><span aria-hidden="true">👎</span><span class="visually-hidden">No</span></button>
            </div>
            <button class="fq-link" type="button" data-copy-link data-cursor="COPY">Copy link</button>
          </div>
          <div class="fq-help__more" data-more ${v === 'down' ? '' : 'hidden'}>
            <p>Sorry about that. Try these:</p>
            <button class="btn-ink" type="button" data-ask="${esc(it.q)}">Ask the assistant</button>
            <a class="btn-ghost" href="${BASE}contact/#letter">Contact us</a>
          </div>
        </div>
      </div>
    </li>`;
  }).join('');
  const cards = $$('.fq-card', list);
  const byId = Object.fromEntries(cards.map((c) => [c.dataset.id, c]));

  /* ---------- open / close ---------- */
  function setOpen(card, open, { instant = false } = {}) {
    const btn = $('.fq-card__btn', card);
    const panel = $('.fq-card__panel', card);
    if ((btn.getAttribute('aria-expanded') === 'true') === open) return;
    btn.setAttribute('aria-expanded', String(open));
    card.classList.toggle('is-open', open);
    gsap.killTweensOf([panel, $('.fq-card__paper', card)]);
    if (open) {
      panel.hidden = false;
      if (reduced || instant) { gsap.set(panel, { height: 'auto' }); return; }
      const lines = $$('.fq-card__paper > *', card);
      gsap.fromTo(panel, { height: 0 }, { height: 'auto', duration: 0.7, ease: 'power4.out', onComplete: () => ScrollTrigger.refresh() });
      gsap.fromTo($('.fq-card__paper', card), { yPercent: 18 }, { yPercent: 0, duration: 0.7, ease: 'power3.out' });
      gsap.fromTo(lines, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, delay: 0.1 });
    } else {
      if (reduced || instant) { panel.hidden = true; return; }
      gsap.to(panel, { height: 0, duration: 0.45, ease: 'power3.inOut', onComplete: () => { panel.hidden = true; ScrollTrigger.refresh(); } });
    }
  }
  const toggle = (card) => {
    const open = !card.classList.contains('is-open');
    if (open && isMobile()) cards.forEach((c) => c !== card && setOpen(c, false)); // one at a time on phones
    setOpen(card, open);
    if (open) history.replaceState(null, '', `#q-${card.dataset.id}`);
  };

  list.addEventListener('click', (e) => {
    const card = e.target.closest('.fq-card');
    if (!card) return;
    if (e.target.closest('.fq-card__btn')) return toggle(card);
    const vote = e.target.closest('[data-vote]');
    if (vote) return castVote(card, vote);
    if (e.target.closest('[data-copy-link]')) return copyLink(card);
    const ask = e.target.closest('[data-ask]');
    if (ask) return onAsk?.(ask.dataset.ask);
  });

  // arrow keys move between visible question buttons; Home/End jump
  list.addEventListener('keydown', (e) => {
    if (!e.target.classList.contains('fq-card__btn')) return;
    const btns = cards.filter((c) => !c.hidden).map((c) => $('.fq-card__btn', c));
    const i = btns.indexOf(e.target);
    const go = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: btns.length - 1 }[e.key];
    if (go === undefined) return;
    e.preventDefault();
    btns[(go + btns.length) % btns.length]?.focus();
  });

  /* ---------- helpful ---------- */
  function castVote(card, btn) {
    const id = card.dataset.id;
    const v = btn.dataset.vote;
    const now = votes[id] === v ? null : v;
    if (now) votes[id] = now; else delete votes[id];
    try { localStorage.setItem(VOTES, JSON.stringify(votes)); } catch {}
    $$('[data-vote]', card).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vote === now)));
    const more = $('[data-more]', card);
    more.hidden = now !== 'down';
    if (now === 'up') { showToast('Thanks for the feedback.'); sparkle(btn); }
    if (now === 'down' && !reduced) gsap.from(more, { y: 10, autoAlpha: 0, duration: 0.4 });
  }
  function sparkle(btn) {
    if (reduced) return;
    const r = btn.getBoundingClientRect();
    for (let i = 0; i < 8; i++) {
      const s = document.createElement('span');
      s.className = 'fq-spark';
      s.style.left = r.left + r.width / 2 + 'px';
      s.style.top = r.top + r.height / 2 + 'px';
      document.body.append(s);
      const a = (i / 8) * Math.PI * 2;
      gsap.to(s, { x: Math.cos(a) * 34, y: Math.sin(a) * 34, scale: 0, duration: 0.7, ease: 'power2.out', onComplete: () => s.remove() });
    }
  }

  /* ---------- deep links ---------- */
  async function copyLink(card) {
    const url = `${location.origin}${location.pathname}#q-${card.dataset.id}`;
    try { await navigator.clipboard.writeText(url); showToast('Link copied'); } catch { showToast(url); }
    document.dispatchEvent(new CustomEvent('cursor:flash', { detail: 'COPIED' }));
  }
  function reveal(id, { focus = true } = {}) {
    const card = byId[id];
    if (!card) return false;
    if (card.hidden) { setCategory('all'); }
    setOpen(card, true, { instant: true });
    const y = card.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80) - 90;
    scrollTo(y, { immediate: reduced });
    card.classList.remove('is-pulse'); void card.offsetWidth; card.classList.add('is-pulse');
    if (focus) setTimeout(() => $('.fq-card__btn', card).focus({ preventScroll: true }), reduced ? 0 : 900);
    return true;
  }

  /* ---------- category tabs ---------- */
  const counts = Object.fromEntries(categories.map((c) => [c.id, items.filter((i) => i.category === c.id).length]));
  const tabDefs = [{ id: 'all', label: 'All', n: items.length }, ...categories.map((c) => ({ ...c, n: counts[c.id] }))];
  tabs.insertAdjacentHTML('beforeend', tabDefs.map((t, i) => `<button class="fq-tab" type="button" role="tab" id="tab-${t.id}" aria-selected="${i === 0}" aria-controls="questions-list" tabindex="${i === 0 ? 0 : -1}" data-cat="${t.id}">${esc(t.label)} <span class="fq-tab__n">${t.n}</span></button>`).join(''));
  list.id = 'questions-list';
  list.setAttribute('role', 'tabpanel');
  list.setAttribute('aria-labelledby', 'tab-all');
  const tabBtns = $$('.fq-tab', tabs);
  let category = 'all';
  let filter = null; // search result

  function moveInd(btn, instant) {
    const r = btn.getBoundingClientRect(), p = tabs.getBoundingClientRect();
    gsap.to(ind, { x: r.left - p.left + tabs.scrollLeft, width: r.width, duration: instant || reduced ? 0 : 0.5, ease: 'power3.out' });
  }
  function apply({ animate = true } = {}) {
    const state = !reduced && animate ? Flip.getState(cards) : null;
    let shown = 0;
    // search order first when searching, otherwise JSON order
    const order = filter ? [...filter.order, ...cards.map((c) => c.dataset.id).filter((id) => !filter.ids.has(id))] : cards.map((c) => c.dataset.id);
    order.forEach((id) => list.append(byId[id]));
    cards.forEach((c) => {
      const ok = (category === 'all' || c.dataset.cat === category) && (!filter || filter.ids.has(c.dataset.id));
      c.hidden = !ok;
      if (ok) $('[data-num]', c).textContent = pad(++shown);
      highlight($('[data-q]', c), filter?.terms);
      highlight($('[data-a]', c), filter?.terms);
    });
    empty.hidden = shown > 0;
    total = shown;
    updateCounter();
    if (state) Flip.from(state, { duration: 0.6, ease: 'power3.inOut', stagger: 0.02, absolute: true, onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.5 }), onLeave: (els) => gsap.to(els, { autoAlpha: 0, duration: 0.25 }), onComplete: () => ScrollTrigger.refresh() });
    else ScrollTrigger.refresh();
    return shown;
  }
  function setCategory(id, { focus = false } = {}) {
    category = id;
    tabBtns.forEach((b) => {
      const on = b.dataset.cat === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) { moveInd(b); list.setAttribute('aria-labelledby', b.id); if (focus) b.focus(); }
    });
    apply();
  }
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('.fq-tab');
    if (b) setCategory(b.dataset.cat);
  });
  tabs.addEventListener('keydown', (e) => {
    const i = tabBtns.findIndex((b) => b.dataset.cat === category);
    const go = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabBtns.length - 1 }[e.key];
    if (go === undefined) return;
    e.preventDefault();
    setCategory(tabBtns[(go + tabBtns.length) % tabBtns.length].dataset.cat, { focus: true });
  });
  addEventListener('resize', () => moveInd(tabBtns.find((b) => b.dataset.cat === category), true));
  requestAnimationFrame(() => moveInd(tabBtns[0], true));

  /* ---------- counter ---------- */
  const now = $('[data-counter-now]'), tot = $('[data-counter-total]'), bar = $('[data-counter-bar]');
  let total = items.length, current = 1;
  function updateCounter() {
    const vis = cards.filter((c) => !c.hidden);
    const mid = innerHeight * 0.45;
    let idx = 0;
    vis.forEach((c, i) => { if (c.getBoundingClientRect().top < mid) idx = i; });
    current = vis.length ? idx + 1 : 0;
    now.textContent = pad(current);
    tot.textContent = pad(total);
    gsap.set(bar, { scaleY: total ? current / total : 0 });
  }
  ScrollTrigger.create({ trigger: list, start: 'top 60%', end: 'bottom 40%', onUpdate: updateCounter });

  /* ---------- cursor tilt (desktop) ---------- */
  if (!reduced && !isTouch()) {
    cards.forEach((c) => {
      const rx = gsap.quickTo(c, 'rotationX', { duration: 0.5 }), ry = gsap.quickTo(c, 'rotationY', { duration: 0.5 });
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 3);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 3);
      });
      c.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  /* ---------- entrance ---------- */
  if (!reduced) {
    ScrollTrigger.batch(cards, { start: 'top 92%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06, ease: 'power3.out', overwrite: 'auto' }) });
  }

  return {
    reveal,
    setCategory,
    /** Apply a search result (null clears it). Returns the number of visible cards. */
    filter(result) {
      filter = result;
      if (result && category !== 'all') { category = 'all'; tabBtns.forEach((b) => { const on = b.dataset.cat === 'all'; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) moveInd(b); }); }
      return apply({ animate: false });
    },
  };
}
