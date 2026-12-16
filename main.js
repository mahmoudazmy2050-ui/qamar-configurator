import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#gl');
const loading = $('#loading');
const fade = $('#fade');

/* ---------- models ---------- */
const MODELS = [
  {
    id: 'q1', name: 'Q1', sub: 'Coupé · dual motor', width: 1.86, wheelbase: 2.62, wheelR: 0.36,
    specs: { power: '470 kW', accel: '2.9 s', range: '520 km', drive: 'AWD' }, price: 'EGP 3,450,000',
    profile: [[-2.30,0.34],[-2.24,0.62],[-1.62,0.74],[-0.86,0.80],[-0.28,1.16],[0.62,1.20],[1.34,0.98],[1.96,0.86],[2.24,0.62],[2.30,0.34],[1.60,0.24],[-1.60,0.24]],
    glass: [[-0.30,0.86],[0.02,1.12],[0.60,1.15],[1.18,0.92],[1.10,0.84],[0.62,0.98],[-0.24,0.94]]
  },
  {
    id: 'q2', name: 'Q2', sub: 'Sedan · long range', width: 1.90, wheelbase: 3.00, wheelR: 0.38,
    specs: { power: '410 kW', accel: '3.6 s', range: '690 km', drive: 'RWD' }, price: 'EGP 2,780,000',
    profile: [[-2.52,0.36],[-2.46,0.66],[-1.80,0.78],[-0.95,0.84],[-0.40,1.24],[0.90,1.28],[1.70,1.02],[2.30,0.90],[2.52,0.64],[2.58,0.36],[1.80,0.26],[-1.80,0.26]],
    glass: [[-0.42,0.90],[-0.10,1.20],[0.86,1.23],[1.42,0.96],[1.30,0.88],[0.86,1.02],[-0.34,0.98]]
  },
  {
    id: 'q3', name: 'Q3', sub: 'SUV · seven seats', width: 1.98, wheelbase: 3.06, wheelR: 0.43,
    specs: { power: '520 kW', accel: '4.1 s', range: '610 km', drive: 'AWD' }, price: 'EGP 3,920,000',
    profile: [[-2.58,0.48],[-2.52,0.86],[-1.86,0.98],[-1.10,1.04],[-0.52,1.52],[0.94,1.56],[1.86,1.22],[2.42,1.06],[2.58,0.80],[2.64,0.48],[1.86,0.36],[-1.86,0.36]],
    glass: [[-0.54,1.10],[-0.22,1.48],[0.90,1.51],[1.56,1.16],[1.42,1.08],[0.90,1.30],[-0.46,1.20]]
  }
];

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
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = false;

/* ---------- studio environment (built in-code, no HDR download) ---------- */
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
  // dark room shell
  const shell = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 12), new THREE.MeshBasicMaterial({ color: 0x0a0c10, side: THREE.BackSide }));
  env.add(shell);
  add(26, 26, 0, 14, 0, 0, Math.PI / 2, 2.4, 0xffffff);   // soft top box
  add(20, 3.2, 0, 7, -12, 0, Math.PI / 2.4, 3.2, 0xdfefff); // long strip back-left
  add(3.0, 18, -13, 6, 0, Math.PI / 2, 0, 2.6, 0xcfe6ff);  // side strip
  add(3.0, 18, 13, 6, 0, -Math.PI / 2, 0, 1.9, 0xffd7e6);  // side strip warm
  add(14, 14, 0, -12, 0, 0, -Math.PI / 2, 0.5, 0x101418);  // dark floor bounce
  return env;
}
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const envMap = pmrem.fromScene(studioEnv(), 0.04).texture;

/* ---------- studio scene ---------- */
const studio = new THREE.Scene();
studio.background = new THREE.Color(0x0a0c10);
studio.environment = envMap;
studio.fog = new THREE.Fog(0x0a0c10, 14, 34);

const studioCam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
const camTarget = new THREE.Vector3(0, 0.82, 0);
let azimuth = -0.55, elevation = 0.13, distance = 10.6;

studio.add(new THREE.HemisphereLight(0x9fb6ff, 0x0a0c10, 0.35));
const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(4.5, 8, 6.5); studio.add(key);
const rimA = new THREE.PointLight(0x7fe7ff, 55, 26, 2); rimA.position.set(-6.5, 3.2, -5.5); studio.add(rimA);
const rimB = new THREE.PointLight(0xff5d8f, 34, 24, 2); rimB.position.set(6.2, 2.4, -6.2); studio.add(rimB);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(26, 64),
  new THREE.MeshStandardMaterial({ color: 0x0d1116, roughness: 0.22, metalness: 0.9, envMapIntensity: 0.9 })
);
floor.rotation.x = -Math.PI / 2; studio.add(floor);

const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 6, 128, 128, 126);
  grd.addColorStop(0, 'rgba(0,0,0,0.85)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const contact = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 4.4), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
contact.rotation.x = -Math.PI / 2; contact.position.y = 0.012; studio.add(contact);

/* ---------- car ---------- */
function extrude(pts, depth, bevel) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

const paintMat = new THREE.MeshPhysicalMaterial({ color: PAINTS[0].hex, metalness: 0.72, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.15 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x04070b, metalness: 0.35, roughness: 0.14, envMapIntensity: 0.55 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0x14181d, metalness: 0.8, roughness: 0.42 });
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x0c0e11, metalness: 0.1, roughness: 0.85 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xcfd6dd, metalness: 1.0, roughness: 0.22 });
const headMat = new THREE.MeshBasicMaterial({ color: 0xf2fbff });
const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2f4d });

let carProto = null;
new GLTFLoader().load('./car%20(2).glb', (g) => {
  const proto = g.scene;
  proto.traverse((o) => {
    if (!o.isMesh) return;
    const mn = (o.material && o.material.name) || '';
    if (mn === 'paint') o.material = paintMat;
    else if (mn === 'glass') o.material = glassMat;
    o.castShadow = false; o.receiveShadow = false;
  });
  const box = new THREE.Box3().setFromObject(proto);
  const size = new THREE.Vector3(); box.getSize(size);
  proto.userData.len = size.x; proto.userData.minY = box.min.y;
  carProto = proto;
  setCar(activeModel);
}, undefined, (e) => console.warn('car.glb not loaded, keeping procedural car', e));

let car = new THREE.Group();
studio.add(car);
const disposable = [];

function buildCar(m) {
  if (carProto) {
    const g = carProto.clone(true);
    const k = m.glbScale || 1;
    g.scale.setScalar(k);
    g.position.y = 0; g.position.x = 0; g.position.z = 0;
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g);
    g.position.y = -bb.min.y;                 // sit the tyres exactly on the floor
    g.position.x = -(bb.min.x + bb.max.x) / 2; // centre it on the origin
    g.position.z = -(bb.min.z + bb.max.z) / 2;
    return g;
  }
  const g = new THREE.Group();
  const body = new THREE.Mesh(extrude(m.profile, m.width, 0.075), paintMat);
  g.add(body);
  const glass = new THREE.Mesh(extrude(m.glass, m.width * 1.012, 0.015), glassMat);
  g.add(glass);
  // light bars
  const nose = Math.min(...m.profile.map(p => p[0]));
  const tail = Math.max(...m.profile.map(p => p[0]));
  const headBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, m.width * 0.62), headMat);
  headBar.position.set(nose + 0.16, 0.72, 0); g.add(headBar);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, m.width * 0.66), tailMat);
  tailBar.position.set(tail - 0.14, 0.78, 0); g.add(tailBar);
  // wheels
  const tyreGeo = new THREE.TorusGeometry(m.wheelR * 0.74, m.wheelR * 0.26, 12, 28);
  const rimGeo = new THREE.CylinderGeometry(m.wheelR * 0.62, m.wheelR * 0.62, m.wheelR * 0.42, 24);
  rimGeo.rotateX(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(m.wheelR * 0.56, m.wheelR * 0.07, m.wheelR * 0.16);
  const xw = m.wheelbase / 2, zw = m.width / 2 + 0.015;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tyreGeo, tyreMat));
    w.add(new THREE.Mesh(rimGeo, rimMat));
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.z = (i / 5) * Math.PI * 2;
      w.add(sp);
    }
    w.position.set(sx * xw, m.wheelR, sz * zw);
    g.add(w);
    // wheel arch ring so the wheel reads as sitting in a body, not stuck on
    const arch = new THREE.Mesh(new THREE.TorusGeometry(m.wheelR * 1.06, 0.045, 8, 20, Math.PI), trimMat);
    arch.position.set(sx * xw, m.wheelR, sz * (m.width / 2 - 0.01));
    arch.rotation.y = Math.PI / 2;
    g.add(arch);
  }
  // sill / diffuser hint
  const sill = new THREE.Mesh(new THREE.BoxGeometry(m.wheelbase * 0.98, 0.1, m.width * 0.9), trimMat);
  sill.position.set(0, 0.3, 0); g.add(sill);
  return g;
}

function setCar(m) {
  studio.remove(car);
  car.traverse(o => { if (o.isMesh && o.geometry && !disposable.includes(o.geometry)) o.geometry.dispose(); });
  car = buildCar(m);
  studio.add(car);
  contact.scale.set(m.wheelbase / 2.6, 1, 1);
}

/* ---------- showroom scene ---------- */
const show = new THREE.Scene();
show.background = new THREE.Color(0x04060a);
show.environment = envMap;
show.fog = new THREE.FogExp2(0x04060a, 0.016);
const showCam = new THREE.PerspectiveCamera(46, 1, 0.1, 400);
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(190,245,255,0.95)'); grd.addColorStop(0.35, 'rgba(120,225,255,0.35)'); grd.addColorStop(1, 'rgba(120,225,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const ringMat = new THREE.MeshBasicMaterial({ color: 0xa8f0ff });
const glowMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85 });
const TUNNEL_LEN = 92, RINGS = 34;
for (let i = 0; i < RINGS; i++) {
  const t = i / (RINGS - 1);
  const r = 3.5 - 1.5 * t;
  const z = -i * (TUNNEL_LEN / RINGS) - 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 6), ringMat);
  ring.position.set(0, 0, z);
  ring.rotation.z = Math.PI / 6;
  show.add(ring);
  const gl = new THREE.Sprite(glowMat);
  gl.scale.setScalar(r * 1.5); gl.position.set(0, 0, z - 0.2);
  show.add(gl);
}
const showFloor = new THREE.Mesh(new THREE.PlaneGeometry(90, 240), new THREE.MeshStandardMaterial({ color: 0x05080c, metalness: 0.95, roughness: 0.12, envMapIntensity: 1.1 }));
showFloor.rotation.x = -Math.PI / 2; showFloor.position.y = -3.6; show.add(showFloor);
const showCar = buildCar(MODELS[0]);
showCar.position.set(0, -3.6 + 0.02, -TUNNEL_LEN - 6);
showCar.rotation.y = Math.PI * 0.12;
show.add(showCar);
const showKey = new THREE.PointLight(0xbfe9ff, 90, 60, 2); showKey.position.set(0, 6, -TUNNEL_LEN - 4); show.add(showKey);
const showKey2 = new THREE.PointLight(0xff6f9a, 40, 50, 2); showKey2.position.set(7, 3, -TUNNEL_LEN + 6); show.add(showKey2);
const platform = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.25, 48), new THREE.MeshStandardMaterial({ color: 0x0b0f14, metalness: 0.9, roughness: 0.25 }));
platform.position.set(0, -3.72, -TUNNEL_LEN - 6); show.add(platform);

/* ---------- state ---------- */
let activeModel = MODELS[0];
let activePaint = 0;
const colorTarget = new THREE.Color(PAINTS[0].hex);
let flying = 0, flyT = 0;
let view = 'studio';

/* ---------- UI ---------- */
const swWrap = $('#swatches');
PAINTS.forEach((p, i) => {
  const b = document.createElement('button');
  b.className = 'sw'; b.type = 'button';
  b.style.background = '#' + p.hex.toString(16).padStart(6, '0');
  b.setAttribute('aria-label', p.name);
  b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
  b.addEventListener('click', () => {
    activePaint = i;
    colorTarget.setHex(p.hex);
    $('#swatch-name').textContent = p.name;
    [...swWrap.children].forEach((c, j) => c.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
  });
  swWrap.appendChild(b);
});

const modelWrap = $('#models');
MODELS.forEach((m, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = m.name + ' · ' + m.sub.split('·')[0].trim();
  b.setAttribute('role', 'tab');
  b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
  b.addEventListener('click', () => selectModel(i));
  modelWrap.appendChild(b);
});

function selectModel(i) {
  const m = MODELS[i];
  if (m === activeModel && car.children.length) { }
  activeModel = m;
  setCar(m);
  $('#model-name').firstChild.nodeValue = m.name;
  $('#model-sub').textContent = m.sub;
  $('#spec-power').textContent = m.specs.power;
  $('#spec-accel').textContent = m.specs.accel;
  $('#spec-range').textContent = m.specs.range;
  $('#spec-drive').textContent = m.specs.drive;
  $('#spec-price').textContent = m.price;
  [...modelWrap.children].forEach((c, j) => c.setAttribute('aria-selected', j === i ? 'true' : 'false'));
}
selectModel(0);

function setView(v) {
  if (v === view) return;
  fade.classList.add('on');
  setTimeout(() => {
    view = v;
    document.body.dataset.view = v;
    $('#tab-studio').setAttribute('aria-selected', v === 'studio' ? 'true' : 'false');
    $('#tab-showroom').setAttribute('aria-selected', v === 'showroom' ? 'true' : 'false');
    if (v === 'showroom') { flyT = 0; flying = 1; }
    resize();
    fade.classList.remove('on');
  }, 320);
}
$('#tab-studio').addEventListener('click', () => setView('studio'));
$('#tab-showroom').addEventListener('click', () => setView('showroom'));
$('#replay').addEventListener('click', () => { flyT = 0; flying = 1; });

/* ---------- pointer orbit ---------- */
let dragging = false, lastX = 0, lastY = 0, userTurn = 0, autoRot = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (view !== 'studio') return;
  dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.classList.add('dragging');
  canvas.setPointerCapture(e.pointerId); $('#hint').style.opacity = 0;
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  userTurn += (e.clientX - lastX) * 0.006;
  elevation = Math.max(-0.08, Math.min(0.5, elevation + (e.clientY - lastY) * 0.0035));
  lastX = e.clientX; lastY = e.clientY;
});
const endDrag = () => { dragging = false; canvas.classList.remove('dragging'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', endDrag);

/* ---------- resize ---------- */
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  const aspect = w / h;
  studioCam.aspect = aspect;
  // portrait: pull the camera back and widen so the car stays whole in a vertical crop
  const portrait = aspect < 0.85;
  studioCam.fov = portrait ? 46 : 34;
  distance = portrait ? 13.2 : 10.6;
  studioCam.updateProjectionMatrix();
  showCam.aspect = aspect; showCam.fov = portrait ? 62 : 46; showCam.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

/* ---------- loop ---------- */
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  paintMat.color.lerp(colorTarget, Math.min(1, dt * 6));
  if (!dragging) autoRot += dt * 0.12;
  const az = azimuth + userTurn + autoRot;
  studioCam.position.set(
    camTarget.x + Math.sin(az) * Math.cos(elevation) * distance,
    camTarget.y + Math.sin(elevation) * distance + 0.35,
    camTarget.z + Math.cos(az) * Math.cos(elevation) * distance
  );
  studioCam.lookAt(camTarget);

  if (view === 'showroom') {
    if (flying) flyT = Math.min(1, flyT + dt / 13);
    const e = flyT < 0.72 ? Math.pow(flyT / 0.72, 1.35) : 1;
    const z = -e * (TUNNEL_LEN + 4);
    showCam.position.set(Math.sin(flyT * 2.4) * 0.5, -1.6 + Math.sin(flyT * 3.1) * 0.25, z);
    showCam.lookAt(0, -1.4, z - 12);
    showCar.rotation.y = Math.PI * 0.12 + Math.sin(performance.now() * 0.0002) * 0.25;
    renderer.render(show, showCam);
  } else {
    renderer.render(studio, studioCam);
  }
  requestAnimationFrame(frame);
}
frame();
setTimeout(() => loading.classList.add('done'), 420);
