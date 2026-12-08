/**
 * Interactive 3D campus map (three.js), modelled from the university's 2D navigation map.
 * createCampusMap({ canvas, labels, tip, onSelect }) → { flyTo(id), reset(), start(), stop(), places, dispose() }
 * Realism comes from PBR materials, an environment map, soft sun shadows, procedural facade /
 * grass / asphalt textures and depth haze; interaction from orbit controls, hover and fly-to.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gsap } from '../core/gsap.js';
import { MAP_SIZE, BOUNDARY, BUILDINGS, GREENS, PARKING, ROADS, GATES, TREES } from '../../data/campus-map.js';

const CX = (MAP_SIZE.x0 + MAP_SIZE.x1) / 2;
const CY = (MAP_SIZE.y0 + MAP_SIZE.y1) / 2;
const X = (x) => x - CX;
const Z = (y) => y - CY;
const STOREY = 5;

/* ---------- procedural textures ---------- */
function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const noise = (x, w, h, alpha, size = 1) => {
  for (let i = 0; i < (w * h) / 6; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * alpha})`;
    x.fillRect(Math.random() * w, Math.random() * h, size, size);
  }
};

// one storey, one bay of a facade: wall, a window with frame and sill
function facadeTex(wall, glass, frame) {
  return canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = wall;
    x.fillRect(0, 0, w, h);
    noise(x, w, h, 0.05);
    x.fillStyle = frame;
    x.fillRect(30, 26, 68, 70);
    const g = x.createLinearGradient(0, 30, 0, 92);
    g.addColorStop(0, glass[0]);
    g.addColorStop(1, glass[1]);
    x.fillStyle = g;
    x.fillRect(34, 30, 60, 62);
    x.fillStyle = 'rgba(255,255,255,0.25)';
    x.fillRect(34, 30, 60, 8);
    x.fillStyle = frame;
    x.fillRect(62, 30, 4, 62);
    x.fillStyle = 'rgba(0,0,0,0.18)';
    x.fillRect(26, 96, 76, 5);
    x.fillStyle = 'rgba(0,0,0,0.08)';
    x.fillRect(0, 122, w, 6);
  });
}

const TEX = {};
function makeTextures() {
  TEX.white = facadeTex('#f1ede6', ['#3d5c9e', '#1b2a55'], '#c9c3b9');
  TEX.brick = facadeTex('#a8664f', ['#47608f', '#1f2b4c'], '#e8dccb');
  TEX.sand = facadeTex('#e6d6bd', ['#4a6596', '#22304f'], '#cbb89b');
  TEX.cs = facadeTex('#f7f9ff', ['#4f86ff', '#1a3fbf'], '#356bff');
  TEX.roof = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#c9c5bd';
    x.fillRect(0, 0, w, h);
    noise(x, w, h, 0.1, 2);
    x.strokeStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < w; i += 32) (x.beginPath(), x.moveTo(i, 0), x.lineTo(i, h), x.stroke());
  });
  TEX.grass = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#5f8f3e';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const g = 110 + Math.random() * 60;
      x.fillStyle = `rgba(${60 + Math.random() * 40},${g},${40 + Math.random() * 25},0.5)`;
      x.fillRect(Math.random() * w, Math.random() * h, 1, 2);
    }
    // mowing stripes
    for (let i = 0; i < 8; i++) {
      x.fillStyle = `rgba(255,255,255,${i % 2 ? 0.04 : 0})`;
      x.fillRect(0, (i * h) / 8, w, h / 8);
    }
  });
  TEX.asphalt = canvasTex(256, 64, (x, w, h) => {
    x.fillStyle = '#50535b';
    x.fillRect(0, 0, w, h);
    noise(x, w, h, 0.12);
    x.fillStyle = '#f1f1ea';
    for (let i = 0; i < w; i += 64) x.fillRect(i + 8, h / 2 - 2, 34, 4);
  });
  TEX.paving = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#d6cbbb';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(120,100,80,0.12)';
    for (let i = 0; i <= w; i += 32) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.moveTo(0, i);
      x.lineTo(w, i);
      x.stroke();
    }
    noise(x, w, h, 0.05);
  });
  TEX.parking = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#6b6e75';
    x.fillRect(0, 0, w, h);
    noise(x, w, h, 0.1);
    x.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < w; i += 21) x.fillRect(i, 0, 2, h * 0.42), x.fillRect(i, h * 0.58, 2, h * 0.42);
  });
  TEX.field = canvasTex(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#4f8a37');
    g.addColorStop(1, '#5b9640');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      x.fillStyle = `rgba(255,255,255,${i % 2 ? 0.05 : 0})`;
      x.fillRect(0, (i * h) / 10, w, h / 10);
    }
    x.strokeStyle = 'rgba(255,255,255,0.85)';
    x.lineWidth = 3;
    x.strokeRect(14, 14, w - 28, h - 28);
    x.beginPath();
    x.moveTo(14, h / 2);
    x.lineTo(w - 14, h / 2);
    x.stroke();
    x.beginPath();
    x.arc(w / 2, h / 2, 36, 0, Math.PI * 2);
    x.stroke();
    x.strokeRect(w / 2 - 50, 14, 100, 50);
    x.strokeRect(w / 2 - 50, h - 64, 100, 50);
  });
}

const KIND = {
  academic: { tex: 'white', top: '#e7e3dc' },
  admin: { tex: 'white', top: '#e2ddd5' },
  service: { tex: 'sand', top: '#ddd2bf' },
  hostel: { tex: 'brick', top: '#c9b9a6' },
  highlight: { tex: 'cs', top: '#dfe8ff' },
};

export function createCampusMap({ canvas, labels, tip, onSelect = () => {} }) {
  makeTextures();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe9f2');
  scene.fog = new THREE.Fog('#dfe9f2', 420, 900);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;

  const camera = new THREE.PerspectiveCamera(34, 1, 1, 2000);
  const HOME = { pos: new THREE.Vector3(-150, 330, 360), target: new THREE.Vector3(10, 0, 10) };
  camera.position.copy(HOME.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 70;
  controls.maxDistance = 720;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.minPolarAngle = Math.PI * 0.08;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.35;
  controls.screenSpacePanning = false;
  controls.update();

  // ---- light ----
  scene.add(new THREE.HemisphereLight('#dbe8ff', '#6f6252', 0.42));
  const sun = new THREE.DirectionalLight('#fff1dc', 3.4);
  sun.position.set(-260, 260, -120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 50, far: 1000 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  sun.shadow.radius = 4;
  scene.add(sun);

  // ---- ground ----
  const outer = new THREE.Mesh(
    new THREE.CircleGeometry(900, 64),
    new THREE.MeshStandardMaterial({ color: '#a9b18f', roughness: 1 }),
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.6;
  outer.receiveShadow = true;
  scene.add(outer);

  const bshape = new THREE.Shape(BOUNDARY.map(([x, y]) => new THREE.Vector2(X(x), -Z(y))));
  const pave = TEX.paving.clone();
  pave.repeat.set(1 / 40, 1 / 40);
  pave.needsUpdate = true;
  const campus = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bshape, { depth: 0.6, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ map: pave, roughness: 0.95 }),
  );
  campus.rotation.x = -Math.PI / 2;
  campus.position.y = -0.6;
  campus.receiveShadow = true;
  scene.add(campus);
  // boundary wall
  const wallMat = new THREE.MeshStandardMaterial({ color: '#efe6da', roughness: 0.9 });
  BOUNDARY.forEach((p, i) => {
    const q = BOUNDARY[(i + 1) % BOUNDARY.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.4, 0.8), wallMat);
    m.position.set(X((p[0] + q[0]) / 2), 1.2, Z((p[1] + q[1]) / 2));
    m.rotation.y = -Math.atan2(dy, dx);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  });

  const flat = (r, y, mat) => {
    const [x1, y1, x2, y2] = r;
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.4, y2 - y1), mat);
    m.position.set(X((x1 + x2) / 2), y, Z((y1 + y2) / 2));
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  // lawns
  GREENS.forEach((g) => {
    const [x1, y1, x2, y2] = g.r;
    const t = (g.sport ? TEX.field : TEX.grass).clone();
    if (!g.sport) t.repeat.set((x2 - x1) / 30, (y2 - y1) / 30);
    t.needsUpdate = true;
    flat(g.r, 0.15, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  });
  // parking
  PARKING.forEach((r) => {
    const t = TEX.parking.clone();
    t.repeat.set((r[2] - r[0]) / 22, 1);
    t.needsUpdate = true;
    flat(r, 0.1, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  });
  // roads
  ROADS.forEach(({ w, p }) => {
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const t = TEX.asphalt.clone();
      t.repeat.set(len / 40, 1);
      t.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len + w * 0.9, 0.3, w), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
      m.position.set(X((ax + bx) / 2), 0.12, Z((ay + by) / 2));
      m.rotation.y = -Math.atan2(by - ay, bx - ax);
      m.receiveShadow = true;
      scene.add(m);
    }
  });

  // ---- buildings ----
  const pickables = [];
  const byId = new Map();
  BUILDINGS.forEach((b) => {
    const [x1, y1, x2, y2] = b.r;
    const w = x2 - x1, d = y2 - y1, h = b.h * STOREY + 1.2;
    const k = KIND[b.kind];
    const side = (len) => {
      const t = TEX[k.tex].clone();
      t.repeat.set(Math.max(1, Math.round(len / 6)), b.h);
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0.02, emissive: new THREE.Color('#000'), emissiveIntensity: 0 });
    };
    const roofT = TEX.roof.clone();
    roofT.repeat.set(w / 20, d / 20);
    roofT.needsUpdate = true;
    const top = new THREE.MeshStandardMaterial({ map: roofT, color: k.top, roughness: 0.92 });
    const mats = [side(d), side(d), top, top, side(w), side(w)];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    mesh.position.set(X((x1 + x2) / 2), h / 2 + 0.2, Z((y1 + y2) / 2));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = b;
    scene.add(mesh);
    // parapet
    const par = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.8, 1, d + 0.8),
      new THREE.MeshStandardMaterial({ color: b.kind === 'hostel' ? '#a85c43' : b.kind === 'highlight' ? '#356bff' : '#f4f1ec', roughness: 0.6 }),
    );
    par.position.set(mesh.position.x, h + 0.5, mesh.position.z);
    par.castShadow = true;
    scene.add(par);
    // base plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.2, d + 0.6), new THREE.MeshStandardMaterial({ color: '#2c3140', roughness: 0.7 }));
    plinth.position.set(mesh.position.x, 0.6, mesh.position.z);
    scene.add(plinth);
    // rooftop details: water tanks / AC units, so roofs read at a glance
    if (w * d > 500) {
      const n = Math.min(4, Math.floor((w * d) / 700) + 1);
      for (let i = 0; i < n; i++) {
        const u = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), new THREE.MeshStandardMaterial({ color: i % 2 ? '#9aa3b2' : '#d8d2c6', roughness: 0.6, metalness: 0.2 }));
        u.position.set(mesh.position.x + (((i * 37) % 10) / 10 - 0.5) * (w - 8), h + 1.3, mesh.position.z + (((i * 61) % 10) / 10 - 0.5) * (d - 8));
        u.castShadow = true;
        scene.add(u);
      }
    }
    pickables.push(mesh);
    if (!byId.has(b.id)) byId.set(b.id, mesh);
  });

  // CS & IT marker: a floating blue pin with a soft glow ring
  const cs = byId.get('cs-it');
  const csTop = cs.position.y + cs.geometry.parameters.height / 2;
  const pin = new THREE.Group();
  const pinMat = new THREE.MeshPhysicalMaterial({ color: '#356bff', roughness: 0.15, clearcoat: 1, emissive: '#1a3fbf', emissiveIntensity: 0.6 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(4.2, 32, 16), pinMat);
  head.position.y = 16;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 24), pinMat);
  cone.rotation.x = Math.PI;
  cone.position.y = 10.5;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 8), new THREE.MeshBasicMaterial({ color: '#ffd80b' }));
  dot.position.set(0, 16, 3.6);
  pin.add(head, cone, dot);
  pin.position.set(cs.position.x, csTop, cs.position.z);
  pin.traverse((o) => (o.castShadow = true));
  scene.add(pin);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(18, 21, 64),
    new THREE.MeshBasicMaterial({ color: '#356bff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(cs.position.x, 0.6, cs.position.z);
  scene.add(ring);

  // gates
  const gateMat = new THREE.MeshStandardMaterial({ color: '#6b3b2e', roughness: 0.6 });
  GATES.forEach((g) => {
    [-4, 4].forEach((o) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9, 2.4), gateMat);
      m.position.set(X(g.at[0]) + o, 4.5, Z(g.at[1]));
      m.castShadow = true;
      scene.add(m);
    });
  });

  // trees (instanced, varied)
  const foliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: false }), TREES.length * 2);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.7, 1, 6), new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 1 }), TREES.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  TREES.forEach(([x, y], i) => {
    const sc = 3.2 + ((i * 37) % 10) / 6;
    p.set(X(x), 3, Z(y));
    s.set(1, 6, 1);
    mtx.compose(p, q, s);
    trunks.setMatrixAt(i, mtx);
    [0, 1].forEach((j) => {
      p.set(X(x) + (j ? 1.2 : -0.6), 6.5 + sc * (j ? 0.9 : 0.6), Z(y) + (j ? 0.6 : -0.8));
      s.setScalar(sc * (j ? 0.8 : 1));
      mtx.compose(p, q, s);
      foliage.setMatrixAt(i * 2 + j, mtx);
      col.setHSL(0.27 + ((i * 13) % 7) / 100, 0.45, 0.3 + j * 0.05 + ((i * 7) % 5) / 60);
      foliage.setColorAt(i * 2 + j, col);
    });
  });
  foliage.castShadow = trunks.castShadow = true;
  scene.add(foliage, trunks);

  // ---- labels (HTML, projected) ----
  const LABELLED = ['cs-it', 'library', 'admin', 'cafeteria', 'hostel-1', 'maths', 'eng', 'fjh', 'chem', 'isl-urdu'];
  const extra = [
    { id: 'sports-ground', name: 'Sports Ground', at: [447, 339], y: 2 },
    { id: 'main-gate', name: 'Main Gate', at: [480, 462], y: 10 },
  ];
  const labelItems = [];
  LABELLED.forEach((id) => {
    const m = byId.get(id);
    if (!m) return;
    const el = document.createElement('span');
    el.className = 'hm-map__label' + (id === 'cs-it' ? ' is-cs' : '');
    el.textContent = id === 'hostel-1' ? 'Hostel' : m.userData.name;
    labels.append(el);
    labelItems.push({ el, pos: new THREE.Vector3(m.position.x, m.position.y * 2 + (id === 'cs-it' ? 26 : 4), m.position.z) });
  });
  extra.forEach((e) => {
    const el = document.createElement('span');
    el.className = 'hm-map__label hm-map__label--soft';
    el.textContent = e.name;
    labels.append(el);
    labelItems.push({ el, pos: new THREE.Vector3(X(e.at[0]), e.y, Z(e.at[1])) });
  });

  // ---- places (for the list / fly-to) ----
  const places = [
    { id: 'cs-it', name: 'Institute of CS & IT', sub: 'Our home on campus' },
    { id: 'library', name: 'Central Library', sub: 'Books, journals, quiet study' },
    { id: 'sports-ground', name: 'Sports Ground', sub: 'Beside the CS & IT block', at: [447, 339] },
    { id: 'cafeteria', name: 'Cafeteria', sub: 'Near the University Gate' },
    { id: 'admin', name: 'Admin Office', sub: 'With the DSA Office' },
    { id: 'fjh', name: 'Fatima Jinnah Hall', sub: 'Next to the VDC' },
    { id: 'hostel-1', name: 'Hostel', sub: 'East side of campus' },
    { id: 'main-gate', name: 'Main Gate', sub: 'South entrance', at: [480, 462] },
  ];
  const posOf = (pl) => {
    if (pl.at) return new THREE.Vector3(X(pl.at[0]), 0, Z(pl.at[1]));
    const m = byId.get(pl.id);
    return new THREE.Vector3(m.position.x, 0, m.position.z);
  };

  // ---- interaction ----
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let hovered = null, selected = null;
  const tint = (mesh, on, color = '#356bff') => {
    if (!mesh) return;
    mesh.material.forEach((m, i) => {
      if (i === 2 || i === 3) return;
      m.emissive.set(color);
      m.emissiveIntensity = on ? 0.28 : 0;
    });
  };
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(pickables, false)[0]?.object || null;
  };
  const onMove = (e) => {
    const m = pick(e);
    if (m !== hovered) {
      if (hovered && hovered !== selected) tint(hovered, false);
      hovered = m;
      if (m && m !== selected) tint(m, true, '#5b8cff');
      canvas.style.cursor = m ? 'pointer' : '';
    }
    if (m) {
      const r = canvas.getBoundingClientRect();
      tip.hidden = false;
      tip.textContent = m.userData.name;
      tip.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`;
    } else tip.hidden = true;
  };
  let downAt = null;
  const onDown = (e) => ((downAt = [e.clientX, e.clientY]), (controls.autoRotate = false));
  const onUp = (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const m = pick(e);
    if (m) select(m.userData.id);
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', () => ((tip.hidden = true), hovered && hovered !== selected && tint(hovered, false), (hovered = null)));
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);

  function fly(target, dist = 150) {
    controls.autoRotate = false;
    const dir = camera.position.clone().sub(controls.target).normalize();
    dir.y = Math.max(dir.y, 0.55);
    dir.normalize();
    const to = target.clone().add(dir.multiplyScalar(dist));
    gsap.to(controls.target, { x: target.x, y: target.y, z: target.z, duration: 1.4, ease: 'power3.inOut' });
    gsap.to(camera.position, { x: to.x, y: to.y, z: to.z, duration: 1.4, ease: 'power3.inOut' });
  }
  function select(id) {
    const pl = places.find((x) => x.id === id) || { id, name: byId.get(id)?.userData.name };
    if (selected) tint(selected, false);
    selected = byId.get(id) || null;
    if (selected) tint(selected, true);
    const base = pl.at || byId.get(id) ? posOf(pl.at ? pl : { id }) : null;
    if (base) fly(base);
    onSelect(pl, byId.get(id)?.userData);
  }
  function reset() {
    if (selected) tint(selected, false);
    selected = null;
    gsap.to(controls.target, { ...HOME.target, duration: 1.4, ease: 'power3.inOut' });
    gsap.to(camera.position, { x: HOME.pos.x, y: HOME.pos.y, z: HOME.pos.z, duration: 1.4, ease: 'power3.inOut', onComplete: () => (controls.autoRotate = true) });
    onSelect(null);
  }

  // ---- loop ----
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

  let raf = 0, running = false;
  const v = new THREE.Vector3();
  const clock = new THREE.Clock();
  const compass = canvas.parentElement.querySelector('[data-map-compass]');
  function frame() {
    const t = clock.getElapsedTime();
    controls.update();
    pin.position.y = csTop + Math.sin(t * 2) * 1.5;
    pin.rotation.y = t * 0.8;
    const k = (t * 0.6) % 1;
    ring.scale.setScalar(0.7 + k * 0.9);
    ring.material.opacity = 0.55 * (1 - k);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    labelItems.forEach(({ el, pos }) => {
      v.copy(pos).project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.opacity = vis ? 1 : 0;
      el.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    });
    if (compass) compass.style.transform = `rotate(${Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z)}rad)`;
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }

  return {
    places,
    flyTo: select,
    reset,
    start() {
      if (running) return;
      running = true;
      clock.start();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    renderOnce: frame,
    dispose() {
      this.stop();
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      pmrem.dispose();
    },
  };
}
