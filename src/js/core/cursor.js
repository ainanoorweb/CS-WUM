/**
 * Custom cursor (fine pointers only): 12px dot + 40px ring that lags on a spring.
 * The ring grows and shows a label by context: COPY, CALL, OPEN, DRAG, SEND (or any [data-cursor]).
 * Yellow over blue sections ([data-cursor-theme="dark"]), black on light. Hidden over text fields.
 */
import { gsap } from './gsap.js';
import { isTouch, prefersReducedMotion } from './motion.js';

const FIELDS = 'input:not([type=checkbox]):not([type=radio]):not([type=submit]), textarea, select, [contenteditable]';
function labelFor(el) {
  const c = el.closest('[data-cursor]');
  if (c) return c.dataset.cursor;
  if (el.closest('[data-copy]')) return 'COPY';
  if (el.closest('a[href^="tel:"]')) return 'CALL';
  if (el.closest('button[type=submit]')) return 'SEND';
  if (el.closest('.folder')) return 'OPEN';
  if (el.closest('a, button, [role=tab], label')) return '';
  return null;
}

export function initCursor() {
  if (isTouch() || prefersReducedMotion() || !matchMedia('(pointer: fine)').matches) return;
  const root = document.createElement('div');
  root.className = 'cursor';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<span class="cursor__ring"><span class="cursor__label"></span></span><span class="cursor__dot"></span>';
  document.body.append(root);
  document.documentElement.classList.add('has-cursor');
  const ring = root.querySelector('.cursor__ring');
  const dot = root.querySelector('.cursor__dot');
  const label = root.querySelector('.cursor__label');
  const dx = gsap.quickSetter(dot, 'x', 'px');
  const dy = gsap.quickSetter(dot, 'y', 'px');
  const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.75)' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.75)' });
  let flashT = 0;

  addEventListener('pointermove', (e) => {
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    root.classList.add('is-on');
  }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('is-on'));
  document.addEventListener('pointerover', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    root.classList.toggle('is-field', !!t.closest(FIELDS));
    root.classList.toggle('is-dark', !!t.closest('[data-cursor-theme="dark"]'));
    if (performance.now() < flashT) return;
    const l = labelFor(t);
    root.classList.toggle('is-hover', l !== null);
    root.classList.toggle('has-label', !!l);
    label.textContent = l || '';
  });
  addEventListener('cursor:flash', (e) => {
    flashT = performance.now() + 900;
    label.textContent = e.detail || 'COPIED ✓';
    root.classList.add('is-hover', 'has-label');
    setTimeout(() => { root.classList.remove('has-label'); label.textContent = ''; }, 900);
  });
}
