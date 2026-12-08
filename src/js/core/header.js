/**
 * MASTER HEADER behaviour (every page):
 *  - .is-over-hero while a [data-header-blend] surface (a blue hero) sits under the band: the band turns
 *    see-through so that hero's own blue joins the header seamlessly
 *  - hides on scroll-down, returns on scroll-up
 *  - mobile: full-screen blue menu with staggered Thunder-size links
 */
import { gsap } from './gsap.js';
import { getLenis, stopScroll, startScroll } from './lenis.js';
import { trapFocus } from './utils.js';
import { prefersReducedMotion } from './motion.js';

export function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  const menu = document.querySelector('[data-menu]');
  const toggle = header.querySelector('[data-menu-toggle]');
  let lastY = scrollY, release = null;

  const darkUnderBar = () => {
    const y = header.getBoundingClientRect().top + 30;
    return [...document.querySelectorAll('[data-header-blend]')].some((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= y && r.bottom >= y && getComputedStyle(el).visibility !== 'hidden';
    });
  };

  const update = () => {
    const y = scrollY;
    header.classList.toggle('is-over-hero', darkUnderBar());
    if (!header.classList.contains('is-menu-open') && !document.documentElement.classList.contains('profile-open')) {
      const down = y > lastY + 2, up = y < lastY - 2;
      if (down && y > 160) header.classList.add('is-hidden');
      else if (up || y < 160) header.classList.remove('is-hidden');
    }
    lastY = y;
  };
  const lenis = getLenis();
  if (lenis) lenis.on('scroll', update);
  else addEventListener('scroll', update, { passive: true });
  update();
  // expose so pages can re-evaluate after changing [data-header-blend] mid-scroll
  header.refreshTheme = () => header.classList.toggle('is-over-hero', darkUnderBar());

  // — compact fallback: switch to the burger whenever the links would not fit —
  const sides = header.querySelectorAll('.site-header__side');
  const need = (side) => {
    const kids = [...side.children].filter((k) => getComputedStyle(k).display !== 'none');
    const cs = getComputedStyle(side);
    const sum = kids.reduce((a, k) => a + k.getBoundingClientRect().width + parseFloat(getComputedStyle(k).marginLeft || 0), 0);
    return sum + parseFloat(cs.columnGap || 0) * Math.max(0, kids.length - 1) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  };
  const fit = () => {
    header.classList.remove('is-compact');
    if ([...sides].some((s) => need(s) > s.clientWidth + 0.5)) header.classList.add('is-compact');
  };
  fit();
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);

  // — mobile menu —
  const links = () => menu.querySelectorAll('.mobile-menu__link, .mobile-menu__foot');
  function openMenu() {
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    header.classList.add('is-menu-open');
    stopScroll();
    if (!prefersReducedMotion()) {
      gsap.fromTo(menu, { clipPath: 'circle(0% at 92% 4%)' }, { clipPath: 'circle(150% at 92% 4%)', duration: 0.8, ease: 'expo.inOut' });
      gsap.fromTo(links(), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: 0.05, duration: 0.7, delay: 0.25, ease: 'power3.out' });
    }
    release = trapFocus(document.body);
    menu.querySelector('a')?.focus({ preventScroll: true });
  }
  function closeMenu() {
    toggle.setAttribute('aria-expanded', 'false');
    header.classList.remove('is-menu-open');
    release?.();
    startScroll();
    const done = () => (menu.hidden = true);
    if (prefersReducedMotion()) done();
    else gsap.to(menu, { clipPath: 'circle(0% at 92% 4%)', duration: 0.6, ease: 'expo.inOut', onComplete: done });
    toggle.focus({ preventScroll: true });
  }
  toggle?.addEventListener('click', () => (toggle.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu()));
  menu?.addEventListener('click', (e) => e.target.closest('a') && closeMenu());
  addEventListener('keydown', (e) => e.key === 'Escape' && !menu.hidden && closeMenu());
}
