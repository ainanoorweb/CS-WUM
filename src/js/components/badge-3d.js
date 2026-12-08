/**
 * The "What you will get" emblem: a blue glass badge (nested chevrons forming a W around a glowing
 * core, on a short stand), modelled after the reference badge but in the Institute's blue.
 * createBadge(canvas) → { setProgress(p 0..1), start(), stop(), dispose() }
 *   p 0 → 0.55: the badge turns slowly and the camera approaches
 *   p 0.55 → 1: the camera flies into the glowing core (the page then fades to white)
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function chevron(apexX, apexY, len, thick, angleDeg, dir = 1) {
  // a V with its apex at (apexX, apexY); arms rise at ±angle; `dir` -1 flips it
  const a = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(a), uy = Math.sin(a);
  const t = thick / Math.sin(a);
  const s = new THREE.Shape();
  s.moveTo(apexX, apexY);
  s.lineTo(apexX + ux * len, apexY + uy * len * dir);
  s.lineTo(apexX + ux * len, apexY + (uy * len + t) * dir);
  s.lineTo(apexX, apexY + t * dir);
  s.lineTo(apexX - ux * len, apexY + (uy * len + t) * dir);
  s.lineTo(apexX - ux * len, apexY + uy * len * dir);
  s.closePath();
  return s;
}

function rotateShape(shape, cx, cy, deg) {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const pts = shape.getPoints().map((p) => new THREE.Vector2(cx + (p.x - cx) * c - (p.y - cy) * s, cy + (p.x - cx) * s + (p.y - cy) * c));
  return new THREE.Shape(pts);
}

export function createBadge(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);

  // ---- geometry ----
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3f78ff'),
    metalness: 0.05,
    roughness: 0.08,
    transmission: 0.55,
    thickness: 0.9,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    attenuationColor: new THREE.Color('#0b2fb0'),
    attenuationDistance: 0.9,
    emissive: new THREE.Color('#0d2a8f'),
    emissiveIntensity: 0.35,
    specularIntensity: 1,
  });
  const edge = new THREE.MeshStandardMaterial({ color: '#9fc0ff', metalness: 0.9, roughness: 0.18, emissive: '#2050ff', emissiveIntensity: 0.25 });
  const extrude = { depth: 0.34, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 4, curveSegments: 1 };

  const badge = new THREE.Group();
  const shapes = [];
  // four nested 90° chevrons framing the glowing core (a W-like emblem):
  // two below pointing down, and a nested pair at each upper side pointing in at the core
  const C = [0, -0.05];
  shapes.push(chevron(C[0], C[1] - 0.5, 0.95, 0.3, 45));
  shapes.push(chevron(C[0], C[1] - 1.08, 1.75, 0.38, 45));
  [-1, 1].forEach((side) => {
    [[0.5, 0.78, 0.28], [0.98, 0.92, 0.3]].forEach(([d, len, th]) => {
      const ax = C[0] + side * d * 0.92, ay = C[1] + d * 0.92;
      shapes.push(rotateShape(chevron(ax, ay, len, th, 45), ax, ay, side * -45));
    });
  });
  shapes.forEach((s) => {
    const g = new THREE.ExtrudeGeometry(s, extrude);
    g.translate(0, 0, -0.17);
    const m = new THREE.Mesh(g, glass);
    badge.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.35 }));
    badge.add(e);
  });
  badge.position.y = 0.1;

  // glowing core
  const coreTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(220,235,255,0.9)');
    g.addColorStop(0.55, 'rgba(110,160,255,0.35)');
    g.addColorStop(1, 'rgba(60,100,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: coreTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  core.scale.setScalar(1.9);
  core.position.set(0, -0.05, 0.05);
  badge.add(core);
  const coreLight = new THREE.PointLight('#cfe0ff', 18, 6, 1.6);
  coreLight.position.set(0, -0.05, 0.35);
  badge.add(coreLight);

  // stand
  const standMat = new THREE.MeshStandardMaterial({ color: '#1b2c6e', metalness: 0.85, roughness: 0.28 });
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.32), standMat);
  neck.position.y = -2.0;
  neck.rotation.y = Math.PI / 4;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.95, 0.35, 4, 1), standMat);
  foot.position.y = -2.55;
  foot.rotation.y = Math.PI / 4;
  const stand = new THREE.Group();
  stand.add(neck, foot);

  const root = new THREE.Group();
  root.add(badge, stand);
  scene.add(root);

  // light rig
  scene.add(new THREE.HemisphereLight('#bcd2ff', '#050a24', 0.6));
  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#5b8cff', 3);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  // ---- state ----
  let progress = 0, raf = 0, running = false, t0 = performance.now();
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const ease = (t) => t * t * (3 - 2 * t);
  function frame() {
    const t = (performance.now() - t0) / 1000;
    const p = progress;
    const fly = ease(Math.max(0, (p - 0.55) / 0.45));
    const near = ease(Math.min(1, p / 0.55));
    // turn: idle sway + scroll turn, settles to face the camera as we fly in
    root.rotation.y = (Math.sin(t * 0.5) * 0.35 + (1 - near) * -0.6 + near * 0.25) * (1 - fly);
    root.rotation.x = Math.sin(t * 0.35) * 0.05 * (1 - fly);
    badge.position.y = 0.1 + Math.sin(t * 0.9) * 0.04 * (1 - fly);
    core.material.opacity = 0.85 + Math.sin(t * 2.2) * 0.15;
    coreLight.intensity = 16 + Math.sin(t * 2.2) * 4 + fly * 40;
    // camera path: wide → close → through the core
    const z = THREE.MathUtils.lerp(11.5, 7.2, near) - fly * 7.1;
    const y = THREE.MathUtils.lerp(-0.4, -0.1, near) + fly * 0.05;
    camera.position.set(0, y, Math.max(0.12, z));
    camera.lookAt(0, -0.05, 0);
    camera.fov = 32 + fly * 18;
    camera.updateProjectionMatrix();
    core.scale.setScalar(1.9 + fly * 3);
    renderer.render(scene, camera);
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
    renderOnce: () => frame(),
    dispose() {
      this.stop();
      ro.disconnect();
      renderer.dispose();
      pmrem.dispose();
    },
  };
}
