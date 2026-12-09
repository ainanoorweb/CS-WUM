/**
 * CONTACT — "The Front Desk".
 * Hero (CONTACT US, signal rings, glossy objects) → contact directory →
 * the letter (stepped form + envelope send) → campus map → motto marquee → master footer.
 * Everything factual renders from public/data/wum-knowledge.json (see core/knowledge.js).
 */
import { initLenis } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$, whileVisible } from '../core/utils.js';
import { prefersReducedMotion, isTouch, isMobile } from '../core/motion.js';
import { loadKB } from '../core/knowledge.js';
import { initCursor } from '../core/cursor.js';
import { initMagnetic } from '../core/magnetic.js';
import { initCopy } from '../core/copy.js';
import { initPageTransition } from '../core/page-transition.js';
import { splitLetters, revealLetters, scrambleOnHover } from '../core/split-text.js';
import { renderChannelDirectory } from '../components/channel-directory.js';
import { initLetterForm } from '../components/letter-form.js';
import { initCampusMap } from '../components/campus-map.js';
import { initMarquee } from '../components/marquee.js';
import site from '../../site.config.js';

const BASE = import.meta.env.BASE_URL || '/';
const reduced = prefersReducedMotion();
const cfg = site.contact;

initLenis();
initHeader();
initFooter();
initCopy();
initCursor();

/* ---------------- hero: signal rings that ripple out from the cursor ---------------- */
function signalRings() {
  const cv = $('[data-rings]');
  if (reduced || !cv) return;
  const ctx = cv.getContext('2d');
  const rings = [];
  let w = 0, h = 0, dpr = 1, raf = 0, last = 0, mx = innerWidth * 0.5, my = innerHeight * 0.55;
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
  };
  size();
  addEventListener('resize', size);
  cv.parentElement.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
  });
  const frame = (t) => {
    raf = requestAnimationFrame(frame);
    if (t - last > 900) { // 3 rings in flight at most
      last = t;
      rings.push({ x: mx, y: my, r: 8, a: 0.5 });
      if (rings.length > 3) rings.shift();
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    rings.forEach((g) => {
      g.r += 2.2; g.a *= 0.985;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(190,205,255,${g.a})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
  };
  whileVisible(cv, () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }, () => cancelAnimationFrame(raf));
}

/* ---------------- hero: objects (parallax + idle float) and letters (cursor springs) ---------------- */
function heroMotion() {
  const hero = $('[data-ct-hero]');
  const word = $('[data-ct-word]');
  const letters = splitLetters(word);
  const objs = $$('[data-obj]');
  if (reduced) return;

  // intro (~2.4s): gradient settles → letters mask up → objects pop → copy → hint
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo('.ct-hero__glow', { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.4 }, 0)
    .add(revealLetters(word, { duration: 1, stagger: 0.04 }), 0.2)
    .fromTo(objs, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.8, ease: 'back.out(1.7)', stagger: 0.1 }, 0.8)
    .fromTo('.ct-hero__copy > *', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1 }, 1.4)
    .fromTo('[data-ct-hint]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 2.2);

  // idle float, each with its own phase
  objs.forEach((o, i) => gsap.to(o.firstElementChild, { y: 8, rotation: i % 2 ? 3 : -3, duration: 2.4 + i * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.3 }));

  if (!isTouch()) {
    // 3-depth parallax + tilt toward the cursor
    const movers = objs.map((o) => ({ x: gsap.quickTo(o, 'x', { duration: 0.9, ease: 'power3.out' }), y: gsap.quickTo(o, 'y', { duration: 0.9, ease: 'power3.out' }), r: gsap.quickTo(o, 'rotationY', { duration: 0.9 }), d: +o.dataset.depth || 0.5 }));
    // letters: scale/skew springs by cursor proximity (no variable Thunder axis available)
    const ls = letters.map((l) => ({ el: l, s: gsap.quickTo(l, 'scaleY', { duration: 0.6, ease: 'elastic.out(1, 0.5)' }), k: gsap.quickTo(l, 'skewX', { duration: 0.6, ease: 'elastic.out(1, 0.5)' }) }));
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      movers.forEach((m) => { m.x(-nx * 60 * m.d); m.y(-ny * 40 * m.d); m.r(nx * 25); });
      ls.forEach((l) => {
        const r = l.el.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        const f = Math.max(0, 1 - d / 260);
        l.s(1 + f * 0.12);
        l.k(f * Math.sign(e.clientX - (r.left + r.width / 2)) * -6);
      });
    });
  }

  // scroll: objects drift apart, word sinks
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
    .to(objs, { x: (i) => (i % 2 ? 1 : -1) * (120 + i * 30), y: (i) => -80 - i * 20, autoAlpha: 0, ease: 'none' }, 0)
    .to(word, { yPercent: 25, ease: 'none' }, 0);
}

/* ---------------- sections ---------------- */
function sectionMotion() {
  if (reduced) return;
  $$('[data-split]').forEach((h) => {
    splitLetters(h);
    ScrollTrigger.create({ trigger: h, start: 'top 85%', once: true, onEnter: () => revealLetters(h) });
  });
  // the light section wipes up over the hero along a curved edge
  gsap.fromTo('.ct-lines', { clipPath: 'ellipse(80% 0% at 50% 100%)' }, { clipPath: 'ellipse(150% 100% at 50% 100%)', ease: 'none', scrollTrigger: { trigger: '.ct-lines', start: 'top bottom', end: 'top 35%', scrub: true } });
  gsap.from('.ct-letter__intro > *', { y: 30, autoAlpha: 0, stagger: 0.1, duration: 0.8, scrollTrigger: { trigger: '.ct-letter', start: 'top 70%' } });
  gsap.from('[data-sheet]', { y: 80, rotation: 3, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.ct-letter', start: 'top 70%' } });
  gsap.from('.ct-map__grid > *', { y: 40, autoAlpha: 0, stagger: 0.12, duration: 0.9, scrollTrigger: { trigger: '.ct-map', start: 'top 70%' } });
}

/* directory rows: each slides in from the right with a clip reveal, details stagger after */
function directoryMotion(rows) {
  rows.forEach((row) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 85%', once: true } });
    tl.fromTo(row, { clipPath: 'inset(0 0 0 100% round 28px)', x: 60 }, { clipPath: 'inset(0 0 0 0% round 28px)', x: 0, duration: 1, ease: 'power4.out' })
      .fromTo(row.querySelector('.dir__num'), { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7 }, 0.25)
      .fromTo(row.querySelectorAll('.dir__item, .dir__btn'), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.05 }, 0.35);
  });
}

/* ---------------- boot ---------------- */
heroMotion();
initPageTransition();
scrambleOnHover($$('.site-header__links a'));
signalRings();
initLetterForm({ endpoint: cfg.endpoint ? BASE.replace(/\/$/, '') + cfg.endpoint : '', to: cfg.contactFormTo });

loadKB().then((kb) => {
  const rows = renderChannelDirectory(kb, { showPhones: cfg.showPhoneNumbers, base: BASE });
  if (!reduced && rows.length) directoryMotion(rows);
  initCampusMap(kb, { showPhones: cfg.showPhoneNumbers });
  initMarquee(kb);
  sectionMotion();
  initMagnetic();
  ScrollTrigger.refresh();
}).catch((e) => {
  console.error(e);

});
