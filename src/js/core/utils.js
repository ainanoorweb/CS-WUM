export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Run `fn` while `el` is on screen; `off` when it leaves. Returns a disconnect function. */
export function whileVisible(el, on, off = () => {}, rootMargin = '100px') {
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off()), { rootMargin });
  io.observe(el);
  return () => io.disconnect();
}

/** Trap Tab focus inside `root`. Returns a release function. */
export function trapFocus(root) {
  const q = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, select, textarea';
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const items = [...root.querySelectorAll(q)].filter((n) => n.offsetParent !== null || n === document.activeElement);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
    else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
  };
  root.addEventListener('keydown', onKey);
  return () => root.removeEventListener('keydown', onKey);
}

export const onFontsAndImages = (cb) => {
  const imgs = [...document.images].filter((i) => !i.complete && i.loading !== 'lazy');
  Promise.all([document.fonts?.ready, ...imgs.map((i) => new Promise((r) => i.addEventListener('load', r, { once: true }) || i.addEventListener('error', r, { once: true })))]).then(cb);
};
