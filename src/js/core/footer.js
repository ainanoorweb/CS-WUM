/**
 * MASTER FOOTER behaviour (every page):
 *  - giant "CS & IT" masked rise + magnetic letters
 *  - the hero character peeks from behind the letters (story loops)
 *  - lanyard ID card drops from the top edge; tapping it scrolls to top
 *  - floating code glyphs (paused off-screen), auto year
 */
import { gsap, ScrollTrigger } from './gsap.js';
import { scrollTo } from './lenis.js';
import { whileVisible } from './utils.js';
import { prefersReducedMotion, isTouch } from './motion.js';
import { HangingCard } from '../components/id-card-physics.js';

const GLYPHS = ['{ }', '</>', '01', ';', '=>', '[ ]', '//', '&&', '0x', '#'];

export function initFooter() {
  const footer = document.querySelector('[data-footer]');
  if (!footer) return;
  const year = footer.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  const cardEl = footer.querySelector('[data-hang]');
  const card = cardEl ? new HangingCard(cardEl, { lean: 4 }) : null;
  cardEl?.addEventListener('click', () => {
    card?.nudge(120);
    scrollTo(0, { duration: 2.2 });
  });

  if (prefersReducedMotion()) return;

  // glyphs
  const box = footer.querySelector('[data-glyphs]');
  const n = innerWidth < 760 ? 10 : 18;
  for (let i = 0; i < n; i++) {
    const g = document.createElement('span');
    g.className = `glyph ${i % 3 === 0 ? 'glyph--yellow' : 'glyph--blue'}`;
    g.textContent = GLYPHS[i % GLYPHS.length];
    g.style.cssText = `--x:${(i / n) * 100 + Math.random() * 4}%;--size:${14 + Math.random() * 22}px;--glyph-dur:${16 + Math.random() * 14}s;--glyph-delay:${-Math.random() * 20}s;--glyph-drift:${(Math.random() - 0.5) * 80}px;--glyph-rot:${(Math.random() - 0.5) * 90}deg`;
    box.append(g);
  }
  whileVisible(footer, () => footer.classList.add('is-visible'), () => footer.classList.remove('is-visible'));

  // card drops once the footer comes into view
  if (card) {
    gsap.set(cardEl.querySelector('[data-hang-swing]'), { y: -400 });
    ScrollTrigger.create({ trigger: footer, start: 'top 75%', once: true, onEnter: () => card.drop({ from: 1.2, kick: 9 }) });
  }

  // giant letters rise from below (masked by the footer's clip)
  const letters = footer.querySelectorAll('[data-mag]');
  const peek = footer.querySelector('.site-footer__peek');
  gsap.from(letters, { yPercent: 105, rotation: 4, stagger: 0.07, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: footer.querySelector('[data-giant]'), start: 'top 92%' } });
  gsap.fromTo(peek, { yPercent: 120 }, { yPercent: 52, ease: 'none', scrollTrigger: { trigger: footer, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.from(footer.querySelectorAll('.site-footer__crests > *, .site-footer__tagline > *, .site-footer__nav li, .site-footer__social'), {
    y: 30, autoAlpha: 0, stagger: 0.04, duration: 0.9, scrollTrigger: { trigger: footer, start: 'top 80%' },
  });

  // magnetic letters
  if (!isTouch()) {
    const movers = [...letters].map((el) => ({ el, x: gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: 0.8, ease: 'power3.out' }) }));
    const giant = footer.querySelector('[data-giant]');
    giant.addEventListener('pointermove', (e) => {
      movers.forEach((m) => {
        const r = m.el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const f = Math.max(0, 1 - Math.hypot(dx, dy) / 420);
        m.x(dx * 0.08 * f);
        m.y(dy * 0.06 * f);
      });
    });
    giant.addEventListener('pointerleave', () => movers.forEach((m) => (m.x(0), m.y(0))));
  }
}
