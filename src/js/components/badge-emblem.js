/**
 * The "What you will get" emblem: the supplied electric-blue badge render (PNG), animated like the
 * reference: it floats and turns slightly on its stand, its core breathes, then the camera flies into
 * the glowing core (the page then fades to white and the journey starts).
 * createBadge(stage) → { setProgress(p 0..1), start(), stop(), dispose() }
 *   p 0 → 0.55: the emblem rises into view and turns slowly toward the viewer
 *   p 0.55 → 1: zoom into the core (transform-origin sits on the core), the glow floods the frame
 */
export function createBadge(stage) {
  const emblem = stage.querySelector('[data-emblem]');
  const glow = stage.querySelector('[data-emblem-glow]');
  const halo = stage.querySelector('[data-emblem-halo]');
  let progress = 0, raf = 0, running = false, dx = 0, dy = 0;
  // offset that brings the core to the middle of the frame while flying in
  const measure = () => {
    const sr = stage.getBoundingClientRect();
    const x = emblem.offsetLeft + emblem.offsetWidth * 0.585, y = emblem.offsetTop + emblem.offsetHeight * 0.42;
    dx = sr.width / 2 - x;
    dy = sr.height / 2 - y;
  };
  const ro = new ResizeObserver(measure);
  ro.observe(stage);
  measure();
  const t0 = performance.now();
  const ease = (t) => t * t * (3 - 2 * t);

  function frame() {
    const t = (performance.now() - t0) / 1000;
    const p = progress;
    const near = ease(Math.min(1, p / 0.55));
    const fly = Math.max(0, (p - 0.55) / 0.45);
    const flyE = fly * fly * fly; // slow start, then rush into the core
    const calm = 1 - Math.min(1, fly * 3);
    const bob = Math.sin(t * 1.1) * 8 * calm;
    const turn = (Math.sin(t * 0.55) * 7 + (1 - near) * -16) * calm;
    const scale = (0.82 + near * 0.18) * (1 + flyE * 14);
    const c = ease(Math.min(1, fly * 1.6));
    // only transform + opacity change per frame (no per-frame filters): the zoom stays on the compositor,
    // so it neither stutters nor flickers; once the white flash covers the frame the emblem is hidden
    const gone = fly >= 1;
    emblem.style.visibility = gone ? 'hidden' : '';
    emblem.style.transform = `translate3d(${dx * c}px, ${bob + (1 - near) * 40 + dy * c}px, 0) perspective(1400px) rotateY(${turn}deg) scale(${scale})`;
    const pulse = 0.5 + Math.sin(t * 2.4) * 0.5;
    glow.style.opacity = String(Math.min(1, 0.55 + pulse * 0.35 + fly * 0.6));
    glow.style.transform = `translate(-50%, -50%) scale(${1 + pulse * 0.12 + flyE * 6})`;
    halo.style.opacity = String((0.5 + pulse * 0.25) * calm);
    if (running) raf = requestAnimationFrame(frame);
  }

  return {
    setProgress(p) {
      progress = Math.min(1, Math.max(0, p));
      if (!running) frame();
    },
    start() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    dispose() {
      this.stop();
      ro.disconnect();
    },
  };
}
