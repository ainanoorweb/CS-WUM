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
gsap.config({ nullTargetWarn: false }); // some slides have no side pictures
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

/* ============================ EXHIBITION STAGE ============================ */
// One event per slide. Desktop: the stage is sticky inside a tall section, every 100vh of
// scroll is one slide, and each change plays a timeline (composition exits up, the next one
// rises from below) — then the scroll snaps to the slide. Phones: slides simply stack.
const WORD = { conferences: 'Conference', 'tech-expos': 'Tech Expo', convocations: 'Convocation', 'seminars-workshops': 'Seminar', 'mou-collaborations': 'MOU', 'academic-student-events': 'Campus' };
const BG = {
  conferences: 'radial-gradient(120% 90% at 50% 62%, #5b86ff 0%, #2f5cf0 38%, #1a3fbf 72%, #12297f 100%)',
  'tech-expos': 'radial-gradient(120% 90% at 50% 62%, #8a6dff 0%, #5a44e6 40%, #3523a8 74%, #1f1470 100%)',
  convocations: 'radial-gradient(38% 34% at 50% 72%, rgb(255 216 11 / 0.30), transparent 72%), radial-gradient(120% 90% at 50% 62%, #3f4fc4 0%, #27318f 40%, #181d5e 74%, #0a1030 100%)',
  'seminars-workshops': 'radial-gradient(120% 90% at 50% 62%, #39b6f0 0%, #1d84d6 40%, #1457ae 74%, #0d3478 100%)',
  'mou-collaborations': 'radial-gradient(120% 90% at 50% 62%, #2fc0d6 0%, #1a8fb8 40%, #165f9c 74%, #0e3670 100%)',
  'academic-student-events': 'radial-gradient(120% 90% at 50% 62%, #c45cff 0%, #8a3ad9 40%, #5a24a8 74%, #2f1470 100%)',
};
const SVG = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8.5V6.8c0-.8.5-1.3 1.4-1.3H17V2.2c-.4-.1-1.6-.2-2.9-.2C11.4 2 9.8 3.6 9.8 6.5v2H7v3.6h2.8V22H14v-9.9h2.9l.5-3.6H14Z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.27 0 .53.04.77.12V9.7a5.7 5.7 0 1 0 4.93 5.65V9.1a7.3 7.3 0 0 0 4.3 1.38V7.4a4.3 4.3 0 0 1-3.2-1.6Z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  org: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/></svg>',
  screen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
};
const catOf = (ev) => CATEGORIES.find((c) => c.id === ev.categoryId) || CATEGORIES[0];
const pad = (n) => String(n).padStart(2, '0');
const SLIDES = EVENTS.map((ev) => ({ ev, imgs: [...(ev.images || [])] }));
const isDesktop = () => matchMedia('(min-width: 761px)').matches;
let current = 0;
let anchor = 0;

function sourcesOf(ev) {
  const list = [...(ev.socialLinks || [])];
  if (ev.officialSource) list.push({ type: 'link', ...ev.officialSource });
  if (ev.externalSource) list.push({ type: 'link', ...ev.externalSource });
  return list;
}

function heroFrame(slide, eager) {
  const { ev, imgs } = slide;
  if (!imgs.length) {
    return `<div class="ev-frame ev-frame--empty"><div class="ev-frame__in">
      <span class="ev-frame__mark">${icon(catOf(ev).icon)}</span>
      ${ev.status === 'upcoming' && ev.date ? `<span class="ev-frame__date">${esc(ev.date)}</span>` : ''}
      <span class="ev-frame__soon">${ev.status === 'upcoming' ? 'Upcoming' : 'Photos coming soon'}</span>
    </div></div>`;
  }
  return `<div class="ev-frame"><div class="ev-frame__in" data-main>${picture(imgs[0], { alt: ev.title, sizes: '(max-width:760px) 88vw, 40vw', eager })}</div></div>`;
}

const thumb = (img, i) => `<button class="ev-thumb" type="button" data-thumb="${i}" aria-label="Show photo ${i + 1} in the centre">${picture(img, { alt: '', sizes: '240px' })}</button>`;

function renderShow() {
  const show = $('[data-ev-show]');
  show.style.setProperty('--n', SLIDES.length);
  const bgs = $('[data-ev-bgs]');
  const wrap = $('[data-ev-slides]');
  const cats = $('[data-ev-cats]');

  // top pills: the six categories (empty ones say so)
  CATEGORIES.forEach((c) => {
    const first = SLIDES.findIndex((s) => s.ev.categoryId === c.id);
    const b = el(`<button class="ev-pill" type="button" data-pill="${c.id}" ${first < 0 ? 'aria-disabled="true" title="Coming soon"' : ''}>${esc(c.label)}${first < 0 ? '<small>Soon</small>' : ''}</button>`);
    b.addEventListener('click', () => (first < 0 ? pulse(c.id) : goTo(first, { jump: true })));
    cats.appendChild(b);
  });

  // a few drifting sparks around the centre
  const sparks = $('[data-ev-sparks]');
  for (let i = 0; i < 22; i++) {
    const r = (a, b) => (a + Math.random() * (b - a)).toFixed(1);
    sparks.appendChild(el(`<span class="ev-spark" style="--x:${r(28, 72)}%;--y:${r(30, 90)}%;--s:${r(2, 5)}px;--t:${r(3, 7)}s;--d:-${r(0, 6)}s;--dx:${r(-20, 20)}px"></span>`));
  }

  SLIDES.forEach((slide, i) => {
    const { ev, imgs } = slide;
    const bg = BG[ev.categoryId] || BG.conferences;
    bgs.appendChild(el(`<div class="ev-bg${i ? '' : ' is-on'}" style="--bg:${bg}"></div>`));
    const src = sourcesOf(ev);
    const fbLink = (ev.socialLinks || []).find((s) => s.type === 'facebook');
    const points = [
      ev.date && [SVG.calendar, ev.date],
      ev.location && [SVG.pin, ev.location],
      ev.mode && [SVG.screen, ev.mode],
      ev.organizer && [SVG.org, ev.organizer],
    ].filter(Boolean);
    const thumbs = imgs.slice(1, 4);
    const soc = (name, label, url) => (url
      ? `<a class="ev-soc" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${label} (opens in a new tab)">${SVG[name]}</a>`
      : `<span class="ev-soc" aria-disabled="true" title="${label} — not available yet">${SVG[name]}<span class="visually-hidden">${label} — not available yet</span></span>`);

    const node = el(`
      <article class="ev-slide${i ? '' : ' is-on'}" data-slide="${i}" data-cat="${ev.categoryId}" id="event-${ev.id}" style="--bg:${bg}" aria-roledescription="slide" aria-label="${i + 1} of ${SLIDES.length}: ${esc(ev.title)}">
        <div class="ev-slide__stage">
          <p class="ev-slide__word" data-word aria-hidden="true">${esc(WORD[ev.categoryId] || ev.category)}</p>
          <figure class="ev-slide__hero" data-hero><div class="ev-slide__float" data-float>${heroFrame(slide, i === 0)}</div></figure>
        </div>
        <div class="ev-slide__info" data-info>
          <p class="ev-slide__eyebrow" data-in><b>${pad(i + 1)} / ${pad(SLIDES.length)}</b><span>${esc(ev.category)}</span>${ev.status === 'upcoming' ? '<span class="ev-badge">Upcoming</span>' : ''}</p>
          <h3 class="ev-slide__title${ev.title.length > 46 ? ' is-long' : ''}" data-in>${esc(ev.title)}</h3>
          ${ev.subtitle ? `<p class="ev-slide__sub" data-in>${esc(ev.subtitle)}</p>` : ''}
          <p class="ev-slide__desc" data-in>${esc(ev.description)}</p>
          ${points.length ? `<ul class="ev-points" data-in>${points.map(([s, t]) => `<li>${s}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
        </div>
        ${thumbs.length ? `<div class="ev-slide__side" data-side>
          <p class="ev-slide__label" data-in>${imgs.length} photo${imgs.length === 1 ? '' : 's'} from this event</p>
          <div class="ev-thumbs">${thumbs.map((im, k) => thumb(im, k + 1)).join('')}</div>
        </div>` : ''}
        <div class="ev-slide__social" data-in>${soc('instagram', 'Instagram', '')}${soc('facebook', 'Facebook', fbLink?.url)}${soc('tiktok', 'TikTok', '')}</div>
        ${src[0] ? `<a class="ev-cta" data-in href="${esc(src[0].url)}" target="_blank" rel="noopener">${esc(src[0].label)}${SVG.chev}<span class="visually-hidden"> (opens in a new tab)</span></a>` : ''}
      </article>`);
    wrap.appendChild(node);

    // a glass picture swaps places with the centre image
    node.querySelectorAll('[data-thumb]').forEach((btn) => btn.addEventListener('click', () => {
      const k = +btn.dataset.thumb;
      [slide.imgs[0], slide.imgs[k]] = [slide.imgs[k], slide.imgs[0]];
      const main = node.querySelector('[data-main]');
      main.innerHTML = picture(slide.imgs[0], { alt: ev.title, sizes: '(max-width:760px) 88vw, 40vw', eager: true });
      btn.innerHTML = picture(slide.imgs[k], { alt: '', sizes: '240px', eager: true });
      if (!reduced) {
        gsap.fromTo(main.firstElementChild, { scale: 1.12, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.8, ease: 'power3.out' });
        gsap.fromTo(btn.firstElementChild, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
      }
    }));
  });
  fitWords();
  addEventListener('resize', fitWords);
  markActive(0);
}

// size each giant word so it spans ~60% of the stage and never more than ~44% of its height
function fitWords() {
  const desk = isDesktop();
  $$('[data-word]').forEach((w) => {
    w.style.removeProperty('--word-size');
    w.style.fontSize = '100px';
    const k = w.scrollWidth / 100; // width per px of font-size
    const size = desk ? Math.min((innerWidth * 0.6) / k, innerHeight * 0.3) : Math.min((innerWidth * 0.9) / k, innerWidth * 0.36);
    w.style.fontSize = '';
    w.style.setProperty(desk ? '--word-size' : '--word-size-m', size.toFixed(1) + 'px');
  });
}

function markActive(i) {
  const cat = SLIDES[i].ev.categoryId;
  $$('[data-pill]').forEach((p) => p.classList.toggle('is-active', p.dataset.pill === cat));
  $$('[data-cat-chip]').forEach((p) => p.classList.toggle('is-active', p.dataset.catChip === cat));
  // warm up the neighbours' photos so a change never waits on the network
  [i - 1, i, i + 1].forEach((j) => $$(`[data-slide="${j}"] img`).forEach((im) => { im.loading = 'eager'; }));
}

function pulse(catId) {
  const p = $(`[data-pill="${catId}"]`);
  p.classList.remove('is-pulse');
  void p.offsetWidth;
  p.classList.add('is-pulse');
}

/* --- transitions --- */
let tl = null;
function show(to, dir) {
  const from = current;
  if (to === from) return;
  current = to;
  markActive(to);
  const A = $(`[data-slide="${from}"]`);
  const B = $(`[data-slide="${to}"]`);
  const bgA = $$('.ev-bg')[from];
  const bgB = $$('.ev-bg')[to];
  if (tl) tl.progress(1).kill();
  if (reduced || !isDesktop()) {
    A.classList.remove('is-on'); B.classList.add('is-on');
    bgA.classList.remove('is-on'); bgB.classList.add('is-on');
    return;
  }
  const H = innerHeight;
  const q = (n, s) => n.querySelectorAll(s);
  B.classList.add('is-on');
  gsap.set(bgB, { opacity: 0 });
  bgB.classList.add('is-on');
  tl = gsap.timeline({
    onComplete: () => {
      A.classList.remove('is-on');
      bgA.classList.remove('is-on');
      gsap.set([...q(A, '[data-hero],[data-word],[data-in],.ev-thumb'), bgA, bgB], { clearProps: 'transform,opacity,visibility' });
    },
  });
  // out: the composition lifts off (image slightly ahead of the word), chrome text fades
  tl.to(q(A, '[data-hero]'), { y: -H * dir, duration: 0.85, ease: 'power3.in' }, 0)
    .to(q(A, '[data-word]'), { y: -H * 1.05 * dir, duration: 0.95, ease: 'power3.in' }, 0.05)
    .to(q(A, '[data-in], .ev-thumb'), { y: -18 * dir, autoAlpha: 0, duration: 0.35, stagger: 0.02, ease: 'power2.in' }, 0)
    // background: dips darker, then the next colour arrives
    .fromTo('[data-ev-dim]', { opacity: 0 }, { opacity: 0.32, duration: 0.45, ease: 'sine.in', yoyo: true, repeat: 1 }, 0.2)
    .to(bgB, { opacity: 1, duration: 0.9, ease: 'sine.inOut' }, 0.3)
    // in: image rises and settles first, the giant word follows up behind it
    .fromTo(q(B, '[data-hero]'), { y: H * 0.85 * dir, scale: 0.92 }, { y: 0, scale: 1, duration: 1.15, ease: 'power3.out' }, 0.55)
    .fromTo(q(B, '[data-word]'), { y: H * 0.7 * dir }, { y: 0, duration: 1.2, ease: 'power4.out' }, 0.68)
    .fromTo(q(B, '[data-in]'), { y: 22 * dir, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06, ease: 'power3.out' }, 0.75)
    .fromTo(q(B, '.ev-thumb'), { x: 40, autoAlpha: 0, scale: 0.9 }, { x: 0, autoAlpha: 1, scale: 1, duration: 0.7, stagger: 0.09, ease: 'back.out(1.5)' }, 0.85)
    .fromTo('[data-ev-sparks]', { scale: 0.8, autoAlpha: 0.3 }, { scale: 1, autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 0.7);
}

/* --- scroll mapping (desktop) ---
   One gesture = one slide: once the scroll leans a little past the current slide, the stage
   commits to the neighbour, plays the transition and glides the page there with input locked.
   Nothing ever snaps back on its own. */
let st = null;
let busyUntil = 0;
const slideTop = (i) => st.start + i * innerHeight;
function goTo(i, { jump = false } = {}) {
  i = Math.max(0, Math.min(SLIDES.length - 1, i));
  if (!isDesktop() || !st) {
    scrollTo($(`[data-slide="${i}"]`), { offset: 0 });
    return;
  }
  if (i !== current) show(i, i > current ? 1 : -1);
  anchor = i;
  const d = jump ? Math.min(2.2, 1 + Math.abs(slideTop(i) - scrollY) / innerHeight * 0.2) : 1.05;
  busyUntil = performance.now() + Math.max(d, 1.25) * 1000;
  scrollTo(slideTop(i), { duration: d, lock: true, force: true });
}

function initShow() {
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px)', () => {
    // while a slide change plays (and for the rest of that wheel gesture, e.g. trackpad
    // momentum) the wheel is swallowed, so one gesture never skips or reverses slides
    let swallowing = false;
    let lastWheel = 0;
    const onWheel = (e) => {
      const now = performance.now();
      const inStage = st && scrollY >= st.start - 2 && scrollY <= st.end + 2;
      if (inStage && (now < busyUntil || (swallowing && now - lastWheel < 180))) {
        swallowing = true;
        e.preventDefault();
        e.stopPropagation();
      } else swallowing = false;
      lastWheel = now;
    };
    addEventListener('wheel', onWheel, { capture: true, passive: false });
    st = ScrollTrigger.create({
      trigger: '[data-ev-show]',
      start: 'top top',
      end: () => '+=' + (SLIDES.length - 1) * innerHeight,
      invalidateOnRefresh: true,
      // arriving from above or below settles exactly on the first / last slide
      onEnter: () => { if (performance.now() >= busyUntil) goTo(0); },
      onEnterBack: () => { if (performance.now() >= busyUntil) goTo(SLIDES.length - 1); },
      onUpdate: (self) => {
        if (performance.now() < busyUntil) return;
        const off = (scrollY - self.start) / innerHeight;
        if (off < 0 || off > SLIDES.length - 1) return; // leaving the stage: free scroll
        if (Math.abs(off - anchor) > 1.5) goTo(Math.round(off), { jump: true }); // scrollbar drag
        else if (off > anchor + 0.04) goTo(anchor + 1);
        else if (off < anchor - 0.04) goTo(anchor - 1);
      },
    });
    // the first composition rises in when the stage arrives
    if (!reduced) {
      const s0 = $('[data-slide="0"]');
      const intro = gsap.timeline({ paused: true })
        .fromTo(s0.querySelector('[data-hero]'), { y: 160, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ease: 'power3.out' }, 0)
        .fromTo(s0.querySelector('[data-word]'), { y: 200 }, { y: 0, duration: 1.3, ease: 'power4.out' }, 0.12)
        .fromTo(s0.querySelectorAll('[data-in]'), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06, ease: 'power3.out' }, 0.25)
        .fromTo(s0.querySelectorAll('.ev-thumb'), { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.7, stagger: 0.09, ease: 'back.out(1.5)' }, 0.35);
      ScrollTrigger.create({ trigger: '[data-ev-show]', start: 'top 55%', once: true, onEnter: () => intro.play() });
    }
    return () => { st?.kill(); st = null; removeEventListener('wheel', onWheel, { capture: true }); };
  });
  // phones: each slide eases in as it arrives; the pill follows the slide in view
  mm.add('(max-width: 760px)', () => {
    $$('[data-slide]').forEach((s, i) => {
      ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: (self) => self.isActive && markActive(i) });
      if (!reduced) gsap.from(s.querySelectorAll('[data-hero], [data-in], .ev-thumb'), { y: 40, autoAlpha: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 70%' } });
    });
  });
  // idle float of the centre picture
  if (!reduced) gsap.to('[data-float]', { y: -10, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
}

/* hero chips / Explore / #events/<category> */
function selectCategory(id, { scroll = false, push = true } = {}) {
  if (push) history.replaceState(null, '', `#events/${id}`);
  if (!scroll) return;
  const first = SLIDES.findIndex((s) => s.ev.categoryId === id);
  goTo(first < 0 ? 0 : first, { jump: true });
  if (first < 0 && id !== 'all') setTimeout(() => pulse(id), 900);
}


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
}

/* ============================ BOOT ============================ */
initLenis();
initHeader();
initFooter();
renderChips();
renderShow();
if (!reduced) animate();
initShow();
onFontsAndImages(() => { fitWords(); ScrollTrigger.refresh(); });

// deep link: #events/<categoryId>
const hash = (location.hash.match(/#events\/([\w-]+)/) || [])[1];
if (hash) requestAnimationFrame(() => selectCategory(hash, { scroll: true, push: false }));
addEventListener('hashchange', () => {
  const h = (location.hash.match(/#events\/([\w-]+)/) || [])[1];
  if (h) selectCategory(h, { scroll: true, push: false });
});
