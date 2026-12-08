/**
 * Achievements — MotionSites "protein iced tea" storytelling, adapted:
 *   intro: wordmark settles, the HOD cutout rises, the ring draws and three circles
 *          travel along it, the heading column masks up;
 *   pinned stage (desktop + motion): the hero lifts away with the curved ribbon as
 *          its lower edge while the SAME cutout travels down into the story, then
 *          alternates left/right beside six achievement cards, and ends centred with
 *          the orbit returning around it;
 *   mobile / reduced motion: the same content as a stacked list.
 * Content comes from src/data/achievements.js only.
 */
import { initLenis, scrollTo } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$, onFontsAndImages } from '../core/utils.js';
import { ACHIEVEMENTS, PILLARS, HOD } from '../../data/achievements.js';

const BASE = import.meta.env.BASE_URL || '/';
const withBase = (p) => (p ? BASE.replace(/\/$/, '') + p : p);
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ICONS = {
  cap: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  medal: '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/><path d="M12 18v-2h-.5"/>',
  landmark: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2 20 7H4z"/>',
  out: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
};
const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const ARROW = '<svg viewBox="0 0 40 30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 4c8 2 16 8 22 20"/><path d="m19 21 6 3 1-7"/></svg>';

const FINAL_ANGLES = [-152, -180, -208]; // three circles down the left of the ring
const indexOf = (id) => Math.max(0, ACHIEVEMENTS.findIndex((a) => a.id === id));

/* ---------------------------------------------------------------- render */
function pictureHTML(img, { alt = '', sizes = '540px', cls = '' } = {}) {
  const set = (arr) => arr.map((v) => `${withBase(v.src)} ${v.w}w`).join(', ');
  return `<picture class="${cls}">
    <source type="image/avif" srcset="${set(img.avif)}" sizes="${sizes}" />
    <source type="image/webp" srcset="${set(img.webp)}" sizes="${sizes}" />
    <img src="${withBase(img.webp.at(-1).src)}" alt="${esc(alt)}" width="${img.w}" height="${img.h}" loading="lazy" decoding="async" />
  </picture>`;
}

function visualHTML(a) {
  if (a.visual === 'dashboard')
    return `<div class="ach-vis ach-vis--dashboard" aria-hidden="true"><span class="ach-vis__grid"></span>
      <span class="ach-vis__tag">Digital innovation</span>
      <span class="ach-vis__panel ach-vis__panel--a"></span><span class="ach-vis__panel ach-vis__panel--b"></span><span class="ach-vis__panel ach-vis__panel--c"></span><span class="ach-vis__gauge"></span>
      <p class="ach-vis__word">Roshan<br />Punjab</p></div>`;
  if (a.visual === 'live')
    return `<div class="ach-vis ach-vis--live" aria-hidden="true"><span class="ach-vis__grid"></span>
      <span class="ach-vis__tag"><span class="ach-vis__live-dot"></span>Live</span>
      <span class="ach-vis__rings"><span></span><span></span><span></span></span>
      <p class="ach-vis__word">Live<br />Sessions</p></div>`;
  if (a.visual === 'deploy')
    return `<div class="ach-vis ach-vis--deploy" aria-hidden="true"><span class="ach-vis__grid"></span>
      <span class="ach-vis__tag">AI-powered bootcamps</span>
      <svg class="ach-vis__circuit" viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="2"><path d="M0 30h60l20 20h60l20-20h40"/><path d="M0 80h40l20-20h40"/><path d="M100 60v50h60l20 20"/><circle cx="100" cy="60" r="5" fill="currentColor"/><circle cx="160" cy="110" r="5" fill="currentColor"/><circle cx="140" cy="50" r="5" fill="currentColor"/></svg>
      <p class="ach-vis__word"><span class="ach-vis__brace">{</span> Deploy <span class="ach-vis__brace">}</span></p></div>`;
  return '';
}

function cardHTML(a, i) {
  const side = i % 2 === 0 ? 'right' : 'left';
  let media;
  if (a.image) {
    const contain = a.imageFit === 'contain';
    media = `<figure class="ach-card__media${contain ? ' ach-card__media--contain' : ''}" data-media>
      ${contain ? `<img class="ach-card__backdrop" src="${withBase(a.image.webp[0].src)}" alt="" aria-hidden="true" loading="lazy" />` : ''}
      ${pictureHTML(a.image, { alt: a.imageAlt, sizes: '(max-width: 760px) 92vw, 540px', cls: 'ach-card__photo' })}
      ${a.badge ? `<span class="ach-card__badge" data-badge>${esc(a.badge)}</span>` : ''}
    </figure>`;
  } else media = `<div class="ach-card__media" data-media>${visualHTML(a)}</div>`;

  const [primary, ...rest] = a.links;
  const linkIcon = (l) => icon(l.facebook ? 'facebook' : 'out');
  const links = primary
    ? `<a class="ach-btn" href="${esc(primary.url)}" target="_blank" rel="noopener" aria-label="${esc(primary.label)}: ${esc(a.title)} (opens in a new tab)">${esc(primary.label)} ${linkIcon(primary)}</a>` +
      rest.map((l) => `<a class="ach-link" href="${esc(l.url)}" target="_blank" rel="noopener" aria-label="${esc(l.label)}: ${esc(a.title)} (opens in a new tab)">${esc(l.label)}</a>`).join('')
    : '<p class="ach-card__soon">Official details coming soon</p>';

  const avatar = withBase(HOD.webp[0].src);
  return `<article class="ach-card" id="ach-${a.id}" data-card data-side="${side}"${a.variant ? ` data-variant="${a.variant}"` : ''} aria-labelledby="ach-t-${a.id}">
    <p class="ach-card__note" data-note>${side === 'left' ? '' : ARROW}${esc(a.theme)}${side === 'left' ? ARROW : ''}</p>
    <div class="ach-card__in" data-in>
      ${media}
      <div class="ach-card__body" data-body>
        <div class="ach-card__top"><span class="ach-card__num">${a.number}</span><span class="ach-card__theme">${esc(a.theme)}</span>${a.date ? `<span class="ach-card__date">${esc(a.date)}</span>` : ''}</div>
        <h2 class="ach-card__title" id="ach-t-${a.id}">${esc(a.title)}</h2>
        <div class="ach-card__desc">${a.description.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        <div class="ach-card__focal">
          <span class="ach-card__avatar" aria-hidden="true" style="background:url('${avatar}') 42% 8% / 320% no-repeat var(--c-white)"></span>
          <dl>
            <dt>${esc(a.focal.label)}</dt>
            <dd class="is-name">${esc(a.focal.name)}</dd>
            <dd>${esc(a.focal.department)}, ${esc(a.focal.university)}</dd>
          </dl>
        </div>
        <div class="ach-card__links">${links}</div>
      </div>
    </div>
  </article>`;
}

function render() {
  $('[data-cards]').innerHTML = ACHIEVEMENTS.map(cardHTML).join('');
  $('[data-orbit]').innerHTML = PILLARS.map(
    (p, i) => `<button class="ach-pillar" type="button" style="--a:${FINAL_ANGLES[i]}deg" data-goto="${p.goTo}" aria-label="${esc(p.label)}: view achievement">
      <span class="ach-pillar__disc">${icon(p.icon, 'ach-pillar__icon')}<span class="ach-pillar__label">${esc(p.label).replace(' ', '<br />')}</span></span></button>`,
  ).join('');
  $('[data-pills]').innerHTML = PILLARS.map((p) => `<button class="ach-pill" type="button" data-goto="${p.goTo}">${icon(p.icon)}${esc(p.label)}</button>`).join('');
  $('[data-dots]').innerHTML = ACHIEVEMENTS.map((a, i) => `<button class="ach__dot" type="button" data-go="${i}" aria-label="Achievement ${a.number}: ${esc(a.title)}"></button>`).join('');
}

/* ---------------------------------------------------------------- navigation */
let goTo = (i) => {
  const card = $$('[data-card]')[i];
  if (card) scrollTo(card, { offset: -90 });
};
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go], [data-goto]');
  if (!g) return;
  goTo(g.dataset.goto ? indexOf(g.dataset.goto) : +g.dataset.go);
});

/* ---------------------------------------------------------------- motion */
function intro(subject) {
  const tl = gsap.timeline({ delay: 0.1, defaults: { ease: 'power3.out' } });
  tl.fromTo('[data-wordmark]', { y: () => innerHeight * 0.24, scale: 1.12 }, { y: 0, scale: 1, duration: 1.1, ease: 'expo.inOut' }, 0)
    .fromTo(subject, { yPercent: 26, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.2 }, 0.7)
    .fromTo('.ach__ring circle', { strokeDashoffset: 74 }, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' }, 0.85)
    .fromTo('.ach-pillar', { '--a': '-40deg', autoAlpha: 0 }, { '--a': (i) => `${FINAL_ANGLES[i]}deg`, autoAlpha: 1, duration: 1.4, ease: 'power3.inOut', stagger: 0.13 }, 1.0)
    .fromTo('.ach__line > span', { y: 0, yPercent: 110 }, { y: 0, yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.08 }, 1.05)
    .fromTo('.ach__sub, .ach__desc, .ach__pills, .ach__cta, .ach__bar', { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.07 }, 1.3);
  return tl;
}

function pinned(section) {
  section.classList.add('ach--pin');
  const hero = $('[data-hero]');
  const traveler = $('[data-traveler]');
  const ring = $('[data-ring]');
  const orbit = $('[data-orbit]');
  const cards = $$('[data-card]');
  const ribbonText = $('[data-ribbon-text]');
  const steps = $('[data-steps]');
  const count = $('[data-count]');
  const dots = $$('.ach__dot');
  const AR = HOD.w / HOD.h;

  const W = () => innerWidth;
  const H = () => innerHeight;
  const h0 = () => traveler.offsetHeight;
  const hx = () => traveler.offsetLeft + traveler.offsetWidth / 2;
  const hy = () => traveler.offsetTop + traveler.offsetHeight / 2;
  // the subject's resting place beside card i (left for even, right for odd)
  const slot = (i) => {
    const left = i % 2 === 0;
    const hs = Math.min(0.62 * H(), (0.4 * W()) / AR);
    return { x: (left ? 0.285 : 0.715) * W() - hx(), y: 0.56 * H() - hy(), scale: hs / h0(), rotation: left ? -3 : 3 };
  };
  const finale = () => {
    const s = (0.56 * H()) / h0();
    return { x: 0.5 * W() - hx(), y: H() - (h0() * s) / 2 + 0.04 * H() - hy(), scale: s };
  };
  const fn = (f, k) => () => f()[k];

  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const inTimes = [];

  // A · hero lifts away; the ribbon (its curved lower edge) sweeps up; the subject travels down
  tl.addLabel('hero', 0)
    .to('[data-bar]', { autoAlpha: 0, duration: 0.15 }, 0)
    .to(hero, { y: () => -(hero.offsetHeight + (W() * 520) / 1440) - 10, duration: 1.3 }, 0)
    .to(ribbonText, { attr: { startOffset: -760 }, duration: 1.3 }, 0)
    .to([ring, orbit], { y: () => -0.8 * H(), duration: 0.9, ease: 'power1.in' }, 0)
    .to([ring, orbit], { autoAlpha: 0, duration: 0.25 }, 0.6)
    .to('.ach-pillar', { '--spin': '-40deg', duration: 0.9 }, 0)
    .to(traveler, { y: () => -0.05 * H(), rotation: -6, scale: 0.96, duration: 0.45, ease: 'power1.out' }, 0)
    .to(traveler, { x: fn(() => slot(0), 'x'), y: fn(() => slot(0), 'y'), scale: fn(() => slot(0), 'scale'), rotation: -3, duration: 0.85, ease: 'power2.inOut' }, 0.45)
    .fromTo(steps, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 1.2);

  // B · six achievements; the subject hops sides between them
  let t = 1.3;
  cards.forEach((card, i) => {
    const inner = card.querySelector('[data-in]');
    const dir = card.dataset.side === 'right' ? 1 : -1;
    const sport = card.dataset.variant === 'sport';
    inTimes.push(t);
    tl.fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, t)
      .fromTo(inner, { x: 90 * dir, y: 30, rotation: (sport ? 9 : 5) * dir, scale: 0.94 }, { x: 0, y: 0, rotation: sport ? -1.5 * dir : 0, scale: 1, duration: 0.45, ease: 'power3.out' }, t)
      .fromTo(card.querySelector('[data-media]'), { clipPath: 'inset(0 0 100% 0 round 0px)' }, { clipPath: 'inset(0 0 0% 0 round 0px)', duration: 0.4, ease: 'power2.out' }, t + 0.08)
      .fromTo(card.querySelector('[data-body]').children, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.28, stagger: 0.035, ease: 'power2.out' }, t + 0.06)
      .fromTo(card.querySelector('[data-note]'), { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.25 }, t + 0.25);
    const badge = card.querySelector('[data-badge]');
    if (badge) tl.fromTo(badge, { scale: 0, rotation: -40 }, { scale: 1, rotation: 0, duration: 0.35, ease: 'back.out(2.2)' }, t + 0.3);
    tl.addLabel(`s${i}`, t + 0.5);
    // hold, then leave
    tl.to(inner, { x: -60 * dir, y: -24, rotation: -3 * dir, duration: 0.3, ease: 'power2.in' }, t + 0.95).to(card, { autoAlpha: 0, duration: 0.12 }, t + 1.13);
    if (i < cards.length - 1) {
      const n = i + 1;
      tl.to(traveler, { x: fn(() => slot(n), 'x'), y: fn(() => slot(n), 'y'), scale: fn(() => slot(n), 'scale'), rotation: n % 2 ? 3 : -3, duration: 0.6, ease: 'power2.inOut' }, t + 0.95);
      t += 1.25;
    } else t += 0.95;
  });

  // C · finale: subject centred, the orbit returns around her, closing line
  tl.to(steps, { autoAlpha: 0, duration: 0.2 }, t)
    .to(traveler, { x: fn(finale, 'x'), y: fn(finale, 'y'), scale: fn(finale, 'scale'), rotation: 0, duration: 0.7, ease: 'power2.inOut' }, t)
    .to([ring, orbit], { x: fn(finale, 'x'), y: fn(finale, 'y'), scale: fn(finale, 'scale'), duration: 0.7, ease: 'power2.inOut' }, t + 0.05)
    .to([ring, orbit], { autoAlpha: 1, duration: 0.3 }, t + 0.35)
    .to('.ach-pillar', { '--spin': '0deg', duration: 0.7, ease: 'power2.out' }, t + 0.1)
    // keep the circles legible although the orbit shrinks with her
    .to('.ach-pillar__disc', { scale: () => Math.min(1.5, 0.85 / finale().scale), duration: 0.7, ease: 'power2.inOut' }, t + 0.05)
    .fromTo('[data-finale]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' }, t + 0.35)
    .addLabel('finale', t + 0.8)
    .to({}, { duration: 0.45 });

  const setStep = (i) => {
    count.textContent = ACHIEVEMENTS[i].number;
    dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
  };
  let current = -1;
  const st = ScrollTrigger.create({
    animation: tl,
    trigger: section,
    start: 'top top',
    end: () => '+=' + Math.round(tl.duration() * 0.72 * H()),
    pin: true,
    scrub: 0.8,
    invalidateOnRefresh: true,
  });
  // Follow the scrubbed timeline itself (ScrollTrigger.onUpdate runs before scrub catches up).
  tl.eventCallback('onUpdate', () => {
    const time = tl.time();
    let i = 0;
    inTimes.forEach((ti, k) => time >= ti - 0.2 && (i = k));
    if (i !== current) setStep((current = i));
  });
  setStep(0);

  goTo = (i) => {
    const time = tl.labels[`s${i}`] ?? 0;
    scrollTo(st.start + (time / tl.duration()) * (st.end - st.start));
  };

  const introTl = intro(traveler);
  return () => {
    introTl.kill();
    section.classList.remove('ach--pin');
    goTo = (i) => $$('[data-card]')[i] && scrollTo($$('[data-card]')[i], { offset: -90 });
  };
}

function flow() {
  const introTl = intro('[data-hod-static]');
  gsap.to('[data-ribbon-text]', { attr: { startOffset: -500 }, ease: 'none', scrollTrigger: { trigger: '.ach__ribbon', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('[data-card]').forEach((card) => {
    gsap.fromTo(card.querySelector('[data-in]'), { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 85%' } });
    gsap.fromTo(card.querySelector('[data-media]'), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'power2.out', scrollTrigger: { trigger: card, start: 'top 80%' } });
  });
  gsap.fromTo('[data-finale]', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, scrollTrigger: { trigger: '[data-finale]', start: 'top 85%' } });
  return () => introTl.kill();
}

/* ---------------------------------------------------------------- boot */
initLenis();
initHeader();
initFooter();
render();

const section = $('[data-ach]');
const mm = gsap.matchMedia();
mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => pinned(section));
mm.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => flow());
onFontsAndImages(() => ScrollTrigger.refresh());

// deep link: #ach-<id>
const deep = location.hash.match(/^#ach-([\w-]+)/);
if (deep) requestAnimationFrame(() => goTo(indexOf(deep[1])));
