/**
 * The "What you will get" emblem: an electric-blue glass emblem traced from the reference render
 * (nested isometric L-pieces around a glowing core, the lower pair forming a W) on a stem, tripod
 * and pedestal.
 * createBadge(canvas) → { setProgress(p 0..1), start(), stop(), dispose() }
 *   p 0 → 0.55: the badge turns slowly and the camera approaches
 *   p 0.55 → 1: the camera flies into the glowing core (the page then fades to white)
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// The emblem traced from the reference render (front faces, in reference pixels): two nested
// isometric L-pieces at each upper side and two large pieces meeting under the core as a "W".
const K = 280, OX = 507, OY = 513; // reference px → scene units, centred on the emblem
const PIECES = [
  [[250, 42], [365, 105], [365, 328], [218, 356], [52, 292], [250, 212]], // top-left, outer
  [[405, 132], [540, 222], [540, 438], [390, 527], [247, 398], [405, 332]], // top-left, inner
  [[95, 357], [383, 548], [383, 780], [557, 692], [557, 860], [395, 940], [250, 840], [250, 646], [95, 566]], // bottom-left
  [[745, 190], [830, 140], [830, 300], [960, 400], [876, 446], [745, 372]], // top-right, outer
  [[575, 252], [712, 195], [712, 365], [835, 466], [705, 575], [575, 490]], // top-right, inner
  [[702, 600], [962, 468], [962, 640], [860, 690], [860, 862], [700, 985], [573, 860], [573, 692], [702, 770]], // bottom-right
];
const CORE = [[388, 540], [545, 450], [700, 595], [700, 772], [565, 694], [388, 780]];
const u = ([x, y]) => new THREE.Vector2((x - OX) / K, -(y - OY) / K);
function shapeOf(pts) {
  const v = pts.map(u);
  // keep a consistent winding so the extrusion faces outwards
  if (THREE.ShapeUtils.isClockWise(v)) v.reverse();
  return new THREE.Shape(v);
}

export function createBadge(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);

  // ---- geometry ----
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0a6cff'),
    envMapIntensity: 0.35,
    metalness: 0.1,
    roughness: 0.12,
    transmission: 0.3,
    thickness: 0.9,
    ior: 1.52,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    attenuationColor: new THREE.Color('#0047d6'),
    attenuationDistance: 0.8,
    emissive: new THREE.Color('#0757ff'),
    emissiveIntensity: 1.1,
    specularIntensity: 1,
  });
  const extrude = { depth: 0.36, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.045, bevelOffset: -0.045, bevelSegments: 3, curveSegments: 1 };

  const badge = new THREE.Group();
  PIECES.forEach((pts) => {
    const g = new THREE.ExtrudeGeometry(shapeOf(pts), extrude);
    g.translate(0, 0, -0.18);
    badge.add(new THREE.Mesh(g, glass));
    badge.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: '#9fd4ff', transparent: true, opacity: 0.85 })));
  });

  // the glowing core: a solid light panel set into the emblem plus a soft halo
  const C = u([545, 625]);
  const panel = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(CORE)), new THREE.MeshBasicMaterial({ color: '#eef5ff', toneMapped: false }));
  panel.position.z = -0.12;
  badge.add(panel);
  const coreTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(225,238,255,0.9)');
    g.addColorStop(0.5, 'rgba(90,150,255,0.35)');
    g.addColorStop(1, 'rgba(40,90,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: coreTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  core.scale.setScalar(1.9);
  core.position.set(C.x, C.y, 0.05);
  badge.add(core);
  const coreLight = new THREE.PointLight('#cfe2ff', 18, 6, 1.6);
  coreLight.position.set(C.x, C.y, 0.4);
  badge.add(coreLight);

  // stand: square stem, tripod legs, dark pedestal
  const standMat = new THREE.MeshStandardMaterial({ color: '#0d1638', metalness: 0.9, roughness: 0.3, envMapIntensity: 0.5 });
  const stand = new THREE.Group();
  const baseY = u([0, 985]).y; // bottom of the emblem
  const stemH = 0.72;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.5, stemH, 0.36), standMat);
  stem.position.set(u([565, 0]).x, baseY - stemH / 2 + 0.08, 0);
  stand.add(stem);
  const footY = baseY - stemH + 0.08;
  [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].forEach((a) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.05), standMat);
    const dir = new THREE.Vector3(Math.sin(a + Math.PI), 0, Math.cos(a + Math.PI));
    leg.position.set(stem.position.x + dir.x * 0.46, footY - 0.17, dir.z * 0.46);
    leg.lookAt(stem.position.x + dir.x * 2, footY - 0.42, dir.z * 2);
    stand.add(leg);
  });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.75, 0.42, 64), new THREE.MeshStandardMaterial({ color: '#03061a', metalness: 0.2, roughness: 0.75, envMapIntensity: 0.1 }));
  pedestal.position.set(stem.position.x, footY - 0.5, -0.2);
  stand.add(pedestal);

  const root = new THREE.Group();
  root.add(badge, stand);
  root.position.y = 0.35;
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
  let fit = 1, progress = 0, raf = 0, running = false, t0 = performance.now();
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    root.position.x = w / h > 1.25 ? 1.35 : 0;
    root.position.y = w / h < 1 ? 1.5 : 0.35; // portrait: lift the emblem clear of the title
    fit = w / h < 1 ? Math.min(2.1, 1.2 / (w / h)) : 1;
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
    root.rotation.y = (Math.sin(t * 0.5) * 0.16 + (1 - near) * -0.32 + near * 0.08) * (1 - fly);
    root.rotation.x = Math.sin(t * 0.35) * 0.05 * (1 - fly);
    badge.position.y = Math.sin(t * 0.9) * 0.04 * (1 - fly);
    core.material.opacity = 0.85 + Math.sin(t * 2.2) * 0.15;
    coreLight.intensity = 16 + Math.sin(t * 2.2) * 4 + fly * 40;
    // camera path: wide → close → through the core
    const z = THREE.MathUtils.lerp(12, 9, near) * (fit + (1 - fit) * fly) - fly * 8.9;
    const y = THREE.MathUtils.lerp(-0.4, -0.1, near) + fly * 0.05;
    camera.position.set((root.position.x + C.x) * fly, y + (C.y + 0.35) * fly + (root.position.y - 0.35) * fly, Math.max(0.12, z));
    camera.lookAt((root.position.x + C.x) * fly, C.y + 0.35 + (root.position.y - 0.35) * fly, 0);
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
