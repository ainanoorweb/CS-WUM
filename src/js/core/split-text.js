/** Letter-mask reveals for headings and the hover "scramble" for nav labels. */
import { gsap } from './gsap.js';

/** Wrap each letter in a mask; returns the inner letters. Keeps an accessible copy. */
export function splitLetters(el) {
  if (el.__letters) return el.__letters;
  const text = el.textContent;
  el.setAttribute('aria-label', text.trim());
  const letter = (ch) => `<span class="ch" aria-hidden="true"><span class="ch__i">${ch.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span></span>`;
  // letters are grouped per word so a line can only break between words
  el.innerHTML = text.trim().split(/\s+/).map((w) => `<span class="ch-w" aria-hidden="true">${[...w].map(letter).join('')}</span>`).join(' ');
  el.__letters = [...el.querySelectorAll('.ch__i')];
  return el.__letters;
}

/** Each letter slides up from its baseline (25ms stagger). */
export function revealLetters(el, vars = {}) {
  const letters = splitLetters(el);
  return gsap.fromTo(letters, { yPercent: 115 }, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.025, ...vars });
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=';
/** Hover scramble: letters shuffle and resolve left to right. */
export function scrambleOnHover(els) {
  els.forEach((el) => {
    const final = el.textContent;
    let raf = 0;
    el.addEventListener('pointerenter', () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 420);
        const n = Math.floor(p * final.length);
        el.textContent = final.slice(0, n) + [...final.slice(n)].map((c) => (c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
        if (p < 1) raf = requestAnimationFrame(tick); else el.textContent = final;
      };
      raf = requestAnimationFrame(tick);
    });
  });
}
