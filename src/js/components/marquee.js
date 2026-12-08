/** Motto band: two rows in opposite directions; speed follows scroll velocity; pauses on hover. */
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { esc } from '../core/knowledge.js';
import { prefersReducedMotion } from '../core/motion.js';

export function initMarquee(kb) {
  const words = (kb.university.motto || '').split(/\s*[–-]\s*/).filter(Boolean);
  const en = (kb.university.mottoEnglish || '').split(/\s*[–-]\s*/).filter(Boolean);
  const rows = [...document.querySelectorAll('[data-marquee]')];
  rows.forEach((row, r) => {
    const unit = words.map((w, i) => `<span class="mq__w ${(i + r) % 2 ? 'mq__w--outline' : ''}">${esc(w.toUpperCase())}</span><span class="mq__en">${esc(en[i] || '')}</span><span class="mq__dot" aria-hidden="true">✦</span>`).join('');
    row.innerHTML = `<div class="mq__track"><div class="mq__unit">${unit}</div><div class="mq__unit" aria-hidden="true">${unit}</div><div class="mq__unit" aria-hidden="true">${unit}</div></div>`;
    if (r) row.setAttribute('aria-hidden', 'true');
  });
  if (prefersReducedMotion()) return;
  const tweens = rows.map((row) => {
    const track = row.querySelector('.mq__track');
    const dir = +row.dataset.dir || 1;
    const t = gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -33.333 }, { xPercent: dir > 0 ? -33.333 : 0, duration: 26, ease: 'none', repeat: -1 });
    row.addEventListener('pointerenter', () => gsap.to(t, { timeScale: 0, duration: 0.5 }));
    row.addEventListener('pointerleave', () => gsap.to(t, { timeScale: 1, duration: 0.5 }));
    return t;
  });
  ScrollTrigger.create({
    trigger: rows[0].parentElement, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => tweens.forEach((t) => (s.isActive ? t.resume() : t.pause())),
    onUpdate: (s) => {
      const v = Math.min(4, 1 + Math.abs(s.getVelocity()) / 600);
      tweens.forEach((t) => { if (t.timeScale() > 0.05) gsap.to(t, { timeScale: v, duration: 0.2, overwrite: true, onComplete: () => gsap.to(t, { timeScale: 1, duration: 0.8 }) }); });
    },
  });
}
