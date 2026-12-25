import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { facility, plan, categories, tenant } from '../../data.js';
import { categoryColors } from '../../colors.js';
import { onDemoChange } from '../../demo-state.js';
import { esc, live, placeText, hoursText, closedText, wingName, findShop } from '../../shared.js';

const $ = (id) => document.getElementById(id);

const STEP = 3.2, H = 2.8, EYE = 1.5; // 층 높이, 구획 높이, 눈높이
const floorNumbers = facility.floors.map((f) => f.floor).sort((a, b) => a - b);
const floorY = (f) => floorNumbers.indexOf(f) * STEP;
const wingX = (id) => plan.wings[id].offsetX;
const maxX = Math.max(...Object.values(plan.wings).map((w) => w.offsetX + w.w));
const maxZ = Math.max(...Object.values(plan.wings).map((w) => w.d));
const center = new THREE.Vector3(maxX / 2, 0, maxZ / 2);

const WALKWAY = { west: [[4, 14.4, 12.9, 2.1]] };
const SPOTS = {
  1: [
    [5.5, 12.8], [13.5, 10.2], [15.7, 15.5], [2, 7], // 西館 중정·테라스
    [2.3, 18.5], [2.3, 24], [8, 24.5], [14, 24.5], [20, 24.5], [25.8, 24], [25.8, 19], [25.8, 14], [25.8, 7], // 건물 바깥을 돌아 本館으로
    [31, 13.7], [37, 13.7], [43, 13.7], // 本館 통로
  ],
  2: [[6, 15.4], [15, 15.4]],
};
const FRONT = { zin: [[13.5, 10.2], [16.9, 7.8]], fuwafuwa: [[37, 13.7], [40.5, 12.2]], gotetsu: [[37, 13.7], [33, 15.2]] };
const START_LOOK = { 1: [15, 6], 2: [15, 7] }; // 처음 설 때 바라보는 곳

const canvas = $('c');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch {
  $('fail').hidden = false;
  throw new Error('WebGL 을 쓸 수 없다');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3f0e8');
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
scene.add(new THREE.HemisphereLight('#ffffff', '#b9b2a0', 2.2));
const sun = new THREE.DirectionalLight('#ffffff', 1.5);
sun.position.set(30, 40, 50);
scene.add(sun);

const words = [...plan.units.map((u) => findShop(u.shop)?.name ?? u.label), ...Object.keys(plan.wings).map(wingName)].join('');
await Promise.race([
  Promise.all([document.fonts.load('500 60px "Shippori Mincho"', words), document.fonts.load('500 40px "Zen Kaku Gothic New"', '休業中空き区画関係者のみ')]).catch(() => {}),
  new Promise((r) => setTimeout(r, 2500)),
]);

const groups = Object.fromEntries(floorNumbers.map((f) => { const g = new THREE.Group(); scene.add(g); return [f, g]; }));
const box = (parent, w, h, d, color, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};

const labels = [];
function label(lines, { bg, fg = '#fbfaf6', border, px = 28 }) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font1 = '500 60px "Shippori Mincho", "Yu Mincho", serif', font2 = '500 40px "Zen Kaku Gothic New", "Yu Gothic", sans-serif';
  g.font = font1;
  let tw = g.measureText(lines[0]).width;
  if (lines[1]) { g.font = font2; tw = Math.max(tw, g.measureText(lines[1]).width); }
  c.width = Math.ceil(tw + 56); c.height = lines.length > 1 ? 160 : 100;
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); }
  if (border) { g.strokeStyle = border; g.lineWidth = 5; g.strokeRect(2.5, 2.5, c.width - 5, c.height - 5); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = font1; g.fillText(lines[0], c.width / 2, 54);
  if (lines[1]) { g.font = font2; g.fillText(lines[1], c.width / 2, 118); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, sizeAttenuation: false }));
  s.userData.size = [(px * c.width) / 100, (px * c.height) / 100];
  labels.push(s);
  return s;
}
function sizeLabels() {
  const k = (2 * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight;
  const small = Math.min(innerWidth, innerHeight) < 600 ? 0.75 : 1; // 좁은 화면에서 이름표끼리 겹치지 않게
  for (const s of labels) s.scale.set(s.userData.size[0] * k * small, s.userData.size[1] * k * small, 1);
}
const noPick = (o) => { o.raycast = () => {}; return o; }; // 누를 수 없는 이름표가 뒤의 점포를 가리지 않게

for (const f of floorNumbers) {
  for (const [id, wing] of Object.entries(plan.wings)) {
    const units = plan.units.filter((u) => u.wing === id && u.floor === f);
    if (!units.length) continue;
    const open = plan.units.some((u) => u.wing === id && u.kind === 'court');
    const rects = f === floorNumbers[0] || !open ? [[0, 0, wing.w, wing.d]] : [...units.map((u) => u.rect), ...(WALKWAY[id] ?? [])];
    for (const [x, y, w, d] of rects) box(groups[f], w, 0.2, d, '#e2dccd', wing.offsetX + x + w / 2, floorY(f) - 0.1, y + d / 2);
  }
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: '#e9e4d8' }));
ground.rotation.x = -Math.PI / 2;
ground.position.set(center.x, -0.21, center.z);
scene.add(ground);

const COLOR = {
  shop: { body: '#efeadf' },
  paused: { body: '#dcd9d1', roof: '#76746e' },
  vacant: { body: '#f8f6f0', roof: '#f7f4ec' },
  staff: { body: '#c9c6be', roof: '#c4c0b6' },
};
const roofOf = (s) => (s.paused ? COLOR.paused.roof : categoryColors[s.category][0]);
const plateOf = (s) => (s.paused ? '#55534e' : categoryColors[s.category][2]);

const solids = plan.units.filter((u) => u.kind !== 'court' && u.kind !== 'stairs');
const isOpen = (u, x, y) => !solids.some((o) => o.wing === u.wing && o.floor === u.floor && x > o.rect[0] && x < o.rect[0] + o.rect[2] && y > o.rect[1] && y < o.rect[1] + o.rect[3]);
const pieces = (u) => solids.filter((o) => o !== u && (o.part || u.part) && o.wing === u.wing && o.floor === u.floor && o.kind === u.kind && o.shop === u.shop && o.label === u.label);
const IN = 0.125, EPS = 0.01;
function bounds(u, lap = 0) {
  const [x, y, w, d] = u.rect, b = [x + IN, y + IN, x + w - IN, y + d - IN];
  if (!u.part) return b;
  for (const { rect: [ox, oy, ow, od] } of pieces(u)) {
    const alongX = x < ox + ow - EPS && ox < x + w - EPS, alongY = y < oy + od - EPS && oy < y + d - EPS;
    if (alongY && Math.abs(ox + ow - x) < EPS) b[0] -= 2 * IN + lap;
    if (alongX && Math.abs(oy + od - y) < EPS) b[1] -= 2 * IN + lap;
    if (alongY && Math.abs(x + w - ox) < EPS) b[2] += 2 * IN + lap;
    if (alongX && Math.abs(y + d - oy) < EPS) b[3] += 2 * IN + lap;
  }
  return b;
}
function wallSpan(u, i, at, out) {
  const b = bounds(u), front = at + out * 0.05; // 벽 바로 앞
  let from = b[i], to = b[i + 2];
  for (const o of pieces(u).map((p) => bounds(p))) {
    if (o[1 - i] > front || o[3 - i] < front || o[i] > to - EPS || o[i + 2] < from + EPS) continue; // 이 벽을 가리지 않는다
    if (o[i] > from + EPS) to = o[i]; else from = o[i + 2];
  }
  return [from, to];
}
function openSides(u) {
  const [x0, y0, x1, y1] = bounds(u);
  return [
    { i: 0, at: y1, out: 1, rot: 0 }, // 남
    { i: 0, at: y0, out: -1, rot: Math.PI }, // 북
    { i: 1, at: x1, out: 1, rot: Math.PI / 2 }, // 동
    { i: 1, at: x0, out: -1, rot: -Math.PI / 2 }, // 서
  ].map(({ i, at, out, rot }) => {
    const [from, to] = wallSpan(u, i, at, out), len = to - from;
    const point = (t, gap) => (i ? [at + out * gap, from + len * t] : [from + len * t, at + out * gap]);
    return { len, rot, pos: point(0.5, 0.01), at: (t) => point(t, IN + 0.3) }; // 간판 판은 벽에서 1cm 띄운다
  }).filter((s) => s.len > 0.5 && [0.1, 0.3, 0.5, 0.7, 0.9].filter((t) => isOpen(u, ...s.at(t))).length >= 2);
}
const LIT = ['#f6e7c6', '#d8c39a'], DARK = ['#c3c6c4', '#a3a7a5']; // 유리 색: 불 켜진 가게, 빈 구획
function facade(W, { name, note, plate, fg = '#fbfaf6', shut, glass }) {
  const k = Math.min(160, 4096 / W); // 1m 당 px
  const c = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  const g = c.getContext('2d');
  g.scale(k, k); // 아래는 전부 m 단위
  g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8f897c'; g.fillRect(0, H - 0.12, W, 0.12); // 걸레받이
  const n = Math.max(1, Math.round((W - 0.4) / 1.3)), pw = (W - 0.4) / n; // 창 한 칸의 폭
  for (let i = 0; i < n && (shut || glass); i++) {
    const x = 0.2 + i * pw;
    g.fillStyle = '#4c463b'; g.fillRect(x, 0.95, pw, H - 1.07);
    if (shut) {
      g.fillStyle = '#b4b1a9'; g.fillRect(x + 0.04, 0.99, pw - 0.08, H - 1.11);
      g.fillStyle = '#9d9a92';
      for (let y = 1.07; y < H - 0.14; y += 0.1) g.fillRect(x + 0.04, y, pw - 0.08, 0.015);
    } else {
      const lit = g.createLinearGradient(0, 0.95, 0, H);
      lit.addColorStop(0, glass[0]); lit.addColorStop(1, glass[1]);
      g.fillStyle = lit; g.fillRect(x + 0.04, 0.99, pw - 0.08, H - 1.15);
    }
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const signs = Math.max(1, Math.round(W / 6.5));
  if (plate) { g.fillStyle = plate; g.fillRect(0, 0.2, W, 0.6); }
  for (let i = 0; name && i < signs; i++) {
    const x = (W * (i + 0.5)) / signs, room = W / signs - 0.3;
    g.fillStyle = fg; g.font = '500 0.36px "Shippori Mincho", "Yu Mincho", serif'; g.fillText(name, x, 0.51, room);
    if (!note) continue;
    const nw = Math.min(1.5, room);
    g.fillStyle = '#fbfaf6'; g.fillRect(x - nw / 2, 1.35, nw, 0.42);
    g.fillStyle = '#191a1c'; g.font = '500 0.22px "Zen Kaku Gothic New", "Yu Gothic", sans-serif'; g.fillText(note, x, 1.57, nw - 0.1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t }));
}

const tags = []; // 전체 화면에서만 보이는 구획 이름표
for (const u of plan.units) {
  const [x, y, w, d] = u.rect;
  const cx = wingX(u.wing) + x + w / 2, cz = y + d / 2, base = floorY(u.floor), g = groups[u.floor];
  if (u.kind === 'court' || u.kind === 'stairs') {
    const stairs = u.kind === 'stairs';
    if (stairs && u.floor === floorNumbers[0]) {
      const n = 10, top = STEP - 0.2;
      for (let i = 0; i < n; i++) box(g, w / n, (top * (i + 1)) / n, d, i % 2 ? '#b5afa3' : '#a39d91', cx - w / 2 + (w * (i + 0.5)) / n, base + (top * (i + 1)) / n / 2, cz);
    } else box(g, w, 0.04, d, stairs ? '#aaa498' : '#d9d1bd', cx, base + 0.02, cz);
    const l = noPick(label([u.label], { fg: '#6b6a64', px: 18 }));
    l.position.set(cx, base + (stairs ? STEP + 0.4 : 0.9), cz);
    l.userData.floor = u.floor;
    tags.push(l);
    g.add(l);
    continue;
  }
  const shop = u.kind === 'shop' ? findShop(u.shop) : null;
  const c = shop ? (shop.paused ? COLOR.paused : COLOR.shop) : COLOR[u.kind];
  const [x0, z0, x1, z1] = bounds(u, 0.05), bx = wingX(u.wing) + (x0 + x1) / 2, bz = (z0 + z1) / 2;
  const body = box(g, x1 - x0, H, z1 - z0, c.body, bx, base + H / 2, bz);
  const roof = box(g, x1 - x0, 0.1, z1 - z0, shop ? roofOf(shop) : c.roof, bx, base + H + 0.05, bz);
  let tag; // ㄱ자 구획의 이름표는 본체에만 단다
  if (u.part) tag = null;
  else if (shop) tag = label(shop.paused ? [shop.name, '休業中'] : [shop.name], { bg: plateOf(shop) });
  else if (u.kind === 'vacant') tag = label([u.label, '空き区画'], { bg: '#fbfaf6', fg: '#191a1c', border: '#191a1c' });
  else tag = noPick(label([u.label], { bg: '#6b6a64', px: 20 }));
  if (tag) {
    tag.position.set(w > d * 3 && w > 15 ? cx + w * 0.1 : cx, base + H + 1.1, cz);
    tag.userData.floor = u.floor;
    tags.push(tag);
    g.add(tag);
  }
  const look = shop ? { name: shop.name, plate: plateOf(shop), shut: shop.paused, glass: LIT, note: shop.paused ? '休業中' : '' }
    : u.kind === 'vacant' ? { name: u.label, fg: '#191a1c', glass: DARK, note: '空き区画' } : { name: u.label, fg: '#6b6a64', note: '関係者のみ' };
  const fronts = openSides(u).map((s) => {
    const m = facade(s.len, u.part ? { ...look, name: '' } : look); // 간판 글자도 본체에만 쓴다
    m.position.set(wingX(u.wing) + s.pos[0], base + H / 2, s.pos[1]);
    m.rotation.y = s.rot;
    g.add(m);
    return m;
  });
  if (u.kind !== 'staff') for (const o of [body, roof, ...(tag ? [tag] : []), ...fronts]) o.userData.pick = shop ? { shop } : { vacant: u };
}

for (const [id, rects] of Object.entries(WALKWAY)) for (const [x, y, w, d] of rects) for (const z of [y, y + d]) {
  const X = wingX(id) + x, top = floorY(2) + 1;
  box(groups[2], w, 0.06, 0.06, '#6b6a64', X + w / 2, top, z);
  for (let i = 0; i <= Math.floor(w); i++) box(groups[2], 0.03, 1, 0.03, '#6b6a64', X + (w * i) / Math.floor(w), top - 0.5, z);
}

const wingTags = Object.entries(plan.wings).map(([id, wing]) => {
  const t = noPick(label([wingName(id)], { fg: '#191a1c', px: 34 }));
  t.userData.wing = wing;
  scene.add(t);
  return t;
});

const rings = [];
for (const f of floorNumbers) {
  for (const [x, z] of SPOTS[f] ?? []) {
    const at = new THREE.Vector3(x, floorY(f) + EYE, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 40), new THREE.MeshBasicMaterial({ color: '#1d3b5c' }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, floorY(f) + 0.06, z); // 중정 바닥판(높이 0.04)보다 위
    const pad = new THREE.Object3D(), ball = new THREE.Sphere(new THREE.Vector3(x, floorY(f) + 0.06, z), 0.7);
    pad.raycast = (r, hits) => {
      const point = r.ray.intersectSphere(ball, new THREE.Vector3());
      if (point) hits.push({ distance: r.ray.origin.distanceTo(point), point, object: pad });
    };
    pad.userData.at = at;
    ring.add(pad);
    ring.userData.floor = f;
    ring.userData.at = at;
    scene.add(ring);
    rings.push(ring);
  }
}

$('legend').innerHTML = [
  ...categories.map((c) => [categoryColors[c][0], c]),
  [COLOR.paused.roof, '休業中'], ['#fbfaf6', '空き区画'], [COLOR.staff.roof, '関係者のみ'],
].map(([color, name]) => `<li><i style="background:${color}"></i>${esc(name)}</li>`).join('') + '<li class="lg-note">配置は店舗配置図をもとにした目安です</li>';

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.minDistance = 6;
controls.maxDistance = 140;

let frame = 0, last = 0;
function redraw() { frame ||= requestAnimationFrame(draw); }
function draw(now) {
  frame = 0;
  const dt = last ? Math.min((now - last) / 1000, 0.2) : 1 / 60;
  last = 0;
  if (mode === 'walk') {
    camera.position.lerp(goal, 1 - Math.exp(-5 * dt)); // 화면 갱신 빈도와 상관없이 같은 빠르기
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (camera.position.distanceTo(goal) > 0.005) redraw();
    else camera.position.copy(goal);
  } else {
    const p = camera.position.clone(), t = controls.target.clone();
    controls.update(); // 아직 미끄러지는 중이면 change 가 와서 다음 프레임을 잡는다
    if (frame && p.distanceTo(camera.position) + t.distanceTo(controls.target) < 0.001) { cancelAnimationFrame(frame); frame = 0; }
  }
  if (frame) last = now;
  renderer.render(scene, camera);
}
controls.addEventListener('change', redraw);
canvas.addEventListener('webglcontextrestored', redraw);

let mode = 'all';
let floor = floorNumbers[0]; // 걷기에서 서 있는 층
let view = floorNumbers[0]; // 전체 화면에서 보이는 맨 위 층(1階 이면 위층을 감춰 1층 점포가 보인다)
let yaw = 0, pitch = 0;
const goal = new THREE.Vector3(); // 걷기: 카메라가 가는 곳
const isPortrait = () => innerWidth < innerHeight;

$('floors').innerHTML = floorNumbers.map((f) => `<button type="button" data-floor="${f}">${f}F</button>`).join('');

function show() {
  const walk = mode === 'walk';
  for (const f of floorNumbers) groups[f].visible = walk || f <= view;
  for (const r of rings) r.visible = walk && r.userData.floor === floor;
  for (const t of tags) t.visible = !walk && t.userData.floor === view;
  for (const t of wingTags) {
    const { offsetX, w, d } = t.userData.wing;
    t.visible = !walk;
    if (isPortrait()) t.position.set(offsetX ? offsetX + w + 3 : -2.5, offsetX ? floorY(view) + H + 1 : 1, d / 2);
    else t.position.set(offsetX + w / 2, floorY(view) + H + 1, -1.5);
  }
  for (const b of $('floors').children) b.setAttribute('aria-pressed', String(Number(b.dataset.floor) === (walk ? floor : view)));
}

function overview() {
  const portrait = isPortrait();
  const az = portrait ? -Math.PI / 2 : 0.3, el = portrait ? 1.0 : 0.85;
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = dir.clone().cross(right);
  const target = new THREE.Vector3(center.x, floorY(view) / 2 + 1, center.z);
  const tanV = Math.tan((camera.fov * Math.PI) / 360), tanH = tanV * camera.aspect;
  const mx = 1 - (portrait ? 48 : 180) / innerWidth, my = 1 - (portrait ? 270 : Math.min(200, innerHeight * 0.3)) / innerHeight; // 위아래 단추·범례 자리
  let dist = 0;
  for (const w of Object.values(plan.wings)) for (const x of [w.offsetX, w.offsetX + w.w]) for (const z of [0, w.d]) for (const y of [0, floorY(view) + H]) {
    const c = new THREE.Vector3(x, y, z).sub(target);
    dist = Math.max(dist, c.dot(dir) + Math.max(Math.abs(c.dot(right)) / (tanH * mx), Math.abs(c.dot(up)) / (tanV * my)));
  }
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  controls.target.copy(target);
  camera.position.copy(target).addScaledVector(dir, dist);
  controls.update();
}

function setMode(next, toFloor, near) {
  mode = next;
  const walk = mode === 'walk';
  if (walk) floor = toFloor ?? floor;
  else if (toFloor) view = toFloor;
  controls.enabled = !walk;
  document.body.dataset.mode = mode;
  for (const b of $('modes').children) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  const coarse = matchMedia('(pointer: coarse)').matches, tap = coarse ? 'タップ' : 'クリック';
  $('hint').textContent = walk ? `ドラッグで見まわす　床の丸い印を${tap}で進む` : `ドラッグで回す　${coarse ? 'ピンチ' : 'ホイール'}で拡大　店舗を${tap}`;
  $('legend').hidden = walk;
  camera.fov = walk ? 80 : 55;
  camera.updateProjectionMatrix();
  sizeLabels();
  show();
  if (walk) {
    const spots = rings.filter((r) => r.userData.floor === floor).map((r) => r.userData.at);
    let look = START_LOOK[floor], at = spots[0];
    if (FRONT[near?.shop]) {
      const [[x, z], to] = FRONT[near.shop];
      at = spots.find((p) => p.x === x && p.z === z);
      look = to;
    } else if (near) {
      const [x, y, w, d] = near.rect, x0 = wingX(near.wing) + x;
      const gap = (p) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x0 - w), Math.max(y - p.z, 0, p.z - y - d));
      at = spots.reduce((a, b) => (Math.abs(gap(b) - 4) < Math.abs(gap(a) - 4) ? b : a));
      look = [x0 + w / 2, y + d / 2];
    }
    goal.copy(at);
    camera.position.copy(goal);
    yaw = -Math.atan2(look[0] - at.x, at.z - look[1]); pitch = 0;
    scene.fog = new THREE.Fog('#f3f0e8', 14, 45);
  } else {
    scene.fog = null;
    overview();
  }
  redraw();
  history.replaceState(null, '', walk ? '#walk' : location.pathname);
}

function sheet(html, id) {
  $('sheet').innerHTML = `<button id="close" type="button" aria-label="閉じる">×</button>${html}`;
  $('sheet').hidden = false;
  $('sheet').dataset.id = id;
}
function showShop(s) {
  const st = s.paused ? { status: 'paused', label: '休業中' } : live(s);
  sheet(`
    <p class="meta">${esc(placeText(s))}　${esc(s.category)}</p>
    <h2>${esc(s.name)}</h2>
    ${s.sub ? `<p class="sub-name">${esc(s.sub)}</p>` : ''}
    <p class="status" data-status="${st.status}">${esc(st.label)}</p>
    ${s.paused ? '' : `<p>${esc(hoursText(s))}　<small>${esc(closedText(s))}</small></p>`}
    <p class="acts"><a class="more" href="../../a/shop.html?id=${esc(s.id)}">店舗のページ</a>${mode === 'all' ? `<button class="more" type="button" data-walk="${esc(s.floor)}">${esc(s.floor)}F を歩く</button>` : ''}</p>`, s.id);
}
function showVacant(u) {
  sheet(`
    <p class="meta">${esc(wingName(u.wing))} ${esc(u.floor)}階</p>
    <h2>${esc(u.label)}</h2>
    <p class="status" data-status="vacant">空き区画</p>
    <p>出店者を募集している区画です。${esc(tenant.pending)}</p>
    <p class="acts"><a class="more" href="../../a/tenant.html">出店のご案内</a></p>`, '');
}
$('sheet').addEventListener('click', (e) => {
  if (e.target.id === 'close') $('sheet').hidden = true;
  if (e.target.dataset.walk) { $('sheet').hidden = true; const id = $('sheet').dataset.id, to = Number(e.target.dataset.walk); setMode('walk', to, plan.units.find((u) => u.shop === id && u.floor === to)); }
});
onDemoChange(() => { redraw(); const s = !$('sheet').hidden && findShop($('sheet').dataset.id); if (s) showShop(s); });

$('modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode, mode === 'walk' ? floor : view); }); // 보던 층을 이어 간다
$('floors').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setMode(mode, Number(b.dataset.floor)); });

const ray = new THREE.Raycaster();
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
let down = null;
canvas.addEventListener('pointerdown', (e) => {
  if (down) { down.moved = Infinity; return; } // 두 번째 손가락: 누르기로 치지 않고, 첫 손가락만 따라간다
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
  canvas.setPointerCapture(e.pointerId); // 단추 위에서 놓아도 끌기가 끝나게
});
canvas.addEventListener('pointermove', (e) => {
  if (down?.id !== e.pointerId) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  down.moved += Math.abs(dx) + Math.abs(dy);
  down.x = e.clientX; down.y = e.clientY;
  if (mode === 'walk') {
    redraw();
    yaw += dx * 0.005;
    pitch = Math.max(-0.9, Math.min(0.9, pitch + dy * 0.005));
  }
});
canvas.addEventListener('pointercancel', (e) => { if (down?.id === e.pointerId) down = null; });
canvas.addEventListener('pointerup', (e) => {
  if (down?.id !== e.pointerId) return;
  const tap = down.moved < 6;
  down = null;
  if (!tap) return;
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hits = ray.intersectObjects(scene.children, true).filter((h) => shown(h.object));
  const hit = hits.find((h) => h.object.isSprite) ?? hits[0]; // 이름표는 맨 위에 그리므로 먼저 본다
  const d = hit?.object.userData;
  if (d?.at && mode === 'walk') { goal.copy(d.at); redraw(); }
  else if (d?.pick?.shop) showShop(d.pick.shop);
  else if (d?.pick?.vacant) showVacant(d.pick.vacant);
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  sizeLabels();
}
addEventListener('resize', () => { const was = camera.aspect < 1; resize(); show(); redraw(); if (mode === 'all' && was !== isPortrait()) overview(); }); // 화면을 돌리면 다시 맞춘다
resize();
setMode(location.hash === '#walk' ? 'walk' : 'all');

redraw();
