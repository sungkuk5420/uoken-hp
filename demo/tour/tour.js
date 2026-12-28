import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { facility, plan, categories, tenant } from '../../data.js';
import { categoryColors } from '../../colors.js';
import { THEMES } from '../../building3d.js';
import { buildReal } from '../../real/building-real.js';
import { heightsEst, mainEst } from '../../real/facts.js';
import { EYE, SPOTS, floorY, frontOf, groundAt, seatOf } from '../../d/space.js';
import { onDemoChange } from '../../demo-state.js';
import { esc, live, placeText, hoursText, closedText, wingName, findShop } from '../../shared.js';

const $ = (id) => document.getElementById(id);

const PAPER = THEMES.paper;
const FOV = { all: 24, walk: 80 };
const CUT = { 1: 2.5, 2: 7.2 };
const floorNumbers = facility.floors.map((f) => f.floor).sort((a, b) => a - b);
const wingX = (id) => plan.wings[id].offsetX;
const maxX = Math.max(...Object.values(plan.wings).map((w) => w.offsetX + w.w));
const maxZ = Math.max(...Object.values(plan.wings).map((w) => w.d));
const center = new THREE.Vector3(maxX / 2, 0, maxZ / 2);

const M = wingX('main');
const START = { west: { 1: [[1.4, 13.6], [13.2, 11]], 2: [[15.75, 15], [15.2, 6]] }, main: { 1: [[M + 24, 16.4], [M + 17, 14.6], 0.2], 2: [[M + 7.6, 19.3], [M + 8.3, 12.3], 0.1] } };
const SIGNS = {
  pudding: [['w', 3.86, [1.1, 6.6], [3.72, 4.43]], ['s', 7.8, [11.5, 15.4], [1.75, 2.45]]],
  zin: [['w', 14.5, [10.45, 13.85], [3.53, 4.09]]],
  umigohan: [['w', 4.42, [16.65, 21.65], [4.29, 5.16]], ['w', 4.44, [17.4, 19.65], [2.62, 2.96]]],
  crepe: [['n', 14.08, [12.1, 14.3], [2.24, 2.66]]],
  tsuboimo: [['e', M + 14.7, [16.2, 17.62], [2.56, 3.19]]],
  gotetsu: [['n', 15.94, [M + 8.42, M + 9.92], [1.6, 2.05]]],
  fuwafuwa: [['e', M + 17.74, [1.05, 5.6], [3.05, 3.66]], ['e', M + 21.08, [9.05, 12.65], [1.1, 2.45]], ['s', 12.26, [M + 6.4, M + 7.6], [6.1, 6.5]]],
  '201号': [['s', 7.82, [8.2, 10.6], [6.2, 6.75]]], '202号': [['w', 16.8, [10.75, 12.35], [6.1, 6.65]]],
};
const SHUT = { crepe: ['n', 14.46, [11.9, 13.9], [1.42, 1.86]], gotetsu: ['n', 15.94, [M + 8.62, M + 9.72], [1.08, 1.43]] };

const canvas = $('c');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch {
  $('fail').hidden = false;
  throw new Error('WebGL is not available');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(PAPER.bg);
const camera = new THREE.PerspectiveCamera(FOV.all, 1, 0.1, 600);
scene.add(new THREE.HemisphereLight('#ffffff', '#dcdad4', 2.3));
for (let i = 0; i < 6; i++) {
  const sun = new THREE.DirectionalLight('#fffaf2', 0.95 / 6), a = (i * Math.PI) / 3;
  sun.position.set(center.x - 34 + Math.cos(a) * 5, 52, center.z + 16 + Math.sin(a) * 5);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 32, bottom: -32, near: 1, far: 130 });
  scene.add(sun, sun.target);
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.localClippingEnabled = true;
const knife = new THREE.Plane(new THREE.Vector3(0, -1, 0), CUT[1]), clip = { clippingPlanes: [knife], clipShadows: true };

const words = [...plan.units.map((u) => findShop(u.shop)?.name ?? u.label), ...Object.keys(plan.wings).map(wingName), '潮さい市場 SHIOSAI ICHIBA'].join('');
await Promise.race([
  Promise.all([document.fonts.load('500 60px "Shippori Mincho"', words), document.fonts.load('700 60px "Shippori Mincho"', words), document.fonts.load('500 40px "Zen Kaku Gothic New"', '休業中空き区画関係者のみ')]).catch(() => {}),
  new Promise((r) => setTimeout(r, 2500)),
]);

const groups = Object.fromEntries(floorNumbers.map((f) => { const g = new THREE.Group(); scene.add(g); return [f, g]; }));
const box = (parent, w, h, d, color, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

const labels = [];
function label(lines, { fg = PAPER.ink, px = 28, tall = false, rim = false }) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font1 = '700 60px "Shippori Mincho", "Yu Mincho", serif', font2 = '500 40px "Zen Kaku Gothic New", "Yu Gothic", sans-serif';
  g.font = font1;
  let tw = g.measureText(lines[0]).width;
  if (lines[1]) { g.font = font2; tw = Math.max(tw, g.measureText(lines[1]).width); }
  const cols = tall ? lines[0].split(/\s+/).flatMap((s) => /^(.*?[\u3040-\u309f\u4e00-\u9fff])([\u30a0-\u30ff].*)$/.exec(s)?.slice(1) ?? /^(沼津)(.{3,})$/.exec(s)?.slice(1) ?? [s]) : [];
  const column = (text, x, step) => [...text].reduce((y, ch) => {
    if (ch === ' ') return y + step / 2;
    g.save(); g.translate(x, y + step / 2);
    if (ch === 'ー') g.rotate(Math.PI / 2);
    g.fillText(ch, 0, 0); g.restore();
    return y + step;
  }, 10);
  if (tall) { c.width = 36 + cols.length * 64 + (lines[1] ? 60 : 0); c.height = Math.ceil(Math.max(...cols.map((s) => s.length)) * 64 + 20); }
  else { c.width = Math.ceil(tw + 56); c.height = lines.length > 1 ? 160 : 100; }
  if (rim) { g.fillStyle = 'rgb(243 240 232 / .82)'; g.fillRect(0, 0, c.width, c.height); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = font1;
  if (tall) cols.forEach((s, i) => column(s, c.width - 50 - i * 64, 64)); else g.fillText(lines[0], c.width / 2, 54);
  g.font = font2;
  if (lines[1]) { if (tall) column(lines[1], 44, 44); else g.fillText(lines[1], c.width / 2, 118); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, sizeAttenuation: false }));
  s.userData.size = [(px * c.width) / 100, (px * c.height) / 100];
  labels.push(s);
  return s;
}
function sizeLabels() {
  const k = (2 * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight;
  small = Math.min(innerWidth, innerHeight) < 600 ? 0.75 * Math.min(1, Math.max(0.72, ppm / 8.5)) : 1;
  for (const s of labels) s.scale.set(s.userData.size[0] * k * small, s.userData.size[1] * k * small, 1);
}
const noPick = (o) => { o.raycast = () => {}; return o; };

const real = buildReal(plan);
real.repaint((name, hex) => new THREE.MeshLambertMaterial({ color: name === 'glass' ? '#7d929c' : hex, side: THREE.DoubleSide, ...clip }));
for (const m of real.meshes) { m.castShadow = m.userData.layer !== 'site'; m.receiveShadow = true; }
scene.add(real.group);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: '#f0ece2' }));
ground.rotation.x = -Math.PI / 2;
ground.position.set(center.x, -0.06, center.z);
ground.receiveShadow = true;
scene.add(ground);

const COLOR = {
  paused: { roof: PAPER.paused[0] },
  vacant: { roof: '#e9e0cc' },
  staff: { roof: PAPER.staff },
};
const roofOf = (s) => (s.paused ? PAPER.paused : PAPER.floors[s.category] ?? PAPER.floors.default);
const plateOf = (s) => (s.paused ? '#55534e' : categoryColors[s.category][2]);

const OPEN = ['court', 'stairs', 'passage'];
const solids = plan.units.filter((u) => !OPEN.includes(u.kind));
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
function board([side, at, [a, b], [lo, hi]], draw, back) {
  const w = b - a, h = hi - lo, k = 200, c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) }), g = c.getContext('2d');
  g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (back) { g.fillStyle = back; g.fillRect(0, 0, w, h); }
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !back, depthWrite: !!back, clippingPlanes: [knife] })), mid = (a + b) / 2;
  if (side === 'w' || side === 'e') m.position.set(at, (lo + hi) / 2, mid); else m.position.set(mid, (lo + hi) / 2, at);
  m.rotation.y = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[side];
  scene.add(m);
  return m;
}
const MINCHO = '"Shippori Mincho", "Yu Mincho", serif';
const nameOn = (text, fg, size = 0.62) => (g, w, h) => { g.fillStyle = fg; g.font = `500 ${Math.min(h * size, (w - 0.2) / text.length)}px ${MINCHO}`; g.fillText(text, w / 2, h * 0.53, w - 0.16); };
const newSign = ({ key, look }) => { if (!key) return []; const v = key === 'w' || key === 'e', at = v ? look[0] : look[2], mid = v ? look[2] : look[0]; return [[key, at + (key === 'w' || key === 'n' ? -0.08 : 0.08), [mid - 1.2, mid + 1.2], [2.5, 3]]]; };
function hangSigns(pick, id, name, plate, fg) {
  const walls = SIGNS[id] ?? (pick.shop ? newSign(frontOf(pick.shop.id)) : []);
  for (const w of walls) board(w, nameOn(name, fg), plate).userData.pick = pick;
  if (pick.shop?.paused && SHUT[id]) board(SHUT[id], nameOn('休業中', '#b5402a'), '#fbfaf6').userData.pick = pick;
}
{ const { x, y } = mainEst.arch; board(['e', M + x + 0.17, y, [heightsEst.archSpring, heightsEst.archTop]], (g, w, h) => { g.fillStyle = '#48507c'; g.font = `700 0.62px ${MINCHO}`; g.fillText('潮さい市場', w * 0.46, h * 0.4); g.fillStyle = '#f3f2e6'; g.font = `500 0.3px ${MINCHO}`; g.fillText('SHIOSAI ICHIBA', w * 0.7, h * 0.84); }); }

const both = (lines, opt) => {
  const t = label(lines, opt);
  t.userData.tall = label(lines, { ...opt, tall: true });
  t.userData.tall.userData.wide = t;
  return t;
};
const tags = [];
for (const u of plan.units) {
  const [x, y, w, d] = u.rect;
  const cx = wingX(u.wing) + x + w / 2, cz = y + d / 2, base = floorY(u.floor, cx), g = groups[u.floor];
  if (OPEN.includes(u.kind)) {
    const stairs = u.kind === 'stairs';
    if (!u.label || u.part) continue;
    const l = noPick(label([u.label], { fg: PAPER.sub, px: 19, rim: true }));
    const edge = stairs && y + d > plan.wings[u.wing].d - 1;
    l.position.set(stairs ? cx : cx - w * 0.22, edge ? 0.2 : stairs && u.floor === floorNumbers[0] ? CUT[1] + 0.3 : base + 0.9, edge ? y + d + 2.2 : cz);
    l.userData.floor = u.floor;
    if (edge) l.userData.frontX = cx;
    tags.push(l);
    g.add(l);
    continue;
  }
  const shop = u.kind === 'shop' ? findShop(u.shop) : null;
  const lidY = u.shop === 'crepe' ? 2.24 : CUT[u.floor], [x0, z0, x1, z1] = bounds(u, 0.05);
  const roof = box(g, x1 - x0 + 0.1, 0.16, z1 - z0 + 0.1, shop ? roofOf(shop)[0] : COLOR[u.kind].roof, wingX(u.wing) + (x0 + x1) / 2, lidY + 0.06, (z0 + z1) / 2);
  const pick = u.kind === 'staff' ? null : shop ? { shop } : { vacant: u };
  const deep = Math.max(d, ...pieces(u).map((o) => o.rect[1] + o.rect[3] - y));
  const small = deep < 2.5 && u.kind !== 'staff', aside = !small ? (deep - d) / 2 * (deep > d && d < 2.5) : isOpen(u, x + w / 2, y + d + 0.5) ? d / 2 + 2 : -d / 2 - 3.4;
  let tag;
  if (u.part) tag = null;
  else if (shop) tag = both(shop.paused ? [shop.name, '休業中'] : [shop.name], { fg: small ? PAPER.ink : roofOf(shop)[1], rim: small });
  else if (u.kind === 'vacant') tag = label([u.label, '空き区画'], {});
  else { tag = noPick(both(u.label.split(' '), { fg: PAPER.sub, px: 20 })); noPick(tag.userData.tall); }
  for (const t of [tag, tag?.userData.tall].filter(Boolean)) {
    t.userData.room = deep;
    t.position.set(w > d * 3 && w > 15 ? cx + w * 0.1 : small && t.userData.wide && aside > 0 ? cx + 4.5 : cx, small ? base + 0.3 : lidY + 0.3, cz + aside);
    t.userData.floor = u.floor;
    tags.push(t);
    g.add(t);
  }
  if (pick) for (const o of [roof, tag, tag?.userData.tall].filter(Boolean)) o.userData.pick = pick;
  if (pick && !u.part && (!shop || u === plan.units.find((o) => o.shop === u.shop))) hangSigns(pick, shop ? seatOf(shop.id) : u.label, shop ? shop.name : `${u.label} 空き区画`, shop ? plateOf(shop) : '#f6f1e4', shop ? '#fbfaf6' : '#191a1c');
}
box(groups[2], 20, 0.16, 3, '#ddd6c9', 14.6, CUT[2] + 0.06, 18);

function unitAt({ object, point, face }) {
  const id = object.userData.shop, own = id && plan.units.find((u) => u.shop === id || `${u.wing}/${u.label}` === id);
  const at = own ?? (Math.abs(face.normal.y) < 0.5 || mode === 'all' ? plan.units.filter((u) => ['shop', 'vacant'].includes(u.kind) && point.x > wingX(u.wing) + u.rect[0] - 0.3 && point.x < wingX(u.wing) + u.rect[0] + u.rect[2] + 0.3 && point.z > u.rect[1] - 0.3 && point.z < u.rect[1] + u.rect[3] + 0.3).find((u) => u.floor === (point.y > floorY(2, point.x) + 0.05 ? 2 : 1)) : null);
  return !at ? null : at.kind === 'vacant' ? { vacant: at } : { shop: findShop(at.shop) };
}

const wingTags = Object.entries(plan.wings).map(([id, wing]) => {
  const t = noPick(label([wingName(id)], { px: 36 }));
  t.userData.wing = wing;
  scene.add(t);
  return t;
});

const rings = [];
for (const f of floorNumbers) {
  for (const [x, z] of (SPOTS[f] ?? []).filter(([v]) => v > -9)) {
    const y = groundAt(f, x, z), at = new THREE.Vector3(x, y + EYE, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.45, 48), new THREE.MeshBasicMaterial({ color: '#1d3b5c' }));
    ring.add(new THREE.Mesh(new THREE.CircleGeometry(0.4, 48), new THREE.MeshBasicMaterial({ color: '#fdfbf6', transparent: true, opacity: 0.85 })));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.06, z);
    const pad = new THREE.Object3D(), ball = new THREE.Sphere(new THREE.Vector3(x, y + 0.06, z), 0.7);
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
  ...categories.map((c) => [(PAPER.floors[c] ?? PAPER.floors.default)[0], c]),
  [COLOR.paused.roof, '休業中'], [COLOR.vacant.roof, '空き区画'], [COLOR.staff.roof, '関係者のみ'],
].map(([color, name]) => `<li><i style="background:${color}"></i>${esc(name)}</li>`).join('') + '<li class="lg-note">現地の映像をもとにした模型(寸法は目安)</li>';

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.minDistance = 6;
controls.maxDistance = 260;

let frame = 0, last = 0;
function redraw() { frame ||= requestAnimationFrame(draw); }
function draw(now) {
  frame = 0;
  const dt = last ? Math.min((now - last) / 1000, 0.2) : 1 / 60;
  last = 0;
  if (mode === 'walk') {
    camera.position.lerp(goal, 1 - Math.exp(-5 * dt));
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (camera.position.distanceTo(goal) > 0.005) redraw();
    else camera.position.copy(goal);
  } else {
    const p = camera.position.clone(), t = controls.target.clone();
    controls.update();
    if (frame && p.distanceTo(camera.position) + t.distanceTo(controls.target) < 0.001) { cancelAnimationFrame(frame); frame = 0; }
  }
  if (frame) last = now;
  renderer.render(scene, camera);
}
controls.addEventListener('change', redraw);
canvas.addEventListener('webglcontextrestored', redraw);

let mode = 'all';
let floor = floorNumbers[0];
let wing = 'west';
let view = floorNumbers[0];
let yaw = 0, pitch = 0;
const goal = new THREE.Vector3();
const isPortrait = () => innerWidth < innerHeight;
let placed = null;
let ppm = 8, small = 1;

$('wings').innerHTML = Object.keys(plan.wings).map((id) => `<button type="button" data-wing="${id}">${esc(wingName(id))}</button>`).join('');
$('floors').innerHTML = floorNumbers.map((f) => `<button type="button" data-floor="${f}">${f}F</button>`).join('');

function show() {
  const walk = mode === 'walk';
  renderer.shadowMap.needsUpdate = true;
  for (const f of floorNumbers) groups[f].visible = !walk && f === view;
  knife.constant = walk ? 99 : CUT[view];
  for (const m of real.meshes) if (['asphalt', 'paving'].includes(m.userData.material) || m.userData.layer === 'props') m.visible = walk;
  for (const r of rings) r.visible = walk && r.userData.floor === floor;
  const needTall = (t) => isPortrait() && t.userData.size[0] * small > t.userData.room * ppm;
  for (const t of tags) {
    const { tall, wide } = t.userData;
    if (t.userData.frontX) t.position.x = t.userData.frontX - (innerHeight <= 500 && !isPortrait() ? 4 : 0);
    t.visible = !walk && t.userData.floor === view && (tall ? !needTall(t) : wide ? needTall(wide) : true);
  }
  for (const t of wingTags) {
    const { offsetX, w, d } = t.userData.wing;
    t.visible = !walk;
    if (isPortrait()) t.position.set(offsetX ? offsetX + w + 3 : -2.5, offsetX ? CUT[view] + 1 : 1, d / 2);
    else t.position.set(offsetX + w / 2, CUT[view] + 1, -1.5);
  }
  for (const b of $('wings').children) b.setAttribute('aria-pressed', String(b.dataset.wing === wing));
  for (const b of $('floors').children) b.setAttribute('aria-pressed', String(Number(b.dataset.floor) === (walk ? floor : view)));
}

function overview() {
  const portrait = isPortrait();
  const az = portrait ? -Math.PI / 2 : 0.3, el = portrait ? THREE.MathUtils.clamp(0.75 + (innerHeight / innerWidth - 1.8) * 0.8, 0.75, 1) : 0.85;
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = dir.clone().cross(right);
  const target = new THREE.Vector3(center.x, CUT[view] / 2, center.z);
  const tanV = Math.tan((camera.fov * Math.PI) / 360), tanH = tanV * camera.aspect;
  const top = $('legend').getBoundingClientRect().bottom + 6, bottom = $('hint').getBoundingClientRect().top - 4;
  const mx = 1 - (portrait ? 40 : 260) / innerWidth, my = portrait ? (bottom - top) / innerHeight : 1 - Math.min(300, innerHeight * 0.34) / innerHeight;
  let dist = 0;
  for (const w of Object.values(plan.wings)) for (const x of portrait ? [w.offsetX - 3.6, w.offsetX + w.w + (w.offsetX ? 4 : 0)] : [w.offsetX, w.offsetX + w.w]) for (const z of [0, w.d]) for (const y of [0, CUT[view]]) {
    const c = new THREE.Vector3(x, y, z).sub(target);
    dist = Math.max(dist, c.dot(dir) + Math.max(Math.abs(c.dot(right)) / (tanH * mx), Math.abs(c.dot(up)) / (tanV * my)));
  }
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  if (portrait) target.addScaledVector(up, (dist * tanV * (top + bottom - innerHeight)) / innerHeight);
  ppm = innerHeight / (2 * dist * tanV);
  controls.target.copy(target);
  camera.position.copy(target).addScaledVector(dir, dist);
  controls.update();
  placed = camera.position.clone();
  sizeLabels();
}

function setMode(next, toFloor, near) {
  mode = next;
  const walk = mode === 'walk';
  if (near) wing = near.wing;
  if (walk) floor = toFloor ?? floor;
  else if (toFloor) view = toFloor;
  controls.enabled = !walk;
  document.body.dataset.mode = mode;
  for (const b of $('modes').children) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  const coarse = matchMedia('(pointer: coarse)').matches, tap = coarse ? 'タップ' : 'クリック';
  $('hint').textContent = walk ? `ドラッグで見まわす　床の丸い印を${tap}で進む` : `ドラッグで回す　${coarse ? 'ピンチ' : 'ホイール'}で拡大　店舗を${tap}`;
  $('legend').hidden = walk;
  $('wings').hidden = $('walk-note').hidden = !walk;
  camera.fov = FOV[mode];
  camera.near = walk ? 0.1 : 5;
  camera.updateProjectionMatrix();
  if (!walk) { scene.fog = null; overview(); }
  sizeLabels();
  show();
  if (walk) {
    let [at, look, up = 0] = START[wing][floor];
    if (near) {
      const f = frontOf(near.shop);
      at = f.at; look = [f.look[0], f.look[2]];
      up = Math.atan2(f.look[1] - groundAt(floor, ...at) - EYE, Math.hypot(look[0] - at[0], look[1] - at[1]));
    }
    goal.set(at[0], groundAt(floor, ...at) + EYE, at[1]);
    camera.position.copy(goal);
    yaw = -Math.atan2(look[0] - at[0], at[1] - look[1]); pitch = up;
    scene.fog = new THREE.Fog(PAPER.bg, 14, 45);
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

$('modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode, mode === 'walk' ? floor : view); });
$('wings').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { wing = b.dataset.wing; setMode('walk', floor); } });
$('floors').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setMode(mode, Number(b.dataset.floor)); });

const ray = new THREE.Raycaster();
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
let down = null;
canvas.addEventListener('pointerdown', (e) => {
  if (down) { down.moved = Infinity; return; }
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
  canvas.setPointerCapture(e.pointerId);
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
canvas.addEventListener('touchend', (e) => e.preventDefault());
canvas.addEventListener('pointerup', (e) => {
  if (down?.id !== e.pointerId) return;
  const tap = down.moved < 6;
  down = null;
  if (!tap) return;
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hits = ray.intersectObjects(scene.children, true).filter((h) => shown(h.object) && (h.object.isSprite || h.point.y <= knife.constant + 0.2));
  const hit = hits.find((h) => h.object.isSprite) ?? hits[0];
  const d = hit?.object.userData, pick = d?.pick ?? (real.meshes.includes(hit?.object) ? unitAt(hit) : null);
  if (d?.at && mode === 'walk') { goal.copy(d.at); redraw(); }
  else if (pick?.shop) showShop(pick.shop);
  else if (pick?.vacant) showVacant(pick.vacant);
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  sizeLabels();
}
addEventListener('resize', () => { const was = camera.aspect < 1; resize(); if (mode === 'all' && (was !== isPortrait() || camera.position.distanceTo(placed) < 0.01)) overview(); show(); redraw(); });
resize();
setMode(location.hash === '#walk' ? 'walk' : 'all');

redraw();
