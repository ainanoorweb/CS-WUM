import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap.js';
import { prefersReducedMotion } from './motion.js';

let lenis = null;

/** Smooth scroll wired into GSAP's ticker so ScrollTrigger and Lenis share one clock. */
export function initLenis() {
  if (prefersReducedMotion()) return null;
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, touchMultiplier: 1.4, syncTouch: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export const getLenis = () => lenis;

export function scrollTo(target, opts = {}) {
  if (lenis) lenis.scrollTo(target, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
  else {
    const y = typeof target === 'number' ? target : (typeof target === 'string' ? document.querySelector(target) : target)?.getBoundingClientRect().top + scrollY + (opts.offset || 0);
    window.scrollTo({ top: y, behavior: prefersReducedMotion() || opts.immediate ? 'auto' : 'smooth' });
  }
}
export const stopScroll = () => lenis?.stop();
export const startScroll = () => lenis?.start();
