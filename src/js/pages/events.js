/**
 * Events page
 *  Opening — slide 1 (blue EVENT stage, cyborg, six category chips whose label
 *  sliders open beside their icons) → slide 2 (light stage with dot grid + glow orbs, intro copy).
 *  On scroll the labels close into the icons and the icons stay screen-fixed while
 *  they glide to their slide-2 positions; the arrow drops in and the copy resolves.
 *  Then the Juice-inspired exhibition (sticky media, masked reveals, filter + deep links).
 * All content comes from src/data/events.js. Reduced motion gets a static layout.
 */
import { initLenis, scrollTo } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$, onFontsAndImages } from '../core/utils.js';
import { EASE, prefersReducedMotion } from '../core/motion.js';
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

/* ============================ OPENING CHIPS ============================ */
// Tile centres as viewport percentages: [slide-1 x, y, slide-2 x, y] (from the approved overviews).
const CATEGORY_POS = {
  conferences: [14.2, 26.7, 16.6, 26],
  'tech-expos': [5.6, 51.8, 9.2, 49.6],
  convocations: [13.6, 76, 18, 76.6],
  'mou-collaborations': [74.5, 23.9, 82, 24],
  'seminars-workshops': [82.4, 49.5, 91.4, 50],
  'academic-student-events': [75.5, 72, 83, 76.6],
};

function renderChips() {
  const layer = $('[data-ev-chips]');
  const statics = $('[data-ev-static-icons]');
  CATEGORIES.forEach((c, i) => {
    const [ax, ay, bx, by] = CATEGORY_POS[c.id] || [50, 50, 50, 50];
    const count = eventsByCategory(c.id).length;
    const status = count ? `${count} event${count === 1 ? '' : 's'}` : 'coming soon';
    const chip = el(`
      <button class="ev-cat" type="button" data-cat-chip="${c.id}" style="--ax:${ax}%;--ay:${ay}%;--bx:${bx}%;--by:${by}%;--i:${i}"
        aria-label="${esc(c.label)}, ${status}" title="${esc(c.label)}">
        <span class="ev-cat__tile">${icon(c.icon)}</span>
        <span class="ev-cat__label" aria-hidden="true">${esc(c.label)}</span>
      </button>`);
    chip.addEventListener('click', () => selectCategory(c.id, { scroll: true }));
    layer.appendChild(chip);
    statics.appendChild(el(`<span class="ev-intro__icon" style="--bx:${bx}%;--by:${by}%">${icon(c.icon)}</span>`));
  });
  $('[data-ev-explore]').addEventListener('click', (e) => {
    e.preventDefault();
    selectCategory('all', { scroll: true });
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
  $$('[data-cat-chip]').forEach((p) => p.classList.toggle('is-active', p.dataset.catChip === id));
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
function splitWords(node) {
  const words = node.textContent.trim().split(/\s+/);
  node.innerHTML = words.map((w) => `<span class="w">${esc(w)}</span>`).join(' ');
  return node.querySelectorAll('.w');
}

function animate() {
  const open = $('[data-ev-open]');
  const hero = $('[data-ev-hero]');
  const intro = $('[data-ev-intro]');
  const layer = $('[data-ev-chips]');
  const chips = $$('.ev-cat');
  const tiles = $$('.ev-cat__tile');
  const labels = $$('.ev-cat__label');
  const letters = $$('.ev-hero__word .l');
  const asset = $('[data-ev-asset]');
  const knock = $('[data-ev-knock]');
  const body = [asset, knock]; // the character and its silhouette always move together
  const words = splitWords($('[data-ev-split]'));
  const items = $$('[data-ev-intro-item]');
  const arrow = $('[data-ev-arrow]');
  const deco = $('.ev-intro__deco');
  const OPEN = { clipPath: 'inset(0% 0% 0% 0%)', x: 0, autoAlpha: 1 };
  const SHUT = { clipPath: 'inset(0% 100% 0% 0%)', x: -18, autoAlpha: 0 };

  // ---- slide 1 entrance: word rises, cyborg arrives, orbit draws, chips pop and their sliders open
  gsap.timeline({ defaults: { ease: EASE.enter }, delay: 0.1 })
    .fromTo(letters, { yPercent: 40, autoAlpha: 0, filter: 'blur(14px)' }, { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 1.1, stagger: 0.07 }, 0)
    .fromTo(body, { y: 60, scale: 0.94, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, 0.2)
    .fromTo('[data-ev-orbit]', { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, 0.35)
    .fromTo(tiles, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.7, stagger: 0.08, ease: 'back.out(1.8)' }, 0.75)
    // sliders open only while slide 1 is in view (a reload mid-page keeps them closed)
    .add(() => { if (scrollY < hero.offsetHeight * 0.04) gsap.fromTo(labels, SHUT, { ...OPEN, duration: 0.7, stagger: 0.08, ease: 'power3.out' }); }, 1.05)
    .fromTo('[data-ev-hint]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 1.6);

  // ---- slide 2 copy: arrow drops from above, then eyebrow, heading (blur -> sharp), copy, CTA
  const reveal = gsap.timeline({ paused: true, defaults: { ease: EASE.enter } })
    .fromTo(deco, { autoAlpha: 0, scale: 1.05 }, { autoAlpha: 1, scale: 1, duration: 1.2, ease: 'power3.out' }, 0)
    .fromTo(arrow, { y: -90, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'back.out(1.6)' }, 0.1)
    .fromTo(items[0], { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7 }, 0.35)
    .set('.ev-intro__h', { autoAlpha: 1 }, 0.45)
    .fromTo(words, { y: 26, autoAlpha: 0, filter: 'blur(12px)' }, { y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 0.9, stagger: 0.08 }, 0.45)
    .fromTo(items.slice(1), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.12 }, 0.85)
    // once landed, the arrow keeps a gentle bob
    .add(() => gsap.to(arrow, { y: 8, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  ScrollTrigger.create({
    trigger: intro,
    start: 'top 62%',
    onEnter: () => reveal.play(),
    onLeaveBack: () => { gsap.killTweensOf(arrow, 'y'); reveal.reverse(); },
  });

  const mm = gsap.matchMedia();
  // ---- desktop: scroll-linked transition between the two slides
  mm.add('(min-width: 761px)', () => {
    const H = () => hero.offsetHeight;
    const pos = (chip, k) => chip.style.getPropertyValue(k);
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: open, start: 'top top', end: () => '+=' + H(), scrub: true, invalidateOnRefresh: true },
    });
    tl.fromTo(layer, { y: 0 }, { y: () => H(), duration: 1 }, 0) // cancels the scroll: chips stay screen-fixed
      .fromTo(labels, OPEN, { ...SHUT, duration: 0.16, stagger: 0.012, ease: 'power2.in', immediateRender: false }, 0.02)
      .fromTo('[data-ev-hint]', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.08, immediateRender: false }, 0)
      .fromTo(body, { y: 0 }, { y: () => H() * 0.22, duration: 1, immediateRender: false }, 0)
      .fromTo('.ev-hero__title', { y: 0 }, { y: () => H() * 0.32, duration: 1, immediateRender: false }, 0)
      .fromTo(tiles, { scale: 1 }, { scale: 1.12, duration: 0.6, immediateRender: false }, 0.3);
    chips.forEach((chip, i) => {
      tl.fromTo(chip,
        { left: pos(chip, '--ax'), top: pos(chip, '--ay') },
        { left: pos(chip, '--bx'), top: pos(chip, '--by'), duration: 0.72, ease: 'power2.inOut', immediateRender: false },
        0.16 + i * 0.015);
    });
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      gsap.set([layer, ...chips, ...tiles, ...body, '.ev-hero__title'], { clearProps: 'left,top,transform' });
    };
  });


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
renderChips();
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
