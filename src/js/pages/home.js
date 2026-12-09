/**
 * Home — a story in eight scenes.
 *  1 Hero: the main building under a clear sky; on scroll a
 *    white fog rises (three parallax layers) until the page is white and the statement appears in it.
 *  2 Messages: Vice-Chancellor and Director, portraits unmasked on scroll, the lead lights up word by word.
 *  3 Programmes: a pinned horizontal track of five cards (PhD marked "coming soon").
 *  4 What you will get: the electric-blue badge emblem; the view flies into its glowing core, the
 *    screen turns white, and a blue path fills down the page through six stops.
 *  5 Campus map: interactive 3D model (three.js) built from the navigation map.
 *  6 Societies, 7 Student area + feedback portal, 8 Social media wall + phone.
 */
import { initLenis } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$, whileVisible } from '../core/utils.js';
import { prefersReducedMotion, isMobile } from '../core/motion.js';
import { initCursor } from '../core/cursor.js';
import { initPageTransition } from '../core/page-transition.js';
import { HERO, MESSAGES, PROGRAMS, ADMISSIONS_URL, JOURNEY, SOCIETIES, STUDENT_AREA, FEEDBACK_URL } from '../../data/home.js';
import { EVENTS } from '../../data/events.js';

const BASE = import.meta.env.BASE_URL || '/';
const reduced = prefersReducedMotion();
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const withBase = (src) => (src.startsWith('/') ? BASE + src.slice(1) : src);
const srcset = (list) => list.map((v) => `${withBase(v.src)} ${v.w}w`).join(', ');

initLenis();
initHeader();
initFooter();
initCursor();
initPageTransition();

const ICON = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
};
const svg = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;
const pic = (p, alt, cls = '', sizes = '(max-width: 760px) 90vw, 40vw', extra = '') =>
  p ? `<picture class="${cls}"><source type="image/avif" srcset="${p.avif}" sizes="${sizes}" /><source type="image/webp" srcset="${p.webp}" sizes="${sizes}" /><img src="${p.src}" alt="${esc(alt)}" loading="lazy" decoding="async" ${extra}/></picture>` : '';
const words = (text) => text.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="hm-wd">${esc(w)}</span>`)).join('');

/* =============================================================== render */
function render() {
  // hero
  $('[data-hero-eyebrow]').textContent = HERO.eyebrow;
  $('[data-hero-statement]').innerHTML = `<span class="hm-line"><span>${esc(HERO.lineA)}</span></span><span class="hm-line"><span>${esc(HERO.lineB)} <b>${esc(HERO.accent)}</b></span></span>`;
  $('[data-hero-sub]').textContent = HERO.sub;

  // messages
  $('[data-messages]').innerHTML = MESSAGES.map((m, i) => `
    <article class="hm-msg hm-msg--${m.id}" data-msg aria-labelledby="msg-${m.id}">
      <figure class="hm-msg__figure${m.photo.cutout ? ' is-cutout' : ''}" data-msg-figure>
        <div class="hm-msg__frame" data-msg-frame>
          ${pic(m.photo, m.photoAlt, 'hm-msg__photo', '(max-width: 760px) 80vw, 34vw', 'data-msg-img')}
        </div>
        <figcaption class="hm-msg__sign"><b>${esc(m.name)}</b><span>${esc(m.role)}</span></figcaption>
        <span class="hm-msg__index" aria-hidden="true">0${i + 1}</span>
      </figure>
      <div class="hm-msg__text">
        <p class="hm-eyebrow" id="msg-${m.id}">${esc(m.kicker)}</p>
        <figure class="hm-msg__quote" data-msg-quote>
          <span class="hm-msg__mark" aria-hidden="true">“</span>
          <blockquote class="hm-msg__lead" data-msg-lead><p>${words(m.lead)}</p></blockquote>
          <figcaption class="hm-msg__by"><span class="hm-msg__dash" aria-hidden="true"></span><b>${esc(m.name)}</b><small>${esc(m.role)}</small></figcaption>
        </figure>
        <div class="hm-msg__body" data-msg-body>
          ${m.body.map((p, k) => `<p${k > 0 ? ' data-more' : ''}>${esc(p)}</p>`).join('')}
          ${m.quote ? `<blockquote data-more>${esc(m.quote)}</blockquote>` : ''}
        </div>
        <div class="hm-msg__actions">
          ${m.body.length > 1 || m.quote ? `<button type="button" class="hm-btn hm-btn--ghost" data-more-btn aria-expanded="false">Read full message</button>` : ''}
          <a class="hm-msg__source" href="${esc(m.source)}" rel="noopener" target="_blank">Source: wum.edu.pk <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </article>`).join('');

  // programmes
  $('[data-prog-track]').innerHTML = PROGRAMS.map((p, i) => `
    <li class="hm-pcard hm-pcard--${p.status}${p.shift === 'Evening' ? ' is-evening' : ''}" data-pcard>
      <span class="hm-pcard__no">0${i + 1}</span>
      <span class="hm-pcard__level">${esc(p.level)}</span>
      <span class="hm-pcard__code" aria-hidden="true">${esc(p.code)}</span>
      <h3 class="hm-pcard__name">${esc(p.name)}</h3>
      ${p.shift ? `<span class="hm-pcard__shift"><i aria-hidden="true"></i>${esc(p.shift)} shift</span>` : '<span class="hm-pcard__shift hm-pcard__shift--soon"><i aria-hidden="true"></i>Coming soon</span>'}
      ${p.status === 'open'
        ? `<a class="hm-pcard__cta" href="${ADMISSIONS_URL}" rel="noopener" target="_blank">Admissions ${svg('arrow')}<span class="visually-hidden"> for ${esc(p.name)}, ${esc(p.shift)} (opens wum.edu.pk)</span></a>`
        : '<span class="hm-pcard__cta is-disabled">Details soon</span>'}
      <span class="hm-pcard__orb" aria-hidden="true"></span>
    </li>`).join('');

  // journey
  $('[data-journey-eyebrow]').textContent = JOURNEY.eyebrow;
  $('[data-journey-title]').innerHTML = JOURNEY.title.map((t) => `<span>${esc(t)}</span>`).join('');
  $('[data-journey-head]').innerHTML = `${esc(JOURNEY.head[0])} <em>${esc(JOURNEY.head[1])}</em>`;
  $('[data-journey-intro]').textContent = JOURNEY.intro;
  $('[data-journey-stops]').innerHTML = JOURNEY.stops.map((s, i) => `
    <li class="hm-stop hm-stop--${i % 2 ? 'right' : 'left'}" data-stop id="get-${s.id}">
      <span class="hm-stop__node" data-node><span>0${i + 1}</span></span>
      <div class="hm-stop__text" data-stop-text>
        ${s.tag ? `<span class="hm-stop__tag">${esc(s.tag)}</span>` : ''}
        <h3 class="hm-stop__title">${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </div>
      <div class="hm-stop__media" data-stop-media>
        ${s.photo ? pic(s.photo, s.alt, 'hm-stop__photo', '(max-width: 760px) 86vw, 26vw') : `<div class="hm-stop__slot"><span>${esc(s.title)}</span><small>Photo coming soon</small></div>`}
      </div>
    </li>`).join('');

  // societies
  const soc = $('[data-soc-slider]');
  if (SOCIETIES.length) {
    const card = (s, dup) => `<li class="hm-socard"${dup ? ' aria-hidden="true"' : ''}><span class="hm-socard__logo"><img src="${withBase(s.logo)}" alt="${dup ? '' : esc(s.name) + ' logo'}" loading="lazy" decoding="async" /></span><b>${esc(s.name)}</b>${s.about ? `<small${s.rtl ? ' dir="rtl" lang="ur"' : ''}>${esc(s.about)}</small>` : ''}</li>`;
    soc.innerHTML = `<ul class="hm-soc__row" data-soc-row>${SOCIETIES.map((x) => card(x)).join('')}${SOCIETIES.map((x) => card(x, true)).join('')}</ul>`;
  } else {
    const slot = (i) => `<li class="hm-socard hm-socard--slot" aria-hidden="true"><span class="hm-socard__logo"><i>${String(i + 1).padStart(2, '0')}</i></span><b>Society</b><small>Logo coming soon</small></li>`;
    soc.innerHTML = `<ul class="hm-soc__row" data-soc-row>${Array.from({ length: 12 }, (_, i) => slot(i % 6)).join('')}</ul>
      <p class="hm-soc__note">The Institute's societies and their logos will appear here.</p>`;
  }

  // student area + feedback
  $('[data-student-tiles]').innerHTML = STUDENT_AREA.map((t, i) => `
    <li class="hm-tile" data-tile><a href="${BASE}student-area/"><span class="hm-tile__icon">${svg(t.icon)}</span><b>${esc(t.label)}</b><small>${esc(t.note)}</small><span class="hm-tile__no">0${i + 1}</span></a></li>`).join('');
  $('[data-feedback]').href = FEEDBACK_URL;

  // social
  const posts = EVENTS.filter((e) => e.images?.length).map((e) => ({
    title: e.title, sub: e.subtitle || e.category, img: e.images[0], link: e.socialLinks?.find((l) => /facebook/.test(l.url))?.url || '',
  }));
  const tile = (p) => `<figure class="hm-post"><img src="${withBase(p.img.webp[0].src)}" alt="" loading="lazy" decoding="async" /><figcaption>${esc(p.title)}</figcaption></figure>`;
  const cols = [0, 1, 2].map((c) => posts.filter((_, i) => i % 3 === c));
  $('[data-social-wall]').innerHTML = cols.map((col, c) => `<div class="hm-wall__col hm-wall__col--${c}"><div class="hm-wall__track">${col.map(tile).join('')}${col.map(tile).join('')}</div></div>`).join('');

  const fbPage = 'https://www.facebook.com/wumofficial';
  $('[data-social-links]').innerHTML = `<li><a class="hm-btn hm-btn--blue" href="${fbPage}" rel="noopener" target="_blank">Follow on Facebook <span aria-hidden="true">↗</span></a></li><li><a class="hm-btn hm-btn--ghost" href="${BASE}events/">See all events</a></li>`;
  const feed = posts.map((p) => `
    <article class="hm-fb">
      <header><span class="hm-fb__ava"><img src="${BASE}favicon.svg" alt="" /></span><span><b>The Women University Multan</b><small>wumofficial</small></span></header>
      <p>${esc(p.title)}</p>
      <img class="hm-fb__img" src="${withBase(p.img.webp[0].src)}" alt="" loading="lazy" decoding="async" />
      <footer>${svg('heart')}${svg('chat')}${svg('share')}${p.link ? `<a href="${esc(p.link)}" rel="noopener" target="_blank" tabindex="-1">View post</a>` : ''}</footer>
    </article>`).join('');
  $('[data-phone-screen]').innerHTML = `
    <div class="hm-fbapp">
      <div class="hm-fbapp__bar"><b>facebook</b><span></span></div>
      <div class="hm-fbapp__cover"><img src="${BASE}img/home/building-1280.webp" alt="" loading="lazy" /></div>
      <div class="hm-fbapp__profile"><span class="hm-fbapp__ava"><img src="${BASE}favicon.svg" alt="" /></span><b>The Women University Multan</b><small>@wumofficial · University</small>
        <a class="hm-fbapp__follow" href="${fbPage}" rel="noopener" target="_blank" tabindex="-1">Follow</a></div>
      <div class="hm-fbapp__feed"><div class="hm-fbapp__track" data-feed>${feed}${feed}</div></div>
    </div>`;
}

/* =============================================================== hero */
// The big "Institute of CS & IT" title lives in the sky: sized so its whole box always sits between
// the menu and the top of the dome (never over the building, never cut by the screen edge).
const DOME_TOP = 0.235; // the dome's top, as a share of the building photo's height
function fitTitle() {
  const title = $('[data-hero-title]');
  const scene = $('.hm-hero__scene');
  if (!title || !scene) return;
  const header = $('.site-header__bar');
  const sr = scene.getBoundingClientRect();
  const top = (header ? header.getBoundingClientRect().bottom : 80) + Math.max(16, innerHeight * 0.025);
  const domeTop = sr.top + sr.height * DOME_TOP;
  const avail = domeTop - top - Math.max(16, innerHeight * 0.03);
  // measure the letters themselves (not the box) at a 100px size, then scale to the space
  title.style.setProperty('--f', '100px');
  const lines = [...title.children];
  const box = (k) => lines.map((l) => l.getBoundingClientRect()[k]);
  const w = Math.max(...box('right')) - Math.min(...box('left'));
  const h = Math.max(...box('bottom')) - Math.min(...box('top'));
  const f = Math.max(28, Math.min((avail / h) * 100, ((innerWidth * 0.92) / w) * 100, 300));
  title.style.setProperty('--f', `${f.toFixed(1)}px`);
  // centre it in the band of sky
  title.style.setProperty('--ty', `${(top + Math.max(0, (avail - (h * f) / 100) / 2)).toFixed(1)}px`);
}

function hero() {
  const stage = $('[data-hero-stage]');
  // letters for the title animation (the h1 keeps its full name in aria-label)
  $$('[data-title-line]').forEach((l) => {
    l.innerHTML = [...l.textContent].map((c) => (c === ' ' ? ' ' : `<span class="hm-tc">${esc(c)}</span>`)).join('');
  });
  fitTitle();
  // refit whenever a web font finishes loading (the display face changes the letter widths)
  document.fonts?.ready.then(fitTitle);
  document.fonts?.addEventListener?.('loadingdone', fitTitle);
  addEventListener('load', fitTitle);
  addEventListener('resize', fitTitle);
  if (reduced) {
    gsap.set('[data-hero-line] > *, .hm-line > span', { autoAlpha: 1, yPercent: 0 });
    return;
  }
  // intro
  gsap.timeline({ delay: 0.15 })
    .from('[data-building]', { yPercent: 6, scale: 1.06, duration: 2, ease: 'power3.out' }, 0)
    .from('[data-sun]', { autoAlpha: 0, scale: 0.6, duration: 2 }, 0.2)
    .from('[data-fog]', { yPercent: 14, autoAlpha: 0, duration: 1.8, stagger: 0.12 }, 0.2)
    .fromTo('[data-hero-title] .hm-tc', { yPercent: 70, rotationX: -75, skewY: 6, autoAlpha: 0 }, { yPercent: 0, rotationX: 0, skewY: 0, autoAlpha: 1, duration: 1.15, stagger: 0.045, ease: 'expo.out' }, 0.35)
    .from('[data-hero-hint]', { autoAlpha: 0, y: 12, duration: 0.8 }, 1.4);

  // scroll: fog rises, the building sinks into it, the statement appears in the white
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  tl.to('[data-hero-title]', { yPercent: -35, autoAlpha: 0, duration: 0.42, ease: 'power1.in' }, 0)
    .to('[data-building]', { yPercent: 4, scale: 1.1, duration: 1 }, 0)
    .to('[data-sun]', { yPercent: 40, autoAlpha: 0.3, duration: 1 }, 0)
    .to('[data-fog="back"]', { yPercent: -58, duration: 0.8 }, 0)
    .to('[data-fog="mid"]', { yPercent: -82, duration: 0.85 }, 0)
    .to('[data-fog-base]', { yPercent: -100, duration: 0.7 }, 0.12)
    .to('[data-fog="front"]', { yPercent: -110, duration: 0.95 }, 0.05)
    .to('[data-hero-hint]', { autoAlpha: 0, duration: 0.1 }, 0)
    .fromTo('[data-hero-eyebrow]', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.6)
    .fromTo('.hm-line > span', { yPercent: 110 }, { yPercent: 0, duration: 0.16, stagger: 0.05, ease: 'power2.out' }, 0.62)
    .fromTo('[data-hero-sub]', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.75)
    .to({}, { duration: 0.15 });
  ScrollTrigger.create({ trigger: '[data-hero]', start: 'top top', end: 'bottom bottom', scrub: 0.6, animation: tl });

  // a breath of wind: the fog drifts sideways forever
  $$('[data-fog]').forEach((f, i) => gsap.to(f, { backgroundPositionX: i % 2 ? '-=1400' : '+=1400', duration: 60 + i * 25, ease: 'none', repeat: -1 }));
  // the building drifts subtly with the pointer
  if (!matchMedia('(pointer: coarse)').matches) {
    const qb = gsap.quickTo('[data-building]', 'x', { duration: 1.4 });
    const qt = gsap.quickTo('[data-hero-title]', 'x', { duration: 1.2 });
    stage.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      qb(nx * 10);
      qt(nx * -16);
    });
  }
}

/* =============================================================== messages */
function messages() {
  $$('[data-msg]').forEach((m) => {
    const btn = $('[data-more-btn]', m);
    btn?.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open);
      btn.textContent = open ? 'Show less' : 'Read full message';
      m.classList.toggle('is-open', open);
      if (!reduced) gsap.from($$('[data-more]', m), { autoAlpha: 0, y: 14, stagger: 0.08, duration: 0.6, clearProps: 'all' });
      ScrollTrigger.refresh();
    });
    if (reduced) return;
    const figure = $('[data-msg-frame]', m), img = $('[data-msg-img]', m);
    gsap.fromTo(figure, { clipPath: 'inset(18% 12% 18% 12% round 400px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none',
      scrollTrigger: { trigger: m, start: 'top 85%', end: 'top 25%', scrub: 0.6 },
    });
    if (img) gsap.fromTo(img, { scale: 1.25, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo($$('.hm-wd', m), { opacity: 0.14 }, {
      opacity: 1, stagger: 0.04, ease: 'none',
      scrollTrigger: { trigger: $('[data-msg-lead]', m), start: 'top 80%', end: 'bottom 45%', scrub: 0.5 },
    });
    gsap.from([...$$('[data-msg-body] > p:not([data-more])', m), $('.hm-msg__actions', m)], {
      autoAlpha: 0, y: 24, stagger: 0.1, duration: 0.9,
      scrollTrigger: { trigger: $('[data-msg-body]', m), start: 'top 85%', once: true },
    });
    gsap.from($('.hm-msg__mark', m), { scale: 0.4, rotate: -12, autoAlpha: 0, duration: 1, ease: 'back.out(1.6)', scrollTrigger: { trigger: $('[data-msg-quote]', m), start: 'top 82%', once: true } });
    gsap.from($('.hm-msg__by', m), { x: -24, autoAlpha: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: $('.hm-msg__by', m), start: 'top 92%', once: true } });
    gsap.from($('.hm-msg__index', m), { yPercent: 60, autoAlpha: 0, scrollTrigger: { trigger: m, start: 'top 70%', end: 'center center', scrub: true } });
  });
}

/* =============================================================== programmes */
function programmes() {
  const track = $('[data-prog-track]');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft));
    const tween = gsap.to(track, { x: () => -dist(), ease: 'none' });
    const st = ScrollTrigger.create({
      trigger: '[data-prog]', start: 'top top', end: () => `+=${dist() + innerHeight * 0.4}`, pin: '[data-prog-pin]', scrub: 0.7,
      animation: tween, invalidateOnRefresh: true,
      onUpdate: (s) => gsap.set('[data-prog-bar]', { scaleX: s.progress }),
    });
    $$('[data-pcard]').forEach((c, i) => {
      gsap.fromTo(c, { rotate: 6, y: 80, autoAlpha: 0.2 }, {
        rotate: 0, y: 0, autoAlpha: 1, ease: 'power2.out',
        scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left 100%', end: 'left 60%', scrub: 0.6 },
      });
    });
    return () => st.kill();
  });
  mm.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.from('[data-pcard]', { y: 50, autoAlpha: 0, stagger: 0.1, duration: 0.8, scrollTrigger: { trigger: track, start: 'top 85%', once: true } });
  });
}

/* =============================================================== badge → journey */
async function badge() {
  const sec = $('[data-badge]');
  const stage = $('[data-badge-stage]');
  let api = null;
  try {
    const { createBadge } = await import('../components/badge-emblem.js');
    api = createBadge(stage);
  } catch (e) {
    sec.classList.add('is-static');
    console.warn('Badge: emblem unavailable', e);
  }
  if (reduced) {
    api?.setProgress(0.4);
    return;
  }
  whileVisible(sec, () => api?.start(), () => api?.stop(), '0px');
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  tl.fromTo('[data-badge-copy] > *', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.15 }, 0.02)
    .to('[data-badge-copy]', { autoAlpha: 0, scale: 0.9, duration: 0.12 }, 0.45)
    .fromTo('[data-badge-flash]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.8)
    .to({}, { duration: 0.05 });
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.5, animation: tl,
    onUpdate: (s) => api?.setProgress(s.progress / 0.95),
  });
}

function journey() {
  const sec = $('[data-journey]');
  const svgEl = $('[data-journey-svg]');
  const stops = $$('[data-stop]');
  let killers = [];

  function build() {
    killers.forEach((k) => k());
    killers = [];
    const W = sec.clientWidth, H = sec.clientHeight;
    const mob = isMobile();
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // waypoints: each node sits beside its stop; the path swings out to the edges between nodes,
    // with a loop between stops 2–3 and 4–5 (like the reference)
    const nodes = stops.map((s) => {
      const n = $('[data-node]', s).getBoundingClientRect(), r = sec.getBoundingClientRect();
      return [n.left - r.left + n.width / 2, n.top - r.top + n.height / 2];
    });
    const sw = mob ? 10 : Math.min(46, W * 0.03);
    const f = (n) => Math.round(n * 10) / 10;
    const P = (q) => `${f(q[0])},${f(q[1])}`;
    let d;
    if (mob) {
      const pts = [[22, 0]];
      nodes.forEach(([x, y], i) => {
        pts.push([x, y]);
        const nxt = nodes[i + 1];
        if (nxt) pts.push([i % 2 ? 10 : 34, (y + nxt[1]) / 2]);
      });
      pts.push([22, H + 40]);
      // Catmull–Rom → cubic Bézier
      d = `M${P(pts[0])}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        d += ` C${P([p1[0] + (p2[0] - p0[0]) / 3, p1[1] + (p2[1] - p0[1]) / 3])} ${P([p2[0] - (p3[0] - p1[0]) / 3, p2[1] - (p3[1] - p1[1]) / 3])} ${P(p2)}`;
      }
    } else {
      // like the reference: the path passes each node heading down (clear of the stop's text),
      // sweeps out to the far edge between stops, and after stops 2 and 4 rolls through one round,
      // open loop on the way
      const C = (c1, c2, p) => ` C${P(c1)} ${P(c2)} ${P(p)}`;
      const [x0, y0] = nodes[0];
      const start = [-W * 0.05, y0 - H * 0.04]; // enters from the left, well below the section heading
      d = `M${P(start)}` + C([x0 * 0.55, start[1]], [x0, y0 - H * 0.05], [x0, y0]);
      nodes.forEach(([x1, y1], i) => {
        const nxt = nodes[i + 1];
        if (!nxt) return;
        const [x2, y2] = nxt, gap = y2 - y1, v = gap * 0.42, h = gap * 0.12;
        const E = x1 < W / 2 ? W * 0.93 : W * 0.07, dir = Math.sign(E - x1);
        if (i === 1 || i === 3) {
          const R = Math.max(sw * 2.2, W * 0.06), a = R * 0.36, span = 2 * Math.PI * a;
          const yl = y1 + gap * 0.44, lx = (x1 + E) / 2 - (dir * span) / 2;
          d += C([x1, y1 + v * 0.8], [lx - dir * h * 2, yl], [lx, yl]);
          for (let k = 1; k <= 48; k++) {
            const t = (k / 48) * 2 * Math.PI;
            d += ` L${P([lx + dir * (a * t + R * Math.sin(t)), yl - R * (1 - Math.cos(t))])}`;
          }
          const ex = lx + dir * span, yE = y1 + gap * 0.62;
          d += C([ex + dir * h * 1.5, yl], [E, yE - h * 1.5], [E, yE]);
          d += C([E, yE + h * 2], [x2, y2 - v * 1.3], [x2, y2]);
        } else {
          const my = (y1 + y2) / 2;
          d += C([x1, y1 + v], [E, my - h * 2], [E, my]) + C([E, my + h * 2], [x2, y2 - v * 1.3], [x2, y2]);
        }
      });
      const [lx, ly] = nodes.at(-1);
      const end = [lx + (lx < W / 2 ? W * 0.4 : -W * 0.4), H + 40];
      d += C([lx, ly + H * 0.25], [end[0], end[1] - H * 0.25], end);
    }
    // decorative blue tape, drifting at the sides
    const tapeA = `M${W * 1.02},${H * 0.08} C${W * 0.86},${H * 0.1} ${W * 0.84},${H * 0.16} ${W * 0.9},${H * 0.19} S${W * 1.05},${H * 0.14} ${W * 0.92},${H * 0.24} S${W * 0.84},${H * 0.3} ${W * 1.03},${H * 0.31}`;
    const tapeB = `M${-W * 0.03},${H * 0.55} C${W * 0.1},${H * 0.56} ${W * 0.13},${H * 0.6} ${W * 0.06},${H * 0.63} S${-W * 0.04},${H * 0.66} ${W * 0.08},${H * 0.69} S${W * 0.14},${H * 0.74} ${-W * 0.03},${H * 0.76}`;
    const label = `${JOURNEY.ribbon}  ///  `.repeat(14);
    svgEl.innerHTML = `
      <defs>
        <linearGradient id="hm-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b8cff"/><stop offset="1" stop-color="#1a3fbf"/></linearGradient>
        <filter id="hm-soft" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#0a1a5c" flood-opacity="0.25"/></filter>
      </defs>
      ${mob ? '' : `<g class="hm-tape" data-tape><path id="hm-tape-a" d="${tapeA}"/><path class="hm-tape__band" d="${tapeA}"/><text><textPath href="#hm-tape-a" startOffset="0" data-tape-text>${label}</textPath></text></g>
      <g class="hm-tape" data-tape><path id="hm-tape-b" d="${tapeB}"/><path class="hm-tape__band" d="${tapeB}"/><text><textPath href="#hm-tape-b" startOffset="0" data-tape-text>${label}</textPath></text></g>`}
      <path class="hm-path__track" d="${d}" stroke-width="${sw}"/>
      <path class="hm-path__fill" d="${d}" stroke-width="${sw}" filter="url(#hm-soft)" data-fill/>`;
    const fill = $('[data-fill]', svgEl);
    const L = fill.getTotalLength();
    // length at which the path first reaches each height (so the head follows the reader's eye)
    const samples = [];
    for (let l = 0; l <= L; l += 6) samples.push([l, fill.getPointAtLength(l).y]);
    const lenAtY = (y) => {
      let best = 0;
      for (const [l, py] of samples) {
        if (py <= y) best = l;
        else if (py > y + 60) break;
      }
      return best;
    };
    fill.style.strokeDasharray = `${L} ${L}`;
    if (reduced) {
      fill.style.strokeDashoffset = 0;
      stops.forEach((s) => s.classList.add('is-on'));
      return;
    }
    fill.style.strokeDashoffset = L;
    const st = ScrollTrigger.create({
      trigger: sec, start: 'top bottom', end: 'bottom top',
      onUpdate: () => {
        const y = innerHeight * 0.58 - sec.getBoundingClientRect().top;
        gsap.to(fill, { strokeDashoffset: L - lenAtY(y), duration: 0.5, ease: 'power2.out', overwrite: true });
        stops.forEach((s, i) => s.classList.toggle('is-on', nodes[i][1] < y + 4));
      },
    });
    killers.push(() => st.kill());
    $$('[data-tape-text]', svgEl).forEach((t, i) => {
      const tw = gsap.fromTo(t, { attr: { startOffset: i ? -400 : 0 } }, { attr: { startOffset: i ? 0 : -400 }, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
      killers.push(() => tw.scrollTrigger?.kill());
    });
    $$('[data-tape]', svgEl).forEach((g, i) => {
      const tw = gsap.fromTo(g, { y: i ? 160 : -60 }, { y: i ? -160 : 120, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
      killers.push(() => tw.scrollTrigger?.kill());
    });
  }

  // stop contents: text slides in, the photo rises with a slight tilt, and both leave as they scroll away
  if (!reduced) {
    stops.forEach((s, i) => {
      const dir = i % 2 ? -1 : 1;
      const tl = gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 85%', end: 'bottom 10%', scrub: 0.6 } });
      tl.fromTo($('[data-stop-text]', s), { x: 60 * dir, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.3 })
        .fromTo($('[data-stop-media]', s), { y: 120, rotate: 5 * dir, autoAlpha: 0 }, { y: 0, rotate: -1.5 * dir, autoAlpha: 1, duration: 0.35 }, 0.05)
        .to({}, { duration: 0.35 })
        .to($('[data-stop-text]', s), { y: -60, autoAlpha: 0, duration: 0.25 })
        .to($('[data-stop-media]', s), { y: -140, rotate: 3 * dir, autoAlpha: 0, duration: 0.25 }, '<');
    });
    gsap.from('.hm-journey__head > *', { y: 40, autoAlpha: 0, stagger: 0.1, scrollTrigger: { trigger: sec, start: 'top 75%', once: true } });
  }
  build();
  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => (build(), ScrollTrigger.refresh()), 250);
  });
  return build;
}

/* =============================================================== campus map */
function campusMap() {
  const sec = $('[data-map]');
  const view = $('[data-map-view]');
  let api = null, loading = false;
  const list = $('[data-map-places]'), info = $('[data-map-info]');
  const showInfo = (pl, b) => {
    $$('[data-place]', list).forEach((x) => x.setAttribute('aria-pressed', x.dataset.place === pl?.id));
    info.innerHTML = pl ? `<b>${esc(pl.name)}</b><span>${esc(b?.note || pl.sub || '')}</span>` : '';
  };
  const init = async () => {
    if (api || loading) return;
    loading = true;
    try {
      const { createCampusMap } = await import('../components/campus-map-3d.js');
      api = createCampusMap({ canvas: $('[data-map-canvas]'), labels: $('[data-map-labels]'), tip: $('[data-map-tip]'), onSelect: showInfo });
      list.innerHTML = api.places.map((p) => `<li><button type="button" data-place="${p.id}" aria-pressed="false"><b>${esc(p.name)}</b><small>${esc(p.sub)}</small></button></li>`).join('');
      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-place]');
        if (b) api.flyTo(b.dataset.place);
      });
      $('[data-map-reset]').addEventListener('click', () => api.reset());
      whileVisible(view, () => api.start(), () => api.stop(), '0px');
      if (reduced) api.renderOnce();
      view.classList.add('is-ready');
    } catch (e) {
      console.warn('Map: WebGL unavailable', e);
      const fb = $('[data-map-fallback]');
      fb.hidden = false;
      fb.innerHTML = `<img src="${BASE}img/home/campus-map.png" alt="Navigation map of The Women University Multan" />`;
    }
  };
  const io = new IntersectionObserver(([e]) => e.isIntersecting && (init(), io.disconnect()), { rootMargin: '600px' });
  io.observe(sec);
  if (!reduced) gsap.from('.hm-map__head > *, .hm-map__frame', { y: 50, autoAlpha: 0, stagger: 0.08, scrollTrigger: { trigger: sec, start: 'top 75%', once: true } });
}

/* =============================================================== societies / student / social */
function lower() {
  if (reduced) return;
  // societies: endless drift, faster while scrolling
  const row = $('[data-soc-row]');
  if (row && !SOCIETIES.length) row.innerHTML += row.innerHTML;
  const loop = gsap.to(row, { xPercent: -50, ease: 'none', duration: 40, repeat: -1 });
  ScrollTrigger.create({
    trigger: '[data-soc]', start: 'top bottom', end: 'bottom top',
    onUpdate: (s) => gsap.to(loop, { timeScale: 1 + Math.min(4, Math.abs(s.getVelocity()) / 400), duration: 0.2, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1 }) }),
  });
  gsap.from('[data-tile]', { y: 60, autoAlpha: 0, stagger: 0.1, scrollTrigger: { trigger: '[data-student-tiles]', start: 'top 85%', once: true } });
  gsap.from('[data-feedback]', { y: 80, rotate: 2, autoAlpha: 0, scrollTrigger: { trigger: '[data-feedback]', start: 'top 90%', once: true } });

  // social: the wall scrolls by itself (CSS), and leans into the scroll; the phone rises and straightens
  gsap.fromTo('[data-phone]', { y: 140, rotate: 8, rotateY: -18 }, { y: 0, rotate: -2, rotateY: 0, ease: 'none', scrollTrigger: { trigger: '[data-social]', start: 'top bottom', end: 'center center', scrub: 0.7 } });
  $$('.hm-wall__col').forEach((c, i) => gsap.fromTo(c, { y: i % 2 ? -120 : 80 }, { y: i % 2 ? 80 : -120, ease: 'none', scrollTrigger: { trigger: '[data-social]', start: 'top bottom', end: 'bottom top', scrub: true } }));
  gsap.from('.hm-social__copy > *', { y: 40, autoAlpha: 0, stagger: 0.08, scrollTrigger: { trigger: '[data-social]', start: 'top 70%', once: true } });
}

/* =============================================================== boot */
render();
hero();
messages();
programmes();
badge();
journey();
campusMap();
lower();
addEventListener('load', () => ScrollTrigger.refresh());
