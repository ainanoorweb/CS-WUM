/**
 * MASTER HEADER behaviour (every page):
 *  - .is-over-hero while a [data-header-blend] surface (a blue hero) sits under the bar
 *  - hides on scroll-down, returns on scroll-up
 *  - a soft pill follows the pointer across the links and rests on the current page
 *  - compact (logo + menu button) whenever the links would not fit; full-screen menu with numbered links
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

  // the Contact button marks its own page
  const cta = header.querySelector('[data-cta-id]');
  if (cta && cta.dataset.ctaId === document.documentElement.dataset.page) cta.setAttribute('aria-current', 'page');

  // — compact fallback: switch to the menu button whenever the bar would overflow —
  const bar = header.querySelector('.site-header__bar');
  const fit = () => {
    header.classList.remove('is-compact');
    if (bar.scrollWidth > bar.clientWidth + 1 || (nav && nav.scrollWidth > nav.clientWidth + 1)) header.classList.add('is-compact');
    placeHover(current);
  };

  // — the hover pill —
  const pill = header.querySelector('[data-nav-hover]');
  const nav = header.querySelector('[data-nav]');
  const current = header.querySelector('.site-header__link[aria-current="page"]');
  function placeHover(link) {
    if (!pill || !nav) return;
    if (!link || !link.offsetWidth) return (pill.style.opacity = '0');
    const n = nav.getBoundingClientRect(), r = link.getBoundingClientRect();
    pill.style.width = `${r.width}px`;
    pill.style.transform = `translateX(${r.left - n.left}px)`;
    pill.style.opacity = '1';
  }
  header.querySelectorAll('.site-header__link').forEach((a) => {
    a.addEventListener('pointerenter', () => placeHover(a));
    a.addEventListener('focus', () => placeHover(a));
  });
  nav?.addEventListener('pointerleave', () => placeHover(current));
  nav?.addEventListener('focusout', (e) => !nav.contains(e.relatedTarget) && placeHover(current));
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
