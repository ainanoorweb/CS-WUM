/**
 * FACULTY PAGE — timeline orchestration (see docs/MOTION-MAP.md)
 *
 *  Intro (load)  : woman rises → FACULTY mask-up → desk slides in → ID card drops & swings → hint
 *  Pin phase 1   : hero leaves; the laptop leaves her hand, turns to camera, floats to centre; blue → studio
 *  Pin phase 2   : screen flashes on; the real faculty section is mapped into the screen; zoom until the
 *                  screen *is* the page; bezel fades; first folders are dealt; pin releases
 *  Then          : remaining folders deal in · HOD liquid reveal · footer callback (card hangs again)
 */
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { initLenis, scrollTo } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { $, $$, lerp } from '../core/utils.js';
import { prefersReducedMotion, isMobile, isTouch } from '../core/motion.js';
import { HangingCard } from '../components/id-card-physics.js';
import { initFolderCards, dealFrom, dealTo, dealOnScroll } from '../components/folder-card.js';
import { initProfileOverlay } from '../components/profile-overlay.js';
import { initHod } from '../components/hod.js';
import faculty from '../../data/faculty.json';

// where the held laptop sits inside the woman cut-out (fractions of the trimmed image)
const HELD = { cx: 0.717, cy: 0.286, w: 0.64 };
// zoom slightly past the screen edge so the bezel's inner line never shows at full size
const OVERSCAN = 0.006;
const inset = (r) => ({ left: r.left + r.width * OVERSCAN, top: r.top + r.height * OVERSCAN, width: r.width * (1 - 2 * OVERSCAN), height: r.height * (1 - 2 * OVERSCAN) });

initLenis();
initHeader();
initFooter();
const cards = initFolderCards();
initProfileOverlay(faculty);
initHod($('[data-hod]'), faculty.find((m) => m.isHod) || faculty[0]);

$$('[data-scroll-to]').forEach((a) =>
  a.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo(a.dataset.scrollTo === '#faculty-members' ? $('.people__head') : a.dataset.scrollTo, { offset: -110 });
  }),
);

if (prefersReducedMotion()) staticMode();
else motionMode();

/* -------------------------------------------------------------------------- */
function staticMode() {
  // no pinning, no springs — simple fades
  const targets = $$('.folder-grid__item, .people__head, .hod__intro, .hod__meta, .hod__stats');
  targets.forEach((t) => t.classList.add('fade'));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('is-in'), io.unobserve(e.target))), { rootMargin: '0px 0px -10% 0px' });
  targets.forEach((t) => io.observe(t));
}

/* -------------------------------------------------------------------------- */
function motionMode() {
  const dive = $('[data-dive]');
  const people = $('[data-people]');
  const word = $('[data-hero-word]');
  const letters = $$('.hero__letter');
  const woman = $('[data-hero-woman]');
  const desk = $('[data-hero-desk]');
  const cardWrap = $('[data-hero-card]');
  const hint = $('[data-hero-hint]');
  const laptop = $('[data-laptop]');
  const zoom = $('[data-laptop-zoom]');
  const device = $('[data-laptop-device]');
  const glass = $('[data-laptop-glass]');
  const flash = $('[data-laptop-flash]');
  const glare = $('[data-laptop-glare]');
  const bezel = $('.laptop__img');
  const shadow = $('.laptop__shadow');
  const studio = $('.dive__bg-studio');
  const tag = $('[data-tag]');
  const header = $('[data-header]');
  const heroCard = new HangingCard(cardWrap);

  /* ---------- intro (≈3.5 s) ---------- */
  const intro = gsap.timeline({ delay: 0.2, defaults: { ease: 'power3.out' } });
  intro
    .fromTo(woman.querySelector('picture'), { opacity: 0.01, y: 50 }, { opacity: 1, y: 0, duration: 1.3 }, 0)
    .fromTo(letters, { y: 0, yPercent: 112, skewY: 8 }, { y: 0, yPercent: 0, skewY: 0, duration: 1.15, stagger: 0.065, ease: 'expo.out' }, 0.3)
    .fromTo(desk.querySelector('picture'), { x: 0, xPercent: -110 }, { x: 0, xPercent: 0, duration: 1.4, ease: 'expo.out' }, 0.75)
    .add(() => {
      cardWrap.querySelector('[data-hang-swing]').style.transform = '';
      heroCard.drop({ from: 1.25, kick: 12 });
    }, 1.2)
    .to(hint, { opacity: 1, duration: 0.8 }, 2.6);

  /* ---------- mouse parallax (3 depths, ±12 px) via the independent `translate` property ---------- */
  if (!isTouch()) {
    const layers = $$('[data-depth]').map((el) => ({ el, d: +el.dataset.depth, x: 0, y: 0 }));
    const bgLight = $('.studio-light');
    let mx = 0, my = 0, on = true;
    addEventListener('pointermove', (e) => ((mx = e.clientX / innerWidth - 0.5), (my = e.clientY / innerHeight - 0.5)), { passive: true });
    ScrollTrigger.create({ trigger: dive, start: 'top top', end: 'top+=60% top', onToggle: (s) => (on = s.isActive || s.progress === 0) });
    gsap.ticker.add(() => {
      if (!on) return;
      for (const l of layers) {
        l.x = lerp(l.x, -mx * 24 * l.d, 0.06);
        l.y = lerp(l.y, -my * 14 * l.d, 0.06);
        l.el.style.translate = `${l.x.toFixed(2)}px ${l.y.toFixed(2)}px`;
      }
      bgLight.style.translate = `${(mx * 30).toFixed(1)}px ${(my * 20).toFixed(1)}px`;
    });
  }

  /* ---------- geometry (recomputed on refresh) ---------- */
  let G = null;
  function measure() {
    const vw = innerWidth, vh = innerHeight;
    gsap.set([device, zoom], { clearProps: 'transform' });
    const D = zoom.getBoundingClientRect();
    const g = inset(glass.getBoundingClientRect());
    // measure the woman without scroll/parallax transforms
    const saved = [woman.style.transform, woman.style.translate];
    woman.style.transform = 'none';
    woman.style.translate = 'none';
    const W = woman.getBoundingClientRect();
    [woman.style.transform, woman.style.translate] = saved;
    const sl = (g.left - D.left) / D.width, st = (g.top - D.top) / D.height;
    const k = vw / g.width;
    G = {
      vw, vh,
      D,
      peopleH: people.offsetHeight,
      // start pose: over the laptop in her hand
      x0: W.left + W.width * HELD.cx - (D.left + D.width / 2),
      y0: W.top + W.height * HELD.cy - (D.top + D.height / 2),
      s0: (W.width * HELD.w * 1.06) / D.width,
      // zoom: screen top-left → viewport top-left, screen width → viewport width
      k,
      zx: -D.left - k * D.width * sl,
      zy: -D.top - k * D.height * st,
    };
    return G;
  }

  /* ---------- the people section lives inside the glass ---------- */
  const portal = { expand: 0 };
  function syncPortal(progress) {
    if (!G) return;
    if (dive.classList.contains('is-done')) {
      people.style.transform = people.style.clipPath = people.style.opacity = '';
      return;
    }
    // only once the laptop has turned square to the camera: before that the flat section
    // would show around the tilted device
    if (progress < 0.99) {
      people.style.opacity = '0';
      return;
    }
    people.style.opacity = '1';
    const r = inset(glass.getBoundingClientRect());
    const s = r.width / G.vw;
    const visH = lerp(r.height / s, G.vh, portal.expand);
    people.style.transform = `translate3d(${r.left.toFixed(2)}px, ${r.top.toFixed(2)}px, 0) scale(${s.toFixed(5)})`;
    people.style.clipPath = `inset(0px 0px ${Math.max(0, G.peopleH - visH).toFixed(1)}px 0px round ${(8 / s).toFixed(1)}px)`;
  }

  /* ---------- folders visible in the first screen are dealt inside the pin ---------- */
  const firstCards = cards.filter((c) => c.getBoundingClientRect().top - people.getBoundingClientRect().top < innerHeight - 40);
  const laterCards = cards.filter((c) => !firstCards.includes(c));
  firstCards.forEach((c, i) => dealFrom(c, i));

  /* ---------- pinned scrubbed timeline: 0→1 phase 1, 1→2 phase 2 ---------- */
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  measure();
  tl
    // phase 1 — hero → laptop
    .to(hint, { autoAlpha: 0, duration: 0.08 }, 0)
    .to(word, { yPercent: -45, autoAlpha: 0, duration: 0.36, ease: 'power1.in' }, 0)
    .to(desk, { xPercent: -125, duration: 0.36, ease: 'power2.in' }, 0)
    .to(cardWrap, { yPercent: -125, duration: 0.3, ease: 'power2.in' }, 0)
    .to('.vignette', { opacity: 1, duration: 0.3 }, 0)
    .set(laptop, { visibility: 'visible' }, 0.16)
    .fromTo(
      device,
      { x: () => G.x0, y: () => G.y0, scale: () => G.s0, rotationY: -42, rotationX: 22, rotation: -13 },
      { x: 0, y: 0, scale: 1, rotationY: 0, rotationX: 0, rotation: 0, duration: 0.84, ease: 'power2.inOut' },
      0.16,
    )
    .fromTo(device, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14 }, 0.17)
    .to(woman, { x: () => -innerWidth * 0.62, autoAlpha: 0, filter: 'blur(14px)', duration: 0.46, ease: 'power2.in' }, 0.18)
    .to(studio, { opacity: 1, duration: 0.45 }, 0.45)
    .fromTo(shadow, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, 0.75)
    // phase 2 — into the screen
    .fromTo(glare, { xPercent: -40 }, { xPercent: 55, duration: 0.35, ease: 'power1.inOut' }, 1.0)
    .to(flash, { opacity: 1, duration: 0.12, ease: 'power2.in' }, 1.08)
    .to(glass, { autoAlpha: 0, duration: 0.22, ease: 'power1.out' }, 1.22)
    .to(shadow, { autoAlpha: 0, duration: 0.2 }, 1.12)
    .to(zoom, { x: () => G.zx, y: () => G.zy, scale: () => G.k, duration: 0.62, ease: 'power2.inOut' }, 1.12)
    .to([bezel, '.laptop__reflection'], { autoAlpha: 0, duration: 0.14 }, 1.66)
    .to(portal, { expand: 1, duration: 0.2, ease: 'power2.inOut' }, 1.76)
    .add(dealTo(firstCards, { stagger: 0.06, duration: 0.3 }), 1.3)
    .to({}, { duration: 0.06 }); // small rest before the pin releases

  let tagSwung = false;
  ScrollTrigger.create({
    trigger: dive,
    start: 'top top',
    end: () => `+=${innerHeight * (isMobile() ? 2.4 : 3.2)}`,
    pin: true,
    scrub: true,
    animation: tl,
    invalidateOnRefresh: true,
    onRefreshInit: () => measure(),
    onUpdate: (self) => {
      const p = tl.time() / 2;
      syncPortal(tl.time());
      const dark = tl.time() < 0.55;
      if (dark !== dive.hasAttribute('data-header-blend')) {
        dive.toggleAttribute('data-header-blend', dark);
        header.refreshTheme?.();
      }
      if (!tagSwung && tl.time() > 1.3) {
        tagSwung = true;
        gsap.fromTo(tag, { rotation: 16 }, { rotation: 0, duration: 2.2, ease: 'elastic.out(1, 0.25)' });
      }
      if (p < 0.02) heroCard.wake();
    },
    onLeave: () => {
      dive.classList.add('is-done');
      syncPortal(tl.time());
    },
    onEnterBack: () => dive.classList.remove('is-done'),
  });
  tl.eventCallback('onUpdate', () => syncPortal(tl.time()));

  if (location.search.includes('debug')) window.__fx = { gsap, ScrollTrigger, intro, tl, G: () => G };
  dealOnScroll(laterCards);
  measure();
  syncPortal(tl.time());

  // refresh after fonts and hero images settle (layout of FACULTY + cut-outs)
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
}
