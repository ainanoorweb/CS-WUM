/**
 * Hanging lanyard card: a dropped mass on a vertical spring coupled to a damped pendulum.
 *   drop()  → fast fall, overshoot, 2–3 decaying swings, then rest (still).
 *   At rest it leans ±3° toward the cursor (or with device tilt on phones).
 * Writes only `transform` on [data-hang-swing]; the simulation sleeps when settled or off-screen.
 */
import { clamp } from '../core/utils.js';
import { prefersReducedMotion, isTouch } from '../core/motion.js';

const K_Y = 165, C_Y = 15; // vertical spring (ζ≈0.58 → one clean overshoot)
const K_T = 46, C_T = 1.45; // pendulum (≈1.08 Hz, ζ≈0.1 → 2–3 visible swings)
const STEP = 1 / 120;

export class HangingCard {
  constructor(root, { lean = 3 } = {}) {
    this.root = root;
    this.el = root.querySelector('[data-hang-swing]');
    this.lean = lean;
    this.y = 0; this.vy = 0; this.t = 0; this.w = 0; this.bias = 0;
    this.running = false; this.visible = true; this.acc = 0; this.last = 0;
    this.reduced = prefersReducedMotion();
    this.loop = this.loop.bind(this);

    if (this.reduced) return;
    new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    }).observe(root);

    if (!isTouch()) {
      addEventListener('pointermove', (e) => {
        if (!this.visible) return;
        const r = this.root.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
        this.setBias(clamp(-dx * 2.2, -1, 1) * this.lean);
      }, { passive: true });
    } else if ('DeviceOrientationEvent' in window) {
      addEventListener('deviceorientation', (e) => {
        if (this.visible && e.gamma != null) this.setBias(clamp(e.gamma / 25, -1, 1) * this.lean);
      }, { passive: true });
    }
  }

  setBias(b) {
    if (Math.abs(b - this.bias) < 0.05) return;
    this.bias = b;
    this.wake();
  }

  /** Start above its rest point (fraction of own height) and let it fall. */
  drop({ from = 1.15, kick = 11 } = {}) {
    if (this.reduced) return Promise.resolve();
    const h = this.el.offsetHeight || 300;
    this.y = -h * from; this.vy = 0;
    this.t = kick * (Math.random() > 0.5 ? 1 : -1) * 0.35; this.w = 0;
    this.kickPending = kick;
    this.render();
    this.wake();
    return new Promise((r) => (this.onRest = r));
  }

  /** Snap to rest instantly (used when the scene is re-entered mid-way). */
  settle() {
    this.y = this.vy = this.w = 0;
    this.t = this.bias;
    this.render();
  }

  /** A small push (e.g. on tap) */
  nudge(v = 90) {
    if (this.reduced) return;
    this.w += v * (Math.random() > 0.5 ? 1 : -1);
    this.wake();
  }

  wake() {
    if (this.running || !this.visible || this.reduced) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.loop);
  }

  step(dt) {
    const prevVy = this.vy;
    this.vy += (-K_Y * this.y - C_Y * this.vy) * dt;
    this.y += this.vy * dt;
    // the moment the lanyard snaps taut (velocity flips) it converts into a swing
    if (this.kickPending && prevVy > 0 && this.vy <= 0) {
      this.w += this.kickPending * 9 * Math.sign(this.t || 1);
      this.kickPending = 0;
    }
    this.w += (-K_T * (this.t - this.bias) - C_T * this.w) * dt;
    this.t += this.w * dt;
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.acc += dt;
    while (this.acc >= STEP) {
      this.step(STEP);
      this.acc -= STEP;
    }
    this.render();
    const still = Math.abs(this.y) < 0.2 && Math.abs(this.vy) < 0.5 && Math.abs(this.t - this.bias) < 0.03 && Math.abs(this.w) < 0.05;
    if (still || !this.visible) {
      this.running = false;
      if (still) {
        this.y = 0;
        this.render();
        this.onRest?.();
        this.onRest = null;
      }
      return;
    }
    requestAnimationFrame(this.loop);
  }

  render() {
    this.el.style.transform = `translate3d(0, ${this.y.toFixed(2)}px, 0) rotate(${this.t.toFixed(3)}deg)`;
  }
}
