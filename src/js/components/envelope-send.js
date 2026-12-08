/**
 * The send moment (~2.4s): the sheet folds in thirds, an envelope rises, the sheet slides in,
 * the flap closes, a postmark thumps down (tiny shake), the envelope flies off along a curved
 * path leaving a dotted trail, then a little palette confetti. `bounceBack()` is the failure path.
 */
import { gsap } from '../core/gsap.js';
import { prefersReducedMotion } from '../core/motion.js';

export function playSend({ stage, sheet, envelope }) {
  if (prefersReducedMotion()) { gsap.set(sheet, { autoAlpha: 0 }); return Promise.resolve(); }
  const flap = envelope.querySelector('[data-flap]');
  const stamp = envelope.querySelector('[data-stamp]');
  const trail = stage.querySelector('[data-trail] path');
  const len = trail.getTotalLength();
  gsap.set(envelope, { autoAlpha: 1, y: 260, x: 0, rotation: 0, scale: 1 });
  gsap.set(flap, { rotationX: 180 });
  gsap.set(stamp, { autoAlpha: 0, scale: 2.4, rotation: -18 });
  gsap.set(trail, { strokeDasharray: `2 10`, strokeDashoffset: len, autoAlpha: 1 });
  return new Promise((done) => {
    gsap.timeline({ onComplete: done })
      .to(sheet, { scaleY: 0.34, rotationX: 24, transformOrigin: '50% 30%', duration: 0.55, ease: 'power2.inOut' }, 0)
      .to(sheet, { scaleX: 0.62, duration: 0.35, ease: 'power2.inOut' }, 0.35)
      .to(envelope, { y: 0, duration: 0.55, ease: 'power3.out' }, 0.35)
      .to(sheet, { y: () => envelope.offsetTop - sheet.offsetTop + 10, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 0.75)
      .to(flap, { rotationX: 0, duration: 0.35, ease: 'power2.in' }, 1.15)
      .to(stamp, { autoAlpha: 1, scale: 1, rotation: -8, duration: 0.22, ease: 'power4.in' }, 1.45)
      .to(stage, { x: 4, duration: 0.05, yoyo: true, repeat: 3, ease: 'none' }, 1.67)
      .set(stage, { x: 0 }, 1.9)
      .to(trail, { strokeDashoffset: 0, duration: 0.9, ease: 'power1.in' }, 1.85)
      .to(envelope, { motionPath: { path: trail, align: trail, alignOrigin: [0.5, 0.5], autoRotate: false }, scale: 0.35, rotation: 18, duration: 0.9, ease: 'power2.in' }, 1.85)
      .to(envelope, { autoAlpha: 0, duration: 0.2 }, 2.6)
      .to(trail, { autoAlpha: 0, duration: 0.5 }, 2.5);
  });
}

export function bounceBack({ sheet, envelope }) {
  gsap.killTweensOf([sheet, envelope]);
  if (prefersReducedMotion()) { gsap.set(sheet, { clearProps: 'all' }); gsap.set(envelope, { autoAlpha: 0 }); return; }
  gsap.timeline()
    .to(envelope, { y: 30, duration: 0.25, ease: 'power2.out' })
    .to(envelope, { y: 260, autoAlpha: 0, duration: 0.5, ease: 'power2.in' })
    .to(sheet, { autoAlpha: 1, y: 0, scaleX: 1, scaleY: 1, rotationX: 0, duration: 0.7, ease: 'back.out(1.4)' }, 0.2);
}

export function confetti(host) {
  if (prefersReducedMotion()) return;
  const colors = ['#ffd80b', '#356bff', '#ffe75a', '#1a3fbf'];
  const r = host.getBoundingClientRect();
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('span');
    p.className = 'confetti';
    p.style.background = colors[i % colors.length];
    host.append(p);
    gsap.fromTo(p, { x: r.width / 2, y: r.height * 0.35, rotation: 0, scale: gsap.utils.random(0.6, 1.2) },
      { x: `+=${gsap.utils.random(-260, 260)}`, y: `+=${gsap.utils.random(-220, 160)}`, rotation: gsap.utils.random(-360, 360), autoAlpha: 0, duration: 1.2, ease: 'power3.out', onComplete: () => p.remove() });
  }
}
