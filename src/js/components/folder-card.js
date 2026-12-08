/**
 * Folder cards: cursor tilt (≤ 6°), touch "first tap = open, second = expand",
 * and the "dealt onto a desk" entrance.
 */
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { $$ } from '../core/utils.js';
import { isTouch, prefersReducedMotion } from '../core/motion.js';

const MAX_TILT = 6;

export function initFolderCards(root = document) {
  const cards = $$('.folder', root);
  const touch = isTouch();

  cards.forEach((card) => {
    const tilt = card.querySelector('.folder__tilt');

    if (!touch && !prefersReducedMotion()) {
      const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * MAX_TILT * 2);
        rx(-py * MAX_TILT * 1.4);
      });
      card.addEventListener('pointerleave', () => {
        rx(0);
        ry(0);
      });
    }

    // Touch: first tap anywhere on the card opens it (state B); the bookmark then reads "×" and closes it.
    card.addEventListener('click', (e) => {
      if (!touch) return;
      const link = e.target.closest('a, button');
      const open = card.classList.contains('is-open');
      if (link?.classList.contains('folder__bookmark')) {
        e.preventDefault();
        setOpen(card, !open);
        return;
      }
      if (!open && !(link && link.classList.contains('cv-link'))) {
        e.preventDefault();
        cards.forEach((c) => c !== card && setOpen(c, false));
        setOpen(card, true);
      }
    });
  });

  if (touch) {
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.folder')) cards.forEach((c) => setOpen(c, false));
    });
  }
  return cards;
}

export function setOpen(card, open) {
  card.classList.toggle('is-open', open);
  const bm = card.querySelector('.folder__bookmark');
  if (bm && isTouch()) {
    const name = card.querySelector('.folder__name')?.textContent || '';
    bm.setAttribute('aria-label', open ? `Close ${name} card` : `Show details for ${name}`);
  }
}

/** Starting pose for the deal: lifted, rotated, shadow-less. */
export function dealFrom(card, i = 0) {
  const tilt = card.querySelector('.folder__tilt');
  const shadow = card.querySelector('.folder__shadow');
  const rot = gsap.utils.random(-2, 2) || 1.2;
  gsap.set(card, { autoAlpha: 0, y: 70 + (i % 2) * 18, rotation: rot * 2.2, transformOrigin: '50% 100%' });
  gsap.set(tilt, { rotationX: 16 });
  gsap.set(shadow, { opacity: 0, scale: 0.85 });
}

/** Tween that deals `cards` onto the desk (can be scrubbed by a timeline). */
export function dealTo(cards, { stagger = 0.09, duration = 0.9 } = {}) {
  const tl = gsap.timeline();
  cards.forEach((card, i) => {
    const at = i * stagger;
    tl.to(card, { autoAlpha: 1, y: 0, rotation: 0, duration, ease: 'power3.out' }, at)
      .to(card.querySelector('.folder__tilt'), { rotationX: 0, duration: duration * 1.1, ease: 'back.out(1.6)' }, at)
      .to(card.querySelector('.folder__shadow'), { opacity: 1, scale: 1, duration: duration * 1.2, ease: 'power2.out' }, at + 0.1);
  });
  return tl;
}

/** Cards further down the page deal in as they scroll into view. */
export function dealOnScroll(cards) {
  cards.forEach((c, i) => dealFrom(c, i));
  ScrollTrigger.batch(cards, {
    start: 'top 88%',
    once: true,
    onEnter: (batch) => dealTo(batch, { stagger: 0.12 }),
  });
}
