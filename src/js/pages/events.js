/**
 * Events page — Cloud9-inspired hero (central asset + six category panels that
 * expand on a pinned, scrubbed scroll) → editorial bridge → Juice-inspired event
 * exhibition (sticky media, masked image reveals, category filter + deep links).
 * All content comes from src/data/events.js. Reduced-motion gets a static layout.
 */
import { initLenis, scrollTo } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$, onFontsAndImages } from '../core/utils.js';
import { EASE, prefersReducedMotion, isMobile } from '../core/motion.js';
import { CATEGORIES, EVENTS, ICONS, eventsByCategory } from '../../data/events.js';

const BASE = import.meta.env.BASE_URL || '/';
const reduced = prefersReducedMotion();
const withBase = (p) => (p ? BASE.replace(/\/$/, '') + p : p);
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = (name, cls = 'ev-ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

/** <picture> from an image-variant record (avif/webp + fallback), with srcset by width. */
function picture(img, { alt = '', sizes = '100vw', cls = '', eager = false } = {}) {
  if (!img) return '';
  const set = (arr) => arr.map((v) => `${withBase(v.src)} ${v.w}w`).join(', ');
  const fallback = withBase((img.webp.at(-1) || img.avif.at(-1)).src);
  return `<picture class="${cls}">
    <source type="image/avif" srcset="${set(img.avif)}" sizes="${sizes}" />
    <source type="image/webp" srcset="${set(img.webp)}" sizes="${sizes}" />
    <img src="${fallback}" alt="${esc(alt)}" width="${img.w}" height="${img.h}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" />
  </picture>`;
}

/* ============================ HERO PANELS ============================ */
function renderPanels() {
  const cols = { left: $('[data-side="left"]'), right: $('[data-side="right"]') };
  CATEGORIES.forEach((c, i) => {
    const count = eventsByCategory(c.id).length;
    const panel = el(`
      <button class="ev-panel" data-panel="${c.id}" style="--i:${i}"
        aria-label="${esc(c.label)} — ${count} event${count === 1 ? '' : 's'}. View category">
        <span class="ev-panel__chip">${icon(c.icon, 'ev-panel__icon')}<span class="ev-panel__label">${esc(c.label)}</span></span>
        <span class="ev-panel__body">
          <span class="ev-panel__tag">${esc(c.tag)}</span>
          <span class="ev-panel__desc">${esc(c.description)}</span>
          <span class="ev-panel__go">${count ? `${count} event${count === 1 ? '' : 's'}` : 'Coming soon'} ${icon('arrow', 'ev-panel__arrow')}</span>
        </span>
      </button>`);
    panel.addEventListener('click', () => selectCategory(c.id, { scroll: true }));
    cols[c.side].appendChild(panel);
  });
}

/* ============================ FILTER NAV ============================ */
function renderFilter() {
  const nav = $('[data-ev-filter]');
  const mk = (id, label) => {
    const b = el(`<button class="ev-chip" data-chip="${id}">${esc(label)}</button>`);
    b.addEventListener('click', () => selectCategory(id, { scroll: true }));
    return b;
  };
  nav.appendChild(mk('all', 'All Events'));
  CATEGORIES.forEach((c) => nav.appendChild(mk(c.id, c.label)));
}

/* ============================ EVENT CHAPTERS ============================ */
function socialLink(s) {
  const ic = s.type === 'facebook' ? 'facebook' : 'link';
  return `<a class="ev-social" href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="${esc(s.label)} (opens in a new tab)">${icon(ic, 'ev-social__ic')}<span>${esc(s.label)}</span></a>`;
}

function mediaComposition(ev) {
  const imgs = ev.images || [];
  if (!imgs.length) {
    return `<div class="ev-media ev-media--empty" aria-hidden="true"><span class="ev-media__mark">${icon(catOf(ev).icon, 'ev-media__ico')}</span><span class="ev-media__soon">${ev.status === 'upcoming' ? 'Upcoming' : 'Photos coming soon'}</span></div>`;
  }
  const [lead, ...rest] = imgs;
  const support = rest.slice(0, 3);
  return `<div class="ev-media" data-media>
    <figure class="ev-media__lead" data-reveal>${picture(lead, { alt: ev.title, sizes: '(max-width:760px) 92vw, 46vw' })}</figure>
    ${support.length ? `<div class="ev-media__grid">${support.map((im, i) => `<figure class="ev-media__cell" data-reveal style="--d:${i + 1}">${picture(im, { alt: '', sizes: '(max-width:760px) 44vw, 22vw' })}</figure>`).join('')}</div>` : ''}
  </div>`;
}

const catOf = (ev) => CATEGORIES.find((c) => c.id === ev.categoryId) || CATEGORIES[0];

function renderChapters() {
  const wrap = $('[data-ev-chapters]');
  EVENTS.forEach((ev, i) => {
    const sources = [...(ev.socialLinks || [])];
    if (ev.officialSource) sources.push({ type: 'link', ...ev.officialSource });
    if (ev.externalSource) sources.push({ type: 'link', ...ev.externalSource });
    const meta = [ev.date, ev.location, ev.organizer].filter(Boolean);
    const chapter = el(`
      <article class="ev-chapter" data-chapter data-cat="${ev.categoryId}" data-flip="${i % 2 ? 'right' : 'left'}" id="event-${ev.id}">
        <div class="ev-chapter__text" data-text>
          <div class="ev-chapter__num">${esc(ev.eventNumber)}<span>/ ${String(EVENTS.length).padStart(2, '0')}</span></div>
          <p class="ev-chapter__cat"><span class="ev-dot"></span>${esc(ev.category)}${ev.status === 'upcoming' ? '<span class="ev-badge">Upcoming</span>' : ''}</p>
          <h3 class="ev-chapter__title">${esc(ev.title)}</h3>
          ${ev.subtitle ? `<p class="ev-chapter__sub">${esc(ev.subtitle)}</p>` : ''}
          ${meta.length ? `<p class="ev-chapter__meta">${meta.map(esc).join(' &nbsp;·&nbsp; ')}</p>` : ''}
          <p class="ev-chapter__desc">${esc(ev.description)}</p>
          ${sources.length ? `<div class="ev-chapter__socials">${sources.map(socialLink).join('')}</div>` : ''}
        </div>
        <div class="ev-chapter__media">${mediaComposition(ev)}</div>
      </article>`);
    wrap.appendChild(chapter);
  });
}

/* ============================ NAVIGATION / FILTER ============================ */
let active = 'all';
function selectCategory(id, { scroll = false, push = true } = {}) {
  active = id;
  $$('[data-chip]').forEach((c) => c.classList.toggle('is-active', c.dataset.chip === id));
  $$('[data-panel]').forEach((p) => p.classList.toggle('is-active', p.dataset.panel === id));
  const chapters = $$('[data-chapter]');
  let shown = 0;
  chapters.forEach((ch) => {
    const on = id === 'all' || ch.dataset.cat === id;
    ch.hidden = !on;
    if (on) shown++;
  });
  $('[data-ev-empty]').hidden = shown > 0;
  if (push) history.replaceState(null, '', `#events/${id}`);
  ScrollTrigger.refresh();
  if (scroll) {
    const target = shown > 0 ? chapters.find((c) => !c.hidden) : $('[data-ev-filter]');
    scrollTo(target, { offset: -70 });
  }
}

/* ============================ ANIMATION ============================ */
function animate() {
  const hero = $('[data-ev-hero]');
  const letters = $$('.ev-hero__word .l');
  const asset = $('[data-ev-asset]');
  const panels = $$('.ev-panel');

  // intro
  const intro = gsap.timeline({ defaults: { ease: EASE.enter }, delay: 0.15 });
  intro
    .fromTo(letters, { yPercent: 115 }, { yPercent: 0, duration: 1.0, stagger: 0.06 }, 0)
    .fromTo(asset, { yPercent: 18, scale: 0.86, autoAlpha: 0 }, { yPercent: 0, scale: 1, autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 0.25)
    .fromTo('.ev-panel__chip', { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.07 }, 0.5)
    .fromTo('[data-ev-hint]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 1.1);

  // pinned hero: panels expand, asset drifts, hero lifts away (scrubbed)
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px)', () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'top top', end: '+=' + innerHeight * 1.6, pin: true, scrub: 1 },
    });
    tl.to(hero, { '--expand': 1, duration: 1, ease: 'none' }, 0)
      .to(asset, { yPercent: -6, scale: 1.04, rotate: 2.5, duration: 1, ease: 'none' }, 0)
      .to('.ev-panel__body', { autoAlpha: 1, duration: 0.5, stagger: 0.05 }, 0.15)
      .to('.ev-hero__title', { yPercent: -4, autoAlpha: 0.9, duration: 1 }, 0)
      // lift the whole hero away at the very end
      .to('.ev-hero__stage', { yPercent: -7, autoAlpha: 0.0, duration: 0.25, ease: 'power1.in' }, 0.82)
      .to('[data-ev-hint]', { autoAlpha: 0, duration: 0.1 }, 0);
    return () => tl.kill();
  });

  // mobile: panels just reveal in flow (no pin)
  mm.add('(max-width: 760px)', () => {
    const t = gsap.to('.ev-panel__body', {
      autoAlpha: 1, y: 0, stagger: 0.08,
      scrollTrigger: { trigger: '.ev-hero__stage', start: 'top 30%', toggleActions: 'play none none reverse' },
    });
    return () => t.kill();
  });

  // bridge: line-by-line heading + paragraph fade
  const bridgeH = $('[data-splitlines]');
  bridgeH.innerHTML = bridgeH.textContent.split(' ').map((w) => `<span class="ev-w"><span>${esc(w)}</span></span>`).join(' ');
  gsap.from('[data-splitlines] .ev-w span', {
    yPercent: 110, duration: 0.8, ease: EASE.enter, stagger: 0.06,
    scrollTrigger: { trigger: '[data-ev-bridge]', start: 'top 72%' },
  });
  gsap.from('[data-ev-fade]', { autoAlpha: 0, y: 24, duration: 0.9, ease: EASE.enter, scrollTrigger: { trigger: '[data-ev-fade]', start: 'top 82%' } });

  // chapters: text lines rise, media masks reveal + gentle scale
  $$('[data-chapter]').forEach((ch) => {
    const txt = ch.querySelector('[data-text]');
    gsap.from(txt.children, {
      yPercent: 40, autoAlpha: 0, duration: 0.8, ease: EASE.enter, stagger: 0.08,
      scrollTrigger: { trigger: ch, start: 'top 68%' },
    });
    ch.querySelectorAll('[data-reveal]').forEach((fig, i) => {
      const img = fig.querySelector('img, picture');
      gsap.set(fig, { clipPath: 'inset(0 0 100% 0)' });
      gsap.to(fig, { clipPath: 'inset(0 0 0% 0)', duration: 1.0, ease: EASE.move, scrollTrigger: { trigger: fig, start: 'top 85%' } });
      if (img) gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.3, ease: 'power2.out', scrollTrigger: { trigger: fig, start: 'top 85%' } });
    });
    // parallax drift on the lead image while the chapter is in view
    const lead = ch.querySelector('.ev-media__lead img');
    if (lead) gsap.fromTo(lead, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: ch, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

/* ============================ BOOT ============================ */
initLenis();
initHeader();
initFooter();
renderPanels();
renderFilter();
renderChapters();

// deep link: #events/<categoryId>
const hash = (location.hash.match(/#events\/([\w-]+)/) || [])[1];
selectCategory(hash && (hash === 'all' || CATEGORIES.some((c) => c.id === hash)) ? hash : 'all', { push: false });

if (!reduced) {
  animate();
  onFontsAndImages(() => ScrollTrigger.refresh());
  if (hash) requestAnimationFrame(() => selectCategory(active, { scroll: true, push: false }));
}

addEventListener('hashchange', () => {
  const h = (location.hash.match(/#events\/([\w-]+)/) || [])[1] || 'all';
  if (h !== active) selectCategory(h, { scroll: true, push: false });
});
