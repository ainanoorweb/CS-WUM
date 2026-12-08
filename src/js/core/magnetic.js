/** [data-magnet] elements lean toward the cursor (max 14px) and spring back with overshoot. */
import { gsap } from './gsap.js';
import { isTouch, prefersReducedMotion } from './motion.js';

export function initMagnetic(root = document, max = 14) {
  if (isTouch() || prefersReducedMotion()) return;
  root.querySelectorAll('[data-magnet]').forEach((el) => {
    if (el.__magnet) return;
    el.__magnet = true;
    const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const py = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      x(Math.max(-1, Math.min(1, px)) * max);
      y(Math.max(-1, Math.min(1, py)) * max * 0.7);
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1.1, 0.4)', overwrite: true }));
  });
}
