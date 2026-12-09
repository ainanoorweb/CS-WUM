/**
 * HOD spotlight: data-driven giant words, orbit dot on an SVG motion path,
 * drifting dust (canvas, ≤ 60 particles, paused off-screen), count-up, parallax.
 */
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { esc } from '../render/markup.js';
import { whileVisible } from '../core/utils.js';
import { prefersReducedMotion, isMobile } from '../core/motion.js';

/**
 * "Director, Institute of CS & IT" → back "HOD", front "Director".
 * (older "Director/HOD/Assistant Professor" style → back "HOD", front "Assistant" + "Professor")
 */
export function hodWords(post) {
  if (!post.includes('/')) return { back: 'HOD', small: '', big: post.split(',')[0].trim() };
  const segs = post.split('/').map((s) => s.trim()).filter(Boolean);
  const back = segs.find((s) => /^hod$/i.test(s)) ? 'HOD' : segs[0] || 'HOD';
  const rank = segs.filter((s) => !/^hod$/i.test(s)).pop() || '';
  const words = rank.split(/\s+/);
  const big = words.pop() || '';
  return { back, small: words.join(' '), big };
}

export function initHod(section, hod) {
  const reduced = prefersReducedMotion();
  const w = hodWords(hod.post);
  const chars = (t) => [...t].map((c) => `<span class="hod__ch"><span>${esc(c)}</span></span>`).join('');
  section.querySelector('[data-hod-back]').innerHTML = chars(w.back);
  section.querySelector('[data-hod-front]').innerHTML = `${w.small ? `<span class="hod__word-small">${chars(w.small)}</span>` : ''}<span class="hod__word-big">${chars(w.big)}</span>`;
  section.style.setProperty('--chars', Math.max(w.big.length, 6));
  placeBadge(section);
  addEventListener('resize', () => placeBadge(section), { passive: true });
  document.fonts?.ready.then(() => placeBadge(section));

  // count-up (the final number is already in the HTML, so nothing is motion-only)
  const num = section.querySelector('[data-count]');
  if (num && !reduced) {
    const to = +num.dataset.count;
    const o = { v: 0 };
    num.textContent = '0';
    ScrollTrigger.create({
      trigger: num,
      start: 'top 90%',
      once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.8, ease: 'power2.out', onUpdate: () => (num.textContent = Math.round(o.v)) }),
    });
  }

  if (reduced) return;

  // orbit dot
  const dot = section.querySelector('[data-orbit-dot]');
  const orbit = gsap.to(dot, {
    motionPath: { path: '#orbit-path', align: '#orbit-path', alignOrigin: [0.5, 0.5], start: 0.12, end: 1.12 },
    duration: 9,
    ease: 'none',
    repeat: -1,
    paused: true,
  });
  const path = section.querySelector('#orbit-path');
  const len = path.getTotalLength();
  gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', scrollTrigger: { trigger: section, start: 'top 60%' } });

  // dust
  const canvas = section.querySelector('[data-dust]');
  const dust = makeDust(canvas, isMobile() ? 28 : 56);
  whileVisible(section, () => (orbit.play(), dust.start()), () => (orbit.pause(), dust.stop()));

  // liquid reveal: the blue rises with a curved edge as the section enters
  gsap.fromTo(
    section,
    { clipPath: 'ellipse(75% 78% at 50% 100%)' },
    { clipPath: 'ellipse(150% 160% at 50% 100%)', ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 15%', scrub: true } },
  );

  // the cut-out rises, words move at different depths
  const st = { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true };
  gsap.fromTo(section.querySelector('[data-hod-cutout]'), { yPercent: 18 }, { yPercent: -4, ease: 'none', scrollTrigger: st });
  gsap.fromTo(section.querySelector('[data-hod-back]'), { yPercent: 30 }, { yPercent: -10, ease: 'none', scrollTrigger: st });
  const front = section.querySelector('[data-hod-front]');
  const badge = section.querySelector('.hod__badge');
  gsap.fromTo(front, { yPercent: 55 }, {
    yPercent: -35,
    ease: 'none',
    scrollTrigger: st,
    // the badge rides with the word (own `translate`, so its entrance transform is untouched)
    onUpdate: () => {
      if (getComputedStyle(badge).position !== 'absolute') return (badge.style.translate = '');
      badge.style.translate = `0 ${(gsap.getProperty(front, 'yPercent') * front.offsetHeight) / 100}px`;
    },
  });
  // the giant words rise letter by letter, the photo settles in, the rings ripple out
  const enter = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 55%' } });
  enter
    .fromTo(section.querySelectorAll('[data-hod-back] .hod__ch > span'), { yPercent: 105 }, { yPercent: 0, duration: 0.9, stagger: 0.09, ease: 'power4.out' }, 0)
    .fromTo(section.querySelector('[data-hod-cutout] picture'), { scale: 1.08, autoAlpha: 0, transformOrigin: '50% 100%' }, { scale: 1, autoAlpha: 1, duration: 1.2, ease: 'power3.out' }, 0.1)
    .fromTo(section.querySelectorAll('[data-hod-front] .hod__ch > span'), { yPercent: 105 }, { yPercent: 0, duration: 0.8, stagger: 0.05, ease: 'power4.out' }, 0.35)
    .fromTo(section.querySelectorAll('.hod__rings circle'), { scale: 0.7, autoAlpha: 0, transformOrigin: '50% 50%' }, { scale: 1, autoAlpha: 1, duration: 1.4, stagger: 0.12, ease: 'power2.out' }, 0);
  gsap.from(section.querySelectorAll('.hod__intro > *'), { y: 40, autoAlpha: 0, stagger: 0.08, scrollTrigger: { trigger: section, start: 'top 55%' } });
  gsap.from(section.querySelectorAll('.hod__meta > *, .hod__stats > *'), { y: 30, autoAlpha: 0, stagger: 0.08, scrollTrigger: { trigger: section, start: 'top 30%' } });

  // the blue section peels away as the footer arrives
  const footer = document.querySelector('[data-footer]');
  if (footer) {
    gsap.to(section, {
      y: -30,
      ease: 'none',
      scrollTrigger: { trigger: footer, start: 'top bottom', end: 'top 50%', scrub: true },
    });
  }
}

function makeDust(canvas, n) {
  const ctx = canvas.getContext('2d');
  let raf = 0, W = 0, H = 0, dpr = 1;
  const parts = [];
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const seed = () => {
    parts.length = 0;
    for (let i = 0; i < n; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.8, vx: (Math.random() - 0.5) * 0.12, vy: -0.05 - Math.random() * 0.22, a: Math.random() * Math.PI * 2 });
  };
  const frame = () => {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.a += 0.02;
      if (p.y < -5) (p.y = H + 5), (p.x = Math.random() * W);
      ctx.globalAlpha = 0.25 + Math.sin(p.a) * 0.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = '#e8eeff';
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  };
  resize(); seed();
  addEventListener('resize', () => (resize(), seed()));
  return { start: () => (cancelAnimationFrame(raf), (raf = requestAnimationFrame(frame))), stop: () => cancelAnimationFrame(raf) };
}

/** Desktop: sit the badge just above the front word, whatever the rank text is (layout offsets, transforms ignored). */
function placeBadge(section) {
  const badge = section.querySelector('.hod__badge');
  const front = section.querySelector('[data-hod-front]');
  const meta = section.querySelector('.hod__meta');
  if (!badge || !front || !meta) return;
  if (getComputedStyle(badge).position !== 'absolute') return badge.style.removeProperty('bottom');
  const metaBottom = meta.offsetTop + meta.offsetHeight;
  badge.style.bottom = `${metaBottom - front.offsetTop + 14}px`;
}
