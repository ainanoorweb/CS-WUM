/** Contact hero "Visitor Pass": hangs on the shared lanyard physics; click flips it to quick-copy rows. */
import { gsap } from '../core/gsap.js';
import { HangingCard } from './id-card-physics.js';
import { esc, telHref } from '../core/knowledge.js';
import { prefersReducedMotion } from '../core/motion.js';

export function initVisitorPass(kb, { showPhones = true } = {}) {
  const root = document.querySelector('[data-pass]');
  if (!root) return null;
  const ch = Object.fromEntries((kb.contact.channels || []).map((c) => [c.id, c]));
  const rows = [
    showPhones && ch.general?.phone?.[0] && ['Front desk', ch.general.phone[0], telHref(ch.general.phone[0])],
    showPhones && ch.admissions?.phone?.[0] && ['Admissions', ch.admissions.phone[0], telHref(ch.admissions.phone[0])],
    ch.general?.email && ['Info email', ch.general.email, 'mailto:' + ch.general.email],
  ].filter(Boolean);
  root.querySelector('[data-pass-rows]').innerHTML = rows.map(([k, v, href]) => `
    <li class="vpass__row"><span class="vpass__k">${esc(k)}</span>
      <button type="button" class="vpass__v" data-copy="${esc(v)}" aria-label="Copy ${esc(k)}: ${esc(v)}">${esc(v)}</button>
      <a class="vpass__go" href="${esc(href)}" aria-label="${href.startsWith('tel') ? 'Call' : 'Email'} ${esc(k)}">${href.startsWith('tel') ? '☎' : '✉'}</a></li>`).join('');

  const card = root.querySelector('[data-pass-card]');
  const back = root.querySelector('.vpass__back');
  let flipped = false;
  back.inert = true;
  const flip = () => {
    flipped = !flipped;
    root.querySelectorAll('[data-pass-flip]')[0].setAttribute('aria-expanded', String(flipped));
    back.inert = !flipped;
    root.querySelector('.vpass__front').inert = flipped;
    if (prefersReducedMotion()) gsap.set(card, { rotationY: flipped ? 180 : 0 });
    else gsap.to(card, { rotationY: flipped ? 180 : 0, duration: 0.9, ease: 'back.out(1.4)' });
    (flipped ? back.querySelector('button') : root.querySelector('.vpass__flip'))?.focus({ preventScroll: true });
    hang.nudge(60);
  };
  root.querySelectorAll('[data-pass-flip]').forEach((b) => b.addEventListener('click', flip));
  const hang = new HangingCard(root, { lean: 4 });
  return hang;
}
