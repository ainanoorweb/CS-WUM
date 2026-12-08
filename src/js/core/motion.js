// Motion tokens — mirrored as CSS custom properties in src/styles/tokens.css
export const EASE = {
  enter: 'power3.out',
  move: 'expo.inOut',
  soft: 'sine.inOut',
  spring: 'elastic.out(1, 0.45)',
};
export const DUR = { s: 0.4, m: 0.8, l: 1.4 };

export const prefersReducedMotion = () => document.documentElement.classList.contains('reduced');
export const isTouch = () => matchMedia('(hover: none), (pointer: coarse)').matches;
export const isMobile = () => matchMedia('(max-width: 760px)').matches;
