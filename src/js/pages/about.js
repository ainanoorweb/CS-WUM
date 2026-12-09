/**
 * About Us.
 * Hero (draft: blue card, student cut-out, counters) → the card grows into the blue Introduction
 * (words fill with colour) → Our Story (horizontal chapters) → Two campuses (morning/night-style fog
 * switch) → Vision (a lens opens) → Mission (cards deal out) → Objectives (ticks) → Core values
 * (a path that draws itself through nine values).
 */
import { initLenis } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $, $$ } from '../core/utils.js';
import { prefersReducedMotion, isMobile, isTouch } from '../core/motion.js';
import { initCursor } from '../core/cursor.js';
import { initPageTransition } from '../core/page-transition.js';

initLenis();
initHeader();
initFooter();
initCursor();
initPageTransition();

const reduced = prefersReducedMotion();
const mm = gsap.matchMedia();

/* ---------- counters ---------- */
function count(el, delay = 0) {
  const to = +el.dataset.countTo;
  const from = el.dataset.countFrom ? +el.dataset.countFrom : 0;
  const o = { v: from };
  el.textContent = from;
  return gsap.to(o, { v: to, duration: 1.8, delay, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)) });
}

/* =========================================================
   HERO
   ========================================================= */
// The card: a rounded rectangle with the long diagonal cut at the bottom-left (draft + reference).
const card = $('[data-hero-card]');
const shape = { reveal: reduced ? 1 : 0, k: 1, r: 22 };
function roundedPath(pts, r) {
  // drop duplicate points (the cut collapses while the card grows)
  const P = pts.filter((p, i) => {
    const q = pts[(i + pts.length - 1) % pts.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.5;
  });
  const n = P.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const v = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const rr = Math.min(r, la / 2, lb / 2);
    const p1 = [v[0] + ((a[0] - v[0]) / la) * rr, v[1] + ((a[1] - v[1]) / la) * rr];
    const p2 = [v[0] + ((b[0] - v[0]) / lb) * rr, v[1] + ((b[1] - v[1]) / lb) * rr];
    d += `${i ? 'L' : 'M'}${p1[0].toFixed(1)},${p1[1].toFixed(1)} Q${v[0].toFixed(1)},${v[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} `;
  }
  return d + 'Z';
}
function drawCard() {
  const w = card.offsetWidth, h = card.offsetHeight;
  if (!w || !h) return;
  const top = (1 - shape.reveal) * h;
  const cx = w * 0.15, cy = h * 0.2; // the long diagonal cut at the bottom-left (draft)
  const pts = [[0, top], [w, top], [w, h], [cx, h], [0, Math.max(top, h - cy)]];
  card.style.clipPath = `path('${roundedPath(pts, shape.r)}')`;
}
new ResizeObserver(drawCard).observe(card);
drawCard();

/* Type that fits its space exactly: ABOUT US spans the card; "Institute Of" spans the left column,
   "2013" sits in proportion, and everything shrinks a little if the column would overflow. */
function fitHero() {
  const left = $('[data-hero-left]');
  const title = $('.ab-hero__title');
  const year = $('.ab-hero__since-year');
  const word = $('[data-about-word]');
  const els = [title, year, word];
  if (innerWidth <= 760) {
    els.forEach((el) => el.style.removeProperty('font-size'));
    return;
  }
  // ABOUT US: 90% of the card width
  word.style.fontSize = '100px';
  const ww = [...word.children].reduce((a, s) => a + s.getBoundingClientRect().width, 0);
  word.style.fontSize = `${(100 * card.clientWidth * 0.9) / ww}px`;
  // Institute Of: the full column width
  title.style.fontSize = '100px';
  let fs = (100 * left.clientWidth) / title.scrollWidth;
  const apply = () => {
    title.style.fontSize = `${fs}px`;
    year.style.fontSize = `${fs * 1.2}px`;
  };
  apply();
  // overflow test from layout offsets (the intro animation moves things with transforms)
  const last = left.lastElementChild;
  const overflows = () => last.offsetTop + last.offsetHeight > left.clientHeight + 1;
  for (let i = 0; i < 30 && overflows(); i++) {
    fs *= 0.96;
    apply();
  }
}
fitHero();
document.fonts?.ready.then(fitHero);
addEventListener('resize', fitHero);
function heroIntro() {
  const tl = gsap.timeline({ delay: 0.15, defaults: { ease: 'expo.out' } });
  tl.to(shape, { reveal: 1, duration: 1.3, ease: 'expo.inOut', onUpdate: drawCard })
    .fromTo('[data-about-word] span', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.05 }, '-=0.55')
    .fromTo('[data-student-move]', { yPercent: 18, opacity: 0, scale: 0.94, filter: 'blur(10px)' }, { yPercent: 0, opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.6 }, '-=1.0')
    .fromTo('.ab-hero__crest, .ab-hero__since', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, '-=1.3')
    .fromTo('[data-hero-line]', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.09 }, '-=1.1')
    .fromTo('[data-stat]', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.12 }, '-=1.1')
    .add(() => $$('.ab-hero [data-count-to]').forEach((el, i) => count(el, i * 0.12)), '<');
}

function heroIdle() {
  const move = $('[data-student-move]');
  const word = $('[data-about-word]');
  // breathing: the shoulders rise a little, the way the reference subject breathes
  gsap.to(move, { scaleY: 1.012, scaleX: 1.004, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2 });
  if (isTouch()) return;
  // look-around parallax: she turns slightly toward the pointer, the word drifts the other way
  const qx = gsap.quickTo(move, 'x', { duration: 1.1, ease: 'power3.out' });
  const qr = gsap.quickTo(move, 'rotationY', { duration: 1.1, ease: 'power3.out' });
  const wx = gsap.quickTo(word, 'x', { duration: 1.4, ease: 'power3.out' });
  gsap.set(move, { transformPerspective: 900 });
  addEventListener('pointermove', (e) => {
    if (scrollY > innerHeight) return;
    const nx = e.clientX / innerWidth - 0.5;
    qx(nx * 18);
    qr(nx * 6);
    wx(nx * -26);
  }, { passive: true });
}

/* the card grows to fill the screen and becomes the blue Introduction */
function heroToIntro() {
  mm.add('(min-width: 761px)', () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '[data-ab-hero]', start: 'top top', end: '+=70%', pin: true, scrub: 0.35, anticipatePin: 1 },
      defaults: { ease: 'none' },
    });
    tl.to(card, { left: 0, top: 0, width: '100%', height: '100%', duration: 1, onUpdate: drawCard }, 0)
      .to(shape, { k: 0, r: 0, duration: 0.9, onUpdate: drawCard }, 0)
      .to('[data-about-word]', { scale: 1.5, yPercent: -40, opacity: 0, duration: 0.8 }, 0)
      .to('[data-student]', { yPercent: 6, scale: 1.12, duration: 0.8 }, 0)
      .to('[data-student]', { opacity: 0, duration: 0.3 }, 0.5)
      .to('[data-hero-left]', { xPercent: -40, opacity: 0, duration: 0.6 }, 0)
      .to('[data-hero-stats]', { xPercent: 40, opacity: 0, duration: 0.6 }, 0)
      .to('[data-hero-scroll]', { opacity: 0, duration: 0.2 }, 0);
    return () => {
      gsap.set(card, { clearProps: 'left,top,width,height' });
      Object.assign(shape, { k: 1, r: 22 });
      drawCard();
    };
  });
}

/* =========================================================
   INTRO — words fill as you read
   ========================================================= */
function intro() {
  const words = $$('[data-fill] .ab-w');
  ScrollTrigger.create({
    trigger: '[data-fill]',
    start: 'top 78%',
    end: 'bottom 45%',
    scrub: true,
    onUpdate: (st) => {
      const lit = Math.round(st.progress * words.length);
      words.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
    },
  });
  gsap.from('[data-fact]', {
    y: 50,
    opacity: 0,
    stagger: 0.08,
    duration: 0.9,
    ease: 'expo.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.ab-facts', start: 'top 85%' },
  });
}
function factGlow() {
  $$('[data-fact]').forEach((f) =>
    f.addEventListener('pointermove', (e) => {
      const r = f.getBoundingClientRect();
      f.style.setProperty('--mx', `${e.clientX - r.left}px`);
      f.style.setProperty('--my', `${e.clientY - r.top}px`);
    }),
  );
}

/* =========================================================
   STORY — horizontal chapters (vertical on phones)
   ========================================================= */
function story() {
  const chapters = $$('[data-chapter]');
  mm.add('(min-width: 761px)', () => {
    const track = $('[data-story-track]');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: '[data-story-viewport]',
        start: 'top top+=' + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80),
        end: () => '+=' + dist(),
        pin: '[data-story]',
        pinSpacing: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    });
    gsap.fromTo('[data-rail-fill]', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '[data-story-viewport]', containerAnimation: undefined, start: () => tween.scrollTrigger.start, end: () => tween.scrollTrigger.end, scrub: true, invalidateOnRefresh: true } });
    chapters.forEach((c) =>
      ScrollTrigger.create({ trigger: c, containerAnimation: tween, start: 'left 70%', onEnter: () => c.classList.add('is-on'), onLeaveBack: () => c.classList.remove('is-on') }),
    );
  });
  mm.add('(max-width: 760px)', () => {
    gsap.fromTo('[data-rail-fill]', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.ab-story__list', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    chapters.forEach((c) => ScrollTrigger.create({ trigger: c, start: 'top 70%', onEnter: () => c.classList.add('is-on'), onLeaveBack: () => c.classList.remove('is-on') }));
  });
}

/* =========================================================
   CAMPUSES — fog rolls in, the building sinks, the other rises
   ========================================================= */
function splitChars(el, text) {
  el.innerHTML = text
    .split(' ')
    .map((w) => `<span class="wd">${[...w.replace(/[<&>]/g, '')].map((c) => `<span class="ch">${c}</span>`).join('')}</span>`)
    .join(' ');
  return $$('.ch', el);
}
function campuses() {
  const root = $('[data-campus]');
  const tabs = $$('[data-campus-tab]');
  const scenes = $$('[data-campus-scene]');
  const nameEl = $('[data-campus-name]');
  const textEl = $('[data-campus-text]');
  const mist = $('[data-campus-mist]');
  const fog = $$('.ab-campus__fog-layer');
  let active = 0, busy = false;
  root.dataset.active = '0';
  if (!reduced) splitChars(nameEl, scenes[0].dataset.name);

  function select(i, focus = false) {
    if (i === active || busy) return;
    const from = scenes[active], to = scenes[i];
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    if (focus) tabs[i].focus();
    root.dataset.active = String(i);
    $('[data-campus-panel]').setAttribute('aria-labelledby', tabs[i].id);
    active = i;
    if (reduced) {
      from.classList.remove('is-active');
      from.setAttribute('aria-hidden', 'true');
      to.classList.add('is-active');
      to.removeAttribute('aria-hidden');
      nameEl.textContent = to.dataset.name;
      textEl.textContent = to.dataset.text;
      return;
    }
    busy = true;
    const oldChars = $$('.ch', nameEl);
    const tl = gsap.timeline({ onComplete: () => (busy = false) });
    // 1 · fog rolls in, letters dissolve one by one, the building sinks into the mist
    tl.to(mist, { opacity: 1, duration: 0.8, ease: 'power2.in' }, 0)
      .to(fog, { yPercent: -28, scale: 1.25, opacity: 1, duration: 0.9, ease: 'power2.in', stagger: 0.05 }, 0)
      .to(oldChars, { opacity: 0, y: -14, filter: 'blur(8px)', duration: 0.45, stagger: { each: 0.035, from: 'random' } }, 0)
      .to(textEl, { opacity: 0, y: 8, duration: 0.3 }, 0)
      .to($('.ab-campus__building', from), { yPercent: 16, opacity: 0, duration: 0.8, ease: 'power2.in' }, 0)
      // 2 · swap under the mist
      .add(() => {
        from.classList.remove('is-active');
        from.setAttribute('aria-hidden', 'true');
        to.classList.add('is-active');
        to.removeAttribute('aria-hidden');
        gsap.set($('.ab-campus__building', from), { clearProps: 'all' });
        textEl.textContent = to.dataset.text;
        const chars = splitChars(nameEl, to.dataset.name);
        gsap.set(chars, { opacity: 0, y: 16, filter: 'blur(8px)' });
        gsap.to(chars, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.6, stagger: { each: 0.04, from: 'random' }, delay: 0.35, ease: 'power3.out' });
      })
      .fromTo($('.ab-campus__sky', to), { opacity: 0 }, { opacity: 1, duration: 0.9 }, '>')
      // 3 · the new building rises out of the fog while it clears
      .fromTo($('.ab-campus__building', to), { yPercent: 34, opacity: 0, scale: 0.96 }, { yPercent: 0, opacity: 1, scale: 1, duration: 1.5, ease: 'expo.out' }, '<0.1')
      .to(mist, { opacity: 0, duration: 1.2, ease: 'power2.out' }, '<0.15')
      .to(fog, { yPercent: 0, scale: 1, duration: 1.4, ease: 'power3.out', stagger: 0.06 }, '<')
      .to(textEl, { opacity: 1, y: 0, duration: 0.5 }, '<0.5');
  }

  tabs.forEach((t, i) => {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        select((active + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length, true);
      }
    });
  });

  if (!reduced) {
    // first arrival: the building rises out of the fog as the section scrolls in
    gsap.fromTo($('.ab-campus__building', scenes[0]), { yPercent: 30, opacity: 0 }, {
      yPercent: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: root, start: 'top 85%', end: 'top 15%', scrub: 0.8 },
    });
    gsap.from($$('.ch', nameEl), { opacity: 0, y: 30, stagger: 0.04, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 55%' } });
  }
}

/* =========================================================
   VISION — a lens opens onto the future
   ========================================================= */
function vision() {
  const lens = $('[data-vision-lens]');
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '[data-vision]', start: 'top top', end: '+=120%', pin: true, scrub: 0.7 },
    defaults: { ease: 'none' },
  });
  tl.fromTo(lens, { '--r': '11%' }, { '--r': '80%', duration: 1, ease: 'power2.in' }, 0)
    .to('[data-vision-hint]', { opacity: 0, y: 20, duration: 0.25 }, 0)
    .fromTo('[data-vision-word]', { scale: 0.45 }, { scale: 1, duration: 1 }, 0)
    .fromTo('.ab-vision__rings', { scale: 0.5, opacity: 0.3 }, { scale: 1.4, opacity: 1, duration: 1 }, 0)
    .fromTo('[data-vision-text]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.35 }, 0.65)
    .fromTo('[data-vision-horizon]', { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.8)
    .fromTo('[data-vision-horizon] li', { opacity: 0, y: 20, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.2, stagger: 0.06 }, 0.85);
}

/* =========================================================
   MISSION — the three cards are dealt from one pile
   ========================================================= */
function mission() {
  mm.add('(min-width: 761px)', () => {
    const cards = $$('[data-mcard]');
    const mid = () => {
      const r = cards[1].getBoundingClientRect();
      return r.left + r.width / 2;
    };
    gsap.fromTo(
      cards,
      {
        x: (i, el) => mid() - (el.getBoundingClientRect().left + el.offsetWidth / 2),
        rotation: (i) => [-9, 2, 10][i],
        y: (i) => 40 + i * 6,
      },
      { x: 0, y: 0, rotation: 0, ease: 'power2.out', stagger: 0.04, scrollTrigger: { trigger: '[data-mcards]', start: 'top 85%', end: 'top 35%', scrub: 0.8, invalidateOnRefresh: true } },
    );
  });
  mm.add('(max-width: 760px)', () => {
    gsap.from('[data-mcard]', { y: 60, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '[data-mcards]', start: 'top 85%' } });
  });
  gsap.from('[data-mhow] li', { opacity: 0, x: -20, stagger: 0.08, duration: 0.7, scrollTrigger: { trigger: '[data-mhow]', start: 'top 92%' } });
}

/* =========================================================
   OBJECTIVES — each one ticks itself off
   ========================================================= */
function objectives() {
  $$('[data-obj]').forEach((o) => {
    gsap.from(o, { y: 50, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: o, start: 'top 85%', onEnter: () => o.classList.add('is-in') } });
  });
  gsap.fromTo('[data-obj-meter]', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.ab-objectives__list', start: 'top 75%', end: 'bottom 70%', scrub: true } });
}

/* =========================================================
   CORE VALUES — the path draws itself through nine values
   ========================================================= */
function wavePath(pts, vertical = false) {
  // every point is a crest or a trough: flat tangent there, so the line never kinks
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    if (vertical) {
      const m = (y2 - y1) / 2;
      d += ` C${x1},${y1 + m} ${x2},${y2 - m} ${x2},${y2}`;
    } else {
      const m = (x2 - x1) / 2;
      d += ` C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`;
    }
  }
  return d;
}
function values() {
  const track = $('[data-values-track]');
  const svg = $('[data-values-svg]');
  const path = $('[data-values-path]');
  const bg = $('[data-values-path-bg]');
  const items = $$('[data-value]');
  let L = 0, samples = [], horizontal = true;

  function layout() {
    horizontal = !isMobile();
    if (horizontal) {
      const h = track.offsetHeight;
      const step = Math.max(460, innerWidth * 0.4);
      const pad = Math.max(300, innerWidth * 0.26);
      const w = pad * 2 + step * (items.length - 1);
      track.style.width = `${w}px`;
      items.forEach((el, i) => {
        el.style.setProperty('--x', `${pad + i * step}px`);
        el.style.setProperty('--y', `${(i % 2 ? 0.8 : 0.2) * h}px`);
      });
    } else {
      track.style.width = '';
      items.forEach((el) => {
        el.style.removeProperty('--x');
        el.style.removeProperty('--y');
      });
    }
    const tr = track.getBoundingClientRect();
    const pts = items.map((el) => {
      const r = $('.ab-value__icon', el).getBoundingClientRect();
      return [r.left - tr.left + r.width / 2, r.top - tr.top + r.height / 2];
    });
    if (horizontal) {
      const mid = tr.height * 0.62;
      pts.unshift([0, mid]);
      pts.push([tr.width, tr.height * 0.5]);
    } else {
      pts.unshift([pts[0][0], 0]);
    }
    svg.setAttribute('viewBox', `0 0 ${tr.width} ${tr.height}`);
    if (!horizontal) {
      svg.style.left = '0';
      svg.style.width = '100%';
      svg.style.top = '0';
      svg.style.height = '100%';
    } else svg.removeAttribute('style');
    const d = wavePath(pts, !horizontal);
    path.setAttribute('d', d);
    bg.setAttribute('d', d);
    L = path.getTotalLength();
    samples = [];
    for (let i = 0; i <= 300; i++) {
      const p = path.getPointAtLength((L * i) / 300);
      samples.push([p.x, p.y, (L * i) / 300]);
    }
    path.style.strokeDasharray = `${L} ${L}`;
    if (reduced) path.style.strokeDashoffset = '0';
  }
  const lengthAt = (v) => {
    const k = horizontal ? 0 : 1;
    let best = 0;
    for (const s of samples) if (s[k] <= v) best = Math.max(best, s[2]);
    return best;
  };
  function draw(head) {
    path.style.strokeDashoffset = String(L - lengthAt(head));
    items.forEach((el) => {
      const r = el.getBoundingClientRect(), tr = track.getBoundingClientRect();
      const pos = horizontal ? r.left - tr.left : r.top - tr.top + 32;
      el.classList.toggle('is-on', pos < head);
    });
  }

  layout();
  if (reduced) {
    items.forEach((el) => el.classList.add('is-on'));
    addEventListener('resize', layout);
    return;
  }

  mm.add('(min-width: 761px)', () => {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      // drawn from the tween itself, so the line keeps pace with the (smoothed) scrub
      onUpdate() {
        draw(-gsap.getProperty(track, 'x') + innerWidth * (0.5 + 0.5 * this.progress()));
      },
      scrollTrigger: {
        trigger: '[data-values-viewport]',
        start: 'center center',
        end: () => '+=' + (dist() + innerWidth * 0.3),
        pin: '[data-values]',
        scrub: 0.6,
        invalidateOnRefresh: true,
        onRefreshInit: layout,
      },
    });
    draw(innerWidth * 0.5);
    return () => gsap.set(track, { clearProps: 'x' });
  });
  mm.add('(max-width: 760px)', () => {
    layout();
    ScrollTrigger.create({
      trigger: track,
      start: 'top 70%',
      end: 'bottom 40%',
      onRefreshInit: layout,
      onUpdate: () => draw(innerHeight * 0.7 - track.getBoundingClientRect().top),
      onLeave: () => draw(1e6),
    });
    draw(innerHeight * 0.7 - track.getBoundingClientRect().top);
  });
}

/* =========================================================
   boot
   ========================================================= */
campuses();
factGlow();
if (!reduced) {
  heroIntro();
  heroIdle();
  heroToIntro();
  intro();
  story();
  vision();
  mission();
  objectives();
}
values();
document.fonts?.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
