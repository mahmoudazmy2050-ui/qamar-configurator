import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#gl');

const PAINTS = [
  { name: 'Nebula White', hex: 0xe9ecef },
  { name: 'Obsidian', hex: 0x14161a },
  { name: 'Cairo Copper', hex: 0xb46a3a },
  { name: 'Nile Teal', hex: 0x1f6f6b },
  { name: 'Signal Red', hex: 0x9c1220 },
  { name: 'Ultraviolet', hex: 0x3b2b6b }
];

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

/* ---------- environment (built in code) ---------- */
function studioEnv() {
  const env = new THREE.Scene();
  const geo = new THREE.PlaneGeometry(1, 1);
  const add = (w, h, x, y, z, ry, rx, intensity, color) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    m.color.multiplyScalar(intensity);
    const p = new THREE.Mesh(geo, m);
    p.scale.set(w, h, 1); p.position.set(x, y, z); p.rotation.set(rx, ry, 0);
    env.add(p);
  };
  const shell = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 12), new THREE.MeshBasicMaterial({ color: 0x0a0c10, side: THREE.BackSide }));
  env.add(shell);
  add(26, 26, 0, 14, 0, 0, Math.PI / 2, 2.4, 0xffffff);
  add(20, 3.2, 0, 7, -12, 0, Math.PI / 2.4, 3.2, 0xdfefff);
  add(3.0, 18, -13, 6, 0, Math.PI / 2, 0, 2.6, 0xcfe6ff);
  add(3.0, 18, 13, 6, 0, -Math.PI / 2, 0, 1.9, 0xffd7e6);
  add(14, 14, 0, -12, 0, 0, -Math.PI / 2, 0.5, 0x101418);
  return env;
}
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const envMap = pmrem.fromScene(studioEnv(), 0.04).texture;

/* ---------- studio scene ---------- */
const studio = new THREE.Scene();
studio.background = new THREE.Color(0x08090c);
studio.environment = envMap;
studio.fog = new THREE.Fog(0x08090c, 16, 38);

const studioCam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
const camTarget = new THREE.Vector3(0, 0.78, 0);

studio.add(new THREE.HemisphereLight(0x9fb6ff, 0x0a0c10, 0.35));
const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(4.5, 8, 6.5); studio.add(key);
const rimA = new THREE.PointLight(0x7fe7ff, 55, 26, 2); rimA.position.set(-6.5, 3.2, -5.5); studio.add(rimA);
const rimB = new THREE.PointLight(0xff5d8f, 34, 24, 2); rimB.position.set(6.2, 2.4, -6.2); studio.add(rimB);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(26, 64),
  new THREE.MeshStandardMaterial({ color: 0x0d1116, roughness: 0.44, metalness: 0.55, envMapIntensity: 0.6 })
);
floor.rotation.x = -Math.PI / 2; studio.add(floor);

const radialTex = (stops) => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 8, 128, 128, 126);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

const shadowTex = radialTex([[0, 'rgba(0,0,0,1)'], [0.35, 'rgba(0,0,0,0.85)'], [0.7, 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)']]);
const contact = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 4.4),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
contact.rotation.x = -Math.PI / 2; contact.position.y = 0.008; contact.renderOrder = 1; studio.add(contact);

const poolTex = radialTex([[0, 'rgba(150,175,205,0.40)'], [0.45, 'rgba(120,145,180,0.16)'], [1, 'rgba(120,145,180,0)']]);
const pool = new THREE.Mesh(new THREE.PlaneGeometry(15, 15),
  new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
pool.rotation.x = -Math.PI / 2; pool.position.y = 0.004; studio.add(pool);

/* ---------- car ---------- */
const paintMat = new THREE.MeshPhysicalMaterial({ color: PAINTS[0].hex, metalness: 0.72, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.15 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x04070b, metalness: 0.35, roughness: 0.14, envMapIntensity: 0.55 });

let carProto = null;
new GLTFLoader().load('./car.glb?v=2', (g) => {
  const proto = g.scene;
  proto.traverse((o) => {
    if (!o.isMesh) return;
    const mn = (o.material && o.material.name) || '';
    if (mn === 'paint') o.material = paintMat;
    else if (mn === 'glass') o.material = glassMat;
    o.castShadow = false; o.receiveShadow = false;
  });
  carProto = proto;
  buildStudioCar();
  buildShowCar();
}, undefined, (e) => console.warn('car.glb failed to load', e));

function makeCar() {
  if (!carProto) return new THREE.Group();
  const g = carProto.clone(true);
  g.position.set(0, 0, 0);
  g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g);
  g.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return g;
}

let studioCar = new THREE.Group(); studio.add(studioCar);
function buildStudioCar() {
  studio.remove(studioCar);
  studioCar = makeCar();
  studio.add(studioCar);
}

/* ---------- showroom scene ---------- */
const show = new THREE.Scene();
show.background = new THREE.Color(0x04060a);
show.environment = envMap;
show.fog = new THREE.FogExp2(0x04060a, 0.012);
const showCam = new THREE.PerspectiveCamera(40, 1, 0.1, 400);

const glowTex = radialTex([[0, 'rgba(190,245,255,0.95)'], [0.35, 'rgba(120,225,255,0.35)'], [1, 'rgba(120,225,255,0)']]);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x7fd8ee });
const glowMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.22 });
const TUNNEL_LEN = 92, RINGS = 34;
for (let i = 0; i < RINGS; i++) {
  if (i > 30) continue;
  const t = i / (RINGS - 1);
  const r = 3.5 - 1.5 * t;
  const z = -i * (TUNNEL_LEN / RINGS) - 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 6), ringMat);
  ring.position.set(0, 0, z); ring.rotation.z = Math.PI / 6; show.add(ring);
  const gl = new THREE.Sprite(glowMat);
  gl.scale.setScalar(r * 0.95); gl.position.set(0, 0, z - 0.2); show.add(gl);
}
const showFloor = new THREE.Mesh(new THREE.PlaneGeometry(90, 240),
  new THREE.MeshStandardMaterial({ color: 0x05080c, metalness: 0.95, roughness: 0.12, envMapIntensity: 1.1 }));
showFloor.rotation.x = -Math.PI / 2; showFloor.position.y = -3.6; show.add(showFloor);
const showKey = new THREE.PointLight(0xbfe9ff, 150, 70, 2); showKey.position.set(0, 6, -TUNNEL_LEN - 4); show.add(showKey);
const showKey2 = new THREE.PointLight(0xff6f9a, 55, 50, 2); showKey2.position.set(7, 3, -TUNNEL_LEN + 6); show.add(showKey2);
const showFill = new THREE.PointLight(0xffffff, 80, 46, 2); showFill.position.set(-5, 2.5, -TUNNEL_LEN + 3); show.add(showFill);
const platform = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.25, 48),
  new THREE.MeshStandardMaterial({ color: 0x070a0d, metalness: 0.6, roughness: 0.5 }));
platform.position.set(0, -3.72, -TUNNEL_LEN - 6); // platform hidden: its lit rim read as a pale disc under the specs card

const SHOW_Y = -3.58, SHOW_Z = -TUNNEL_LEN - 6;
let showCar = new THREE.Group();
function buildShowCar() {
  show.remove(showCar);
  showCar = makeCar();
  showCar.position.set(0, SHOW_Y, SHOW_Z);
  show.add(showCar);
}

/* ---------- scroll targets ---------- */
const sections = [...document.querySelectorAll('[data-scene]')].map((el) => ({
  el,
  scene: el.dataset.scene,
  az: parseFloat(el.dataset.az),
  el2: parseFloat(el.dataset.el),
  dist: parseFloat(el.dataset.dist),
  look: parseFloat(el.dataset.look),
  lookx: parseFloat(el.dataset.lookx || '-1.35'),
  paint: parseInt(el.dataset.paint, 10) || 0
}));

let cur = { az: sections[0].az, el: sections[0].el2, dist: sections[0].dist, look: sections[0].look, lookx: sections[0].lookx };
let target = sections[0];
let sceneMix = 0;               // 0 studio → 1 showroom
const paintColor = new THREE.Color(PAINTS[0].hex);
const targetColor = new THREE.Color(PAINTS[0].hex);
let spin = 0;

function activeSection() {
  const mid = window.innerHeight * 0.5;
  let best = sections[0], bestD = Infinity;
  for (const s of sections) {
    const r = s.el.getBoundingClientRect();
    const c = r.top + r.height / 2;
    const d = Math.abs(c - mid);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

/* ---------- paint swatches ---------- */
document.querySelectorAll('[data-paintrow]').forEach((row) => {
  const owner = row.closest('[data-scene]');
  const initial = parseInt(row.dataset.paintrow, 10) || 0;
  PAINTS.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'sw'; b.type = 'button';
    b.style.background = '#' + p.hex.toString(16).padStart(6, '0');
    b.setAttribute('aria-pressed', String(i === initial));
    b.setAttribute('aria-label', p.name);
    b.addEventListener('click', () => {
      owner.dataset.paint = String(i);
      target = owner;
      row.querySelectorAll('.sw').forEach((s, j) => s.setAttribute('aria-pressed', String(j === i)));
      const name = row.querySelector('em');
      if (name) name.textContent = p.name;
    });
    row.appendChild(b);
  });
  const em = document.createElement('em');
  em.textContent = PAINTS[initial].name;
  row.appendChild(em);
});

/* ---------- reveal ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('in'); });
}, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

/* ---------- progress + resize ---------- */
const bar = $('#progress');
function onScroll() {
  const h = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

function resize() {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  studioCam.aspect = w / h; studioCam.updateProjectionMatrix();
  showCam.aspect = w / h; showCam.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

/* ---------- loop ---------- */
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const k = 1 - Math.pow(0.0025, dt);

  target = activeSection();
  cur.az += (target.az - cur.az) * k;
  cur.el += (target.el2 - cur.el) * k;
  cur.dist += (target.dist - cur.dist) * k;
  cur.look += (target.look - cur.look) * k;
  cur.lookx += (target.lookx - cur.lookx) * k;

  targetColor.set(PAINTS[target.paint] ? PAINTS[target.paint].hex : PAINTS[0].hex);
  paintColor.lerp(targetColor, k);
  paintMat.color.copy(paintColor);

  sceneMix += ((target.scene === 'showroom' ? 1 : 0) - sceneMix) * k * 0.8;

  spin += dt * 0.12;
  if (studioCar) studioCar.rotation.y = -0.35 + Math.sin(spin) * 0.16;
  if (showCar) showCar.rotation.y = Math.PI * 0.10 + Math.sin(spin * 0.7) * 0.18;

  if (sceneMix < 0.5) {
    const r = cur.dist * (window.innerWidth <= 860 ? 1 : 1.1);
    const cx = Math.sin(cur.az) * r * Math.cos(cur.el);
    const cz = Math.cos(cur.az) * r * Math.cos(cur.el);
    const cy = Math.sin(cur.el) * r + 1.1;
    studioCam.position.set(cx, cy, cz);
    camTarget.y += (cur.look - camTarget.y) * k;
    const lx = window.innerWidth <= 860 ? 0 : cur.lookx;
    camTarget.x += (lx - camTarget.x) * k;
    studioCam.lookAt(camTarget);
    renderer.render(studio, studioCam);
  } else {
    const r = cur.dist * 1.75;
    showCam.position.set(Math.sin(cur.az * 0.6) * r * 0.55, 1.2 + Math.sin(cur.el) * 3, SHOW_Z + r * 0.9);
    showCam.lookAt(window.innerWidth <= 860 ? 0 : -1.2, -1.5, SHOW_Z);
    renderer.render(show, showCam);
  }
  requestAnimationFrame(frame);
}
frame();
