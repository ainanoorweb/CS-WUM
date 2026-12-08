/**
 * Page transitions: a blue curtain with the crest sweeps up (expo.inOut, 0.9s) between pages.
 * Leaving: the curtain rises from below and covers the screen, then the browser navigates.
 * Arriving (flag in sessionStorage): the page starts covered and the curtain exits upward.
 * Reduced motion: none (instant navigation).
 */
import { gsap } from './gsap.js';
import { prefersReducedMotion } from './motion.js';

const KEY = 'wum-curtain';
const BASE = import.meta.env.BASE_URL || '/';

function curtain() {
  let c = document.querySelector('.curtain');
  if (c) return c;
  c = document.createElement('div');
  c.className = 'curtain';
  c.setAttribute('aria-hidden', 'true');
  c.innerHTML = `<img src="${BASE}img/brand/crest@192.webp" width="96" height="96" alt="" />`;
  document.body.append(c);
  return c;
}

export function initPageTransition({ onEnter } = {}) {
  if (prefersReducedMotion()) { onEnter?.(); return; }
  const c = curtain();
  if (sessionStorage.getItem(KEY)) {
    sessionStorage.removeItem(KEY);
    gsap.set(c, { yPercent: 0, visibility: 'visible' });
    gsap.to(c, { yPercent: -100, duration: 0.9, ease: 'expo.inOut', delay: 0.05, onStart: () => onEnter?.(), onComplete: () => gsap.set(c, { visibility: 'hidden' }) });
  } else onEnter?.();

  addEventListener('pageshow', (e) => { if (e.persisted) gsap.set(c, { visibility: 'hidden' }); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || !url.pathname.startsWith(BASE)) return;
    if (/\.(pdf|zip|php)$/i.test(url.pathname)) return;
    e.preventDefault();
    sessionStorage.setItem(KEY, '1');
    gsap.fromTo(c, { yPercent: 100, visibility: 'visible' }, { yPercent: 0, duration: 0.9, ease: 'expo.inOut', onComplete: () => { location.href = url.href; } });
  });
}
