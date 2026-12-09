/**
 * ACHIEVEMENTS
 *
 *  1. Intro: the ACHIEVEMENTS wordmark starts centred, rises to the top; the white ring draws,
 *     the HOD bust rises into the circle and stays there; three highlight bubbles slide along the ring.
 *  2. Scroll: the hero lifts away with a curved ribbon. Achievement cards rise in and leave upward;
 *     from each card a "live" focal-person pop-up slides out (photo, name, post, what she leads).
 *  3. Finale: the HOD circle pops up in the middle, award objects fly in, the closing heading lifts.
 *
 *  Mobile (<=760px) and reduced motion: the same content as a stacked page.
 *  Content: src/data/achievements.js only.
 */
import { initLenis, scrollTo } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$, onFontsAndImages } from '../core/utils.js';
import { prefersReducedMotion, isTouch } from '../core/motion.js';
import { splitLetters, revealLetters } from '../core/split-text.js';
import { ACHIEVEMENTS, PILLARS, HERO, RIBBON, FINALE, ELEMENTS } from '../../data/achievements.js';

const BASE = import.meta.env.BASE_URL || '/';
const withBase = (p) => (p ? BASE.replace(/\/$/, '') + p : p);
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = prefersReducedMotion();
const N = ACHIEVEMENTS.length;
const pad = (n) => String(n).padStart(2, '0');

const ICONS = {
  cap: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  medal: '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/>',
  landmark: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2 20 7H4z"/>',
  out: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  down: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const ARROW = '<svg class="ac-note__arrow" viewBox="0 0 40 30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 4c8 2 16 8 22 20"/><path d="m19 21 6 3 1-7"/></svg>';

/* =============================================================== render */
function pictureHTML(img, { alt = '', sizes = '520px', cls = '' } = {}) {
  const set = (arr) => arr.map((v) => `${withBase(v.src)} ${v.w}w`).join(', ');
  return `<picture class="${cls}">
    <source type="image/avif" srcset="${set(img.avif)}" sizes="${sizes}" />
    <source type="image/webp" srcset="${set(img.webp)}" sizes="${sizes}" />
    <img src="${withBase(img.webp.at(-1).src)}" alt="${esc(alt)}" width="${img.w}" height="${img.h}" loading="lazy" decoding="async" />
  </picture>`;
}

// designed tiles for the three records that have no official photo yet (no stock photos)
function visualHTML(a) {
  const words = { dashboard: ['Digital innovation', 'Roshan<br>Punjab'], live: ['<i class="ac-vis__live"></i>Live', 'Live<br>Sessions'], deploy: ['AI-powered bootcamps', '{ Deploy }'] }[a.visual];
  if (!words) return '';
  return `<div class="ac-vis ac-vis--${a.visual}" aria-hidden="true"><span class="ac-vis__grid"></span><span class="ac-vis__tag">${words[0]}</span><p class="ac-vis__word">${words[1]}</p></div>`;
}

function cardHTML(a, i) {
  let media;
  if (a.image) {
    const contain = a.imageFit === 'contain';
    media = `<figure class="ac-card__media${contain ? ' ac-card__media--contain' : ''}">
      ${contain ? `<img class="ac-card__backdrop" src="${withBase(a.image.webp[0].src)}" alt="" aria-hidden="true" loading="lazy" />` : ''}
      ${pictureHTML(a.image, { alt: a.imageAlt, sizes: '(max-width: 760px) 92vw, 520px', cls: 'ac-card__photo' })}
      ${a.badge ? `<span class="ac-card__badge">${esc(a.badge)}</span>` : ''}
    </figure>`;
  } else media = `<div class="ac-card__media">${visualHTML(a)}</div>`;
  if (a.imagePosition) media = media.replace('class="ac-card__photo"', `class="ac-card__photo" style="--pos:${a.imagePosition}"`);

  const links = a.links.length
    ? a.links.map((l, n) => `<a class="ac-link${n ? ' ac-link--ghost' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener" aria-label="${esc(l.label)}: ${esc(a.title)} (opens in a new tab)">${esc(l.label)} ${icon(l.facebook ? 'facebook' : 'out')}</a>`).join('')
    : '<span class="ac-soon">Official details coming soon</span>';

  return `<li class="ac-card ac-card--${i % 2 ? 'left' : 'right'}" id="ach-${esc(a.id)}" data-card="${i}" aria-labelledby="ach-t-${esc(a.id)}">
    ${media}
    <div class="ac-card__body">
      <p class="ac-card__meta"><span class="ac-card__num">${esc(a.number)}</span><span>${esc(a.theme)}</span>${a.date ? `<span class="ac-card__date">${esc(a.date)}</span>` : ''}</p>
      <h3 class="ac-card__title" id="ach-t-${esc(a.id)}">${esc(a.title)}</h3>
      ${a.description.map((p) => `<p class="ac-card__text">${esc(p)}</p>`).join('')}
      <p class="ac-card__focal"><b>${esc(a.focal.label)}:</b> ${esc(a.focal.name)}</p>
      <div class="ac-card__links">${links}</div>
    </div>
  </li>`;
}

// finale objects: x/y in % of the stage, w in vw, depth 0..1 (0 = far, blurred, small)
// finale award objects: three depth planes (back: tiny + soft, mid: sharp, front: oversized + blurred, cut by the edge)
// x/y = % of the stage, w = vw, r = deg, d = parallax depth, b = blur px, z = stacking
const OBJECTS = [
  // front plane
  { el: 'certificate', x: 3, y: 88, w: 21, r: -24, d: 1.7, b: 7, z: 20 },
  { el: 'trophy', x: 98, y: 90, w: 16, r: 22, d: 1.6, b: 8, z: 20 },
  // mid plane (sharp)
  { el: 'trophy', x: 15, y: 46, w: 9.5, r: -14, d: 1, b: 0, z: 9 },
  { el: 'badge', x: 84, y: 52, w: 10.5, r: 16, d: 1, b: 0, z: 9 },
  { el: 'medal', x: 93, y: 5, w: 7.5, r: 10, d: 0.85, b: 0, z: 8 },
  { el: 'certificate', x: 74, y: 24, w: 6.5, r: 13, d: 0.7, b: 0.6, z: 6 },
  { el: 'medal', x: 31, y: 52, w: 3.8, r: -32, d: 0.6, b: 1.2, z: 4 },
  // back plane
  { el: 'badge', x: 29, y: 10, w: 4.4, r: -20, d: 0.3, b: 2.6, z: 1 },
  { el: 'trophy', x: 8, y: 15, w: 3.4, r: 12, d: 0.2, b: 3.2, z: 1 },
  { el: 'medal', x: 64, y: 37, w: 2.6, r: 34, d: 0.25, b: 3.4, z: 1 },
];

function render() {
  // hero
  $('[data-bubbles]').innerHTML = HERO.bubbles.map((b, i) => `<li class="ac-bubble-arm" data-arm="${i}"><span class="ac-bubble"><b>${esc(b.value)}</b><small>${esc(b.label)}</small></span></li>`).join('');
  $('[data-hero-note]').innerHTML = `${esc(HERO.note)}${ARROW}`;
  $('[data-heading]').innerHTML = HERO.heading.map((l) => `<span class="ac-heading__line"><span class="ac-heading__in">${esc(l)}</span></span>`).join('');
  $('[data-hero-copy]').textContent = HERO.copy;
  $('[data-cta-label]').textContent = HERO.cta;
  $('[data-tags]').innerHTML = PILLARS.map((p) => `<a class="ac-tag" href="#ach-${esc(p.goTo)}" data-goto="${esc(p.goTo)}">${icon(p.icon)}${esc(p.label)}</a>`).join('');
  $('[data-all]').innerHTML = `${pad(N)} achievements ${icon('down')}`;
  $('[data-ribbon-text]').textContent = Array(8).fill(RIBBON.join('  ✦  ')).join('  ✦  ');

  // story
  $('[data-cards]').innerHTML = ACHIEVEMENTS.map(cardHTML).join('');
  $('[data-notes]').innerHTML = ACHIEVEMENTS.map((a, i) => `<p class="ac-note ac-note--story ac-note--${i % 2 ? 'right' : 'left'}" data-snote="${i}">${esc(a.theme)}${ARROW}</p>`).join('');
  // the focal person "live" pop-up that slides out of each card (desktop journey)
  const bust = `${withBase('/img/achievements/hod-bust-380.webp')}`;
  $('[data-pops]').innerHTML = ACHIEVEMENTS.map((a, i) => `<div class="ac-pop ac-pop--${i % 2 ? 'left' : 'right'}" data-pop="${i}">
      <span class="ac-pop__face"><span class="ac-disk"></span><img src="${bust}" alt="" width="380" height="400" loading="lazy" decoding="async" /></span>
      <span class="ac-pop__body">
        <span class="ac-pop__live"><i></i>${esc(/supervision/i.test(a.focal.label) ? 'Under supervision of' : a.focal.label)}</span>
        <b class="ac-pop__name">${esc(a.focal.name)}</b>
        <span class="ac-pop__post">${esc(a.focal.post)}</span>
        <span class="ac-pop__for">${esc(a.title)}</span>
        <span class="ac-pop__org">Institute of CS &amp; IT · ${esc(a.focal.university)}</span>
      </span>
    </div>`).join('');
  $('[data-count-total]').textContent = pad(N);
  $('[data-story]').style.setProperty('--n', N);
  $('[data-count-theme]').textContent = ACHIEVEMENTS[0].theme;

  // finale
  $('[data-finale-title]').innerHTML = FINALE.heading.map((l) => `<span class="ac-heading__line"><span class="ac-heading__in">${esc(l)}</span></span>`).join('');
  $('[data-finale-sub]').textContent = FINALE.sub;
  $$('[data-finale-label]').forEach((p, i) => { p.innerHTML = `${esc(FINALE.labels[i])}${ARROW}`; });
  $('[data-finale-links]').innerHTML = FINALE.links.map((l, i) => `<a class="ac-link${i ? ' ac-link--ghost' : ''} ac-link--ink" href="${withBase(l.href)}">${esc(l.label)} →</a>`).join('');
  $('[data-objects]').innerHTML = OBJECTS.filter((o) => ELEMENTS?.[o.el]).map((o) => {
    const e = ELEMENTS[o.el];
    return `<span class="ac-obj${o.d > 1.2 ? ' ac-obj--front' : ''}" data-obj data-depth="${o.d}" style="left:${o.x}%;top:${o.y}%;--w:${o.w};--r:${o.r}deg;--blur:${o.b}px;z-index:${o.z}"><img src="${withBase(e.src)}" alt="" width="${e.w}" height="${e.h}" loading="lazy" decoding="async" /></span>`;
  }).join('');
}

/* =============================================================== hero intro */
const BUBBLE_ANGLES = [219, 180, 141]; // left side of the ring (0° = right, clockwise)

function placeBubbles() {
  $$('[data-arm]').forEach((arm, i) => {
    gsap.set(arm, { rotation: BUBBLE_ANGLES[i] });
    gsap.set(arm.firstElementChild, { rotation: -BUBBLE_ANGLES[i] });
  });
}

function intro(onDone) {
  const word = $('[data-word]');
  splitLetters(word);
  placeBubbles();
  if (reduced) { gsap.set('[data-ring]', { strokeDashoffset: 0 }); onDone?.(); return; }
  const arms = $$('[data-arm]');
  const lines = $$('.ac-hero .ac-heading__in');
  const wordRect = word.getBoundingClientRect();
  const toCentre = innerHeight / 2 - (wordRect.top + wordRect.height / 2);
  const heroBust = $('.ac-circle__slot .ac-bust');

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: onDone });
  // the circle (disk, ring, bust, bubbles) only appears once the wordmark has reached the top,
  // so the two never overlap while the word is centred
  const disk = $('.ac-circle__slot .ac-disk');
  tl.set(word, { y: toCentre, scale: 1.08 })
    .set([disk, '.ac-ring__track', '[data-orbit]'], { autoAlpha: 0 }, 0)
    .add(revealLetters(word, { duration: 0.9, stagger: 0.045 }), 0.1)
    .to(word, { y: 0, scale: 1, duration: 0.95, ease: 'power3.inOut' }, 0.95)
    .fromTo(disk, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1, ease: 'back.out(1.4)' }, 1.8)
    .fromTo('[data-ring]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 1.85)
    .to(['.ac-ring__track', '[data-orbit]'], { autoAlpha: 1, duration: 0.8 }, 1.85)
    .fromTo(heroBust, { yPercent: 40, rotation: -24, autoAlpha: 0 }, { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 1.2, ease: 'back.out(1.3)' }, 2)
    .fromTo(arms, { rotation: (i) => BUBBLE_ANGLES[i] + 70 }, { rotation: (i) => BUBBLE_ANGLES[i], duration: 1.2, stagger: 0.12, ease: 'power3.out' }, 2.3)
    .fromTo(arms.map((a) => a.firstElementChild), { rotation: (i) => -(BUBBLE_ANGLES[i] + 70), scale: 0.3, autoAlpha: 0 }, { rotation: (i) => -BUBBLE_ANGLES[i], scale: 1, autoAlpha: 1, duration: 1.2, stagger: 0.12, ease: 'power3.out' }, 2.3)
    .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.1 }, 1.9)
    .fromTo('.ac-hero .ac-heading__line', { x: (i) => i * 46 }, { x: 0, duration: 1.1, ease: 'power3.inOut' }, 2.5)
    .fromTo(['[data-hero-copy]', '[data-cta]'], { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1 }, 2.4)
    .fromTo(['[data-hero-note]', '[data-bar]'], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1 }, 2.8);
}

function heroAmbient() {
  gsap.to('[data-orbit]', { rotation: 360, svgOrigin: '100 100', duration: 16, ease: 'none', repeat: -1 });
  if (reduced) return;
  if (isTouch()) return;
  const hero = $('[data-ac-hero]');
  const sx = gsap.quickTo('[data-spot]', 'x', { duration: 0.9 }), sy = gsap.quickTo('[data-spot]', 'y', { duration: 0.9 });
  const dx = gsap.quickTo('[data-dots]', 'x', { duration: 1.4 }), dy = gsap.quickTo('[data-dots]', 'y', { duration: 1.4 });
  const bx = $$('.ac-bubble').map((b) => ({ x: gsap.quickTo(b, 'x', { duration: 0.8 }), y: gsap.quickTo(b, 'y', { duration: 0.8 }) }));
  hero.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    sx(e.clientX - innerWidth / 2); sy(e.clientY - innerHeight / 2);
    dx(-nx * 30); dy(-ny * 20);
    bx.forEach((b, i) => { b.x(nx * (10 + i * 5)); b.y(ny * (8 + i * 4)); });
  });
  const story = $('[data-story]');
  const px = gsap.quickTo('[data-story-spot]', 'x', { duration: 1 }), py = gsap.quickTo('[data-story-spot]', 'y', { duration: 1 });
  story.addEventListener('pointermove', (e) => { px(e.clientX - innerWidth / 2); py(e.clientY - innerHeight / 2); });
  const finale = $('[data-finale]');
  const objs = $$('[data-obj]').map((o) => ({ x: gsap.quickTo(o.firstElementChild, 'x', { duration: 1 }), y: gsap.quickTo(o.firstElementChild, 'y', { duration: 1 }), d: +o.dataset.depth }));
  finale.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    objs.forEach((o) => { o.x(-nx * 60 * (0.3 + o.d)); o.y(-ny * 40 * (0.3 + o.d)); });
  });
}

/* =============================================================== the journey (desktop + motion) */
let killJourney = null;
let geometry = null; // scroll positions used by the tags / CTA

function buildJourney() {
  const vw = innerWidth, vh = innerHeight;
  const doc = (el) => el.getBoundingClientRect().top + scrollY;
  const story = $('[data-story]'), finale = $('[data-finale]');
  const cards = $$('[data-card]');
  const snotes = $$('[data-snote]');
  const pops = $$('[data-pop]');
  const fBust = $('[data-final-slot]');

  const storyTop = doc(story);
  const per = (story.offsetHeight - vh) / N;
  const storyEnd = storyTop + N * per;
  const finTop = doc(finale);
  const finRange = finale.offsetHeight - vh;
  const end = finTop + finRange;
  geometry = { storyTop, per };
  const U = (px) => px / vh; // timeline time unit = one viewport of scroll

  gsap.set(fBust, { autoAlpha: 0 });
  // each pop-up starts tucked inside its card (behind it) and slides out once the card has landed
  const tucked = (i) => ({ xPercent: i % 2 ? -78 : 78, scale: 0.86, rotation: 0, autoAlpha: 0 });
  gsap.set(pops, { ...tucked(0) });
  pops.forEach((p, i) => gsap.set(p, tucked(i)));
  gsap.set(cards, { y: vh * 1.1, rotation: (i) => (i % 2 ? -9 : 9), autoAlpha: 1 });
  gsap.set(snotes, { autoAlpha: 0, y: 20 });

  const tl = gsap.timeline({ defaults: { ease: 'none' } });

  cards.forEach((card, i) => {
    const s = storyTop + i * per;
    const last = i === N - 1;
    // enter (card 0 rises while the hero is still leaving)
    if (i === 0) tl.to(card, { y: 0, rotation: 2, duration: U(vh * 0.7), ease: 'power2.out' }, U(storyTop - vh * 0.55));
    else tl.to(card, { y: 0, rotation: i % 2 ? -2 : 2, duration: U(per * 0.32), ease: 'power2.out' }, U(s + per * 0.04));
    tl.to(snotes[i], { autoAlpha: 1, y: 0, duration: U(per * 0.12) }, U(s + per * 0.2));
    // leave upward
    const exitAt = last ? storyEnd - per * 0.06 : s + per * 0.64;
    const exitLen = last ? per * 0.06 + vh * 0.55 : per * 0.26;
    // the focal person pops out of the card, then slips back in before the card leaves
    const popIn = i === 0 ? storyTop + per * 0.1 : s + per * 0.3;
    tl.to(pops[i], { xPercent: 0, scale: 1, rotation: i % 2 ? 3 : -3, autoAlpha: 1, duration: U(per * 0.14), ease: 'back.out(1.6)' }, U(popIn))
      .to(pops[i], { ...tucked(i), duration: U(per * 0.1), ease: 'power2.in' }, U(exitAt - per * 0.11));
    tl.to(card, { y: -vh * 1.15, rotation: i % 2 ? 7 : -7, duration: U(exitLen), ease: 'power2.in' }, U(exitAt))
      .to(snotes[i], { autoAlpha: 0, y: -20, duration: U(per * 0.1) }, U(exitAt));
  });
  tl.fromTo('[data-path]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: U(N * per) }, U(storyTop));
  tl.fromTo('[data-watermark]', { yPercent: 0 }, { yPercent: -30, duration: U(N * per) }, U(storyTop));

  // finale: the HOD circle simply pops up in the middle
  tl.fromTo(fBust, { scale: 0.3, y: vh * 0.12, autoAlpha: 0 }, { scale: 1, y: 0, autoAlpha: 1, duration: U(vh * 0.45), ease: 'back.out(1.5)', immediateRender: false }, U(finTop - vh * 0.3));
  const F = (k) => U(finTop + finRange * k);
  tl.fromTo('.ac-finale__title .ac-heading__in', { yPercent: 110 }, { yPercent: 0, duration: U(vh * 0.4), stagger: U(vh * 0.06), ease: 'power3.out' }, U(finTop - vh * 0.35))
    .fromTo('.ac-finale__head', { y: vh * 0.28 }, { y: 0, duration: F(0.45) - U(finTop - vh * 0.2), ease: 'power2.out' }, U(finTop - vh * 0.2))
    .fromTo('[data-finale-sub]', { autoAlpha: 0, y: 20, clipPath: 'inset(0 100% 0 0)' }, { autoAlpha: 1, y: 0, clipPath: 'inset(0 0% 0 0)', duration: F(0.25) - F(0) }, F(0.2))
    .fromTo('[data-mini]', { y: vh * 0.7, rotation: (i) => (i ? 24 : -24) }, { y: 0, rotation: (i) => (i ? 6 : -6), duration: F(0.45) - F(0.05), ease: 'power2.out', stagger: F(0.06) - F(0) }, F(0.05))
    .fromTo('[data-obj]', { x: (i) => (OBJECTS[i].x < 50 ? -1 : 1) * vw * 0.45, y: (i) => (OBJECTS[i].y - 50) * vh * 0.012, rotation: (i) => OBJECTS[i].r * 4, autoAlpha: 0 },
      { x: 0, y: 0, rotation: 0, autoAlpha: 1, duration: F(0.5) - F(0.1), ease: 'power3.out', stagger: F(0.04) - F(0) }, F(0.1))
    .fromTo('[data-finale-label]', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: F(0.2) - F(0), stagger: F(0.05) - F(0) }, F(0.62))
    .fromTo('[data-finale-links]', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: F(0.2) - F(0) }, F(0.72))
    .set({}, {}, U(end));

  const st = ScrollTrigger.create({ animation: tl, start: 0, end, scrub: 0.7 });

  // counter / watermark / theme follow the active card
  const now = $('[data-count-now]'), bar = $('[data-count-bar]'), theme = $('[data-count-theme]'), mark = $('[data-watermark]');
  let active = -1;
  const st2 = ScrollTrigger.create({
    start: storyTop, end: storyEnd,
    onUpdate: (self) => {
      const i = Math.min(N - 1, Math.floor(self.progress * N));
      gsap.set(bar, { scaleX: (i + 1) / N });
      if (i === active) return;
      active = i;
      now.textContent = pad(i + 1);
      mark.textContent = pad(i + 1);
      theme.textContent = ACHIEVEMENTS[i].theme;
      gsap.fromTo([now, mark], { yPercent: 30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, overwrite: 'auto' });
    },
  });

  // ribbon text drifts with scroll
  const st3 = gsap.fromTo('[data-ribbon-text]', { attr: { startOffset: 0 } }, { attr: { startOffset: -900 }, ease: 'none', scrollTrigger: { trigger: '.ac-ribbon', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });

  return () => {
    st.kill(); tl.kill(); st2.kill(); st3.scrollTrigger?.kill(); st3.kill();
    gsap.set([fBust, ...cards, ...snotes, ...pops, '[data-mini]', '[data-obj]', '[data-finale-label]', '[data-finale-links]', '.ac-finale__head', '[data-finale-sub]', '.ac-finale__title .ac-heading__in'], { clearProps: 'all' });
    geometry = null;
  };
}

/* =============================================================== simple mode (mobile / reduced) */
function buildSimple() {
  const fades = [];
  if (!reduced) {
    $$('[data-card]').forEach((c) => fades.push(gsap.from(c, { y: 60, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 88%', once: true } })));
    fades.push(gsap.from('[data-obj]', { scale: 0.4, autoAlpha: 0, stagger: 0.08, duration: 0.8, scrollTrigger: { trigger: '[data-finale]', start: 'top 70%', once: true } }));
    fades.push(gsap.from('[data-mini]', { y: 80, autoAlpha: 0, stagger: 0.12, duration: 0.9, scrollTrigger: { trigger: '[data-finale]', start: 'top 60%', once: true } }));
  }
  return () => fades.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); });
}

/* =============================================================== navigation */
function goToCard(id) {
  const i = ACHIEVEMENTS.findIndex((a) => a.id === id);
  if (i < 0) return;
  if (geometry) scrollTo(geometry.storyTop + i * geometry.per + geometry.per * 0.42, { immediate: reduced });
  else scrollTo(`#ach-${id}`, { offset: -90, immediate: reduced });
}

function wireNav() {
  document.addEventListener('click', (e) => {
    const tag = e.target.closest('[data-goto]');
    if (tag) { e.preventDefault(); goToCard(tag.dataset.goto); history.replaceState(null, '', `#ach-${tag.dataset.goto}`); return; }
    if (e.target.closest('[data-cta], [data-all]')) { e.preventDefault(); goToCard(ACHIEVEMENTS[0].id); }
  });
}

/* =============================================================== boot */
initLenis();
initHeader();
initFooter();
render();
wireNav();

const desktopMotion = () => !reduced && matchMedia('(min-width: 761px)').matches;
let mode = null;
function apply() {
  const next = desktopMotion() ? 'journey' : 'simple';
  killJourney?.();
  document.documentElement.classList.toggle('ac-journey', next === 'journey');
  killJourney = next === 'journey' ? buildJourney() : buildSimple();
  mode = next;
  ScrollTrigger.refresh();
}

intro(() => {
  document.documentElement.classList.add('ac-ready');
  if (!reduced) gsap.to('.ac-circle__slot .ac-bust', { y: -8, rotation: 1.6, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  // award objects drift slowly, each on its own phase (rotation only on the img; x/y belong to the cursor parallax)
  if (!reduced) $$('[data-obj] img').forEach((img, i) => gsap.to(img, { rotation: i % 2 ? 4 : -4, scale: 1.03, duration: 3 + (i % 4) * 0.7, delay: i * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
});
heroAmbient();
onFontsAndImages(() => {
  apply();
  const id = decodeURIComponent(location.hash).match(/^#ach-(.+)$/)?.[1];
  if (id) setTimeout(() => goToCard(id), 300);
});
let rt = 0, lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(() => {
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 120 && mode === 'simple') return; // mobile URL bar
    lastW = innerWidth; lastH = innerHeight;
    apply();
  }, 250);
});
