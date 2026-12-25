import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { facility, plan, categories, tenant } from '../../data.js';
import { categoryColors } from '../../colors.js';
import { THEMES, treads, underStairs } from '../../building3d.js';
import { onDemoChange } from '../../demo-state.js';
import { esc, live, placeText, hoursText, closedText, wingName, findShop } from '../../shared.js';

const $ = (id) => document.getElementById(id);

const PAPER = THEMES.paper;
const FOV = { all: 24, walk: 80 }; // 전체는 멀리서 길게 당겨 봐서 건물이 벌어져 보이지 않게, 걷기는 가게 앞이 다 들어오게 넓게
const STEP = 3.2, H = 2.8, EYE = 1.5; // 층 높이, 구획 높이, 눈높이
const floorNumbers = facility.floors.map((f) => f.floor).sort((a, b) => a - b);
const floorY = (f) => floorNumbers.indexOf(f) * STEP;
const wingX = (id) => plan.wings[id].offsetX;
const maxX = Math.max(...Object.values(plan.wings).map((w) => w.offsetX + w.w));
const maxZ = Math.max(...Object.values(plan.wings).map((w) => w.d));
const center = new THREE.Vector3(maxX / 2, 0, maxZ / 2);

const M = wingX('main');
const SPOTS = {
  1: [
    [5.5, 12.8], [13.5, 10.2], [15.7, 15.5], [2, 7], // 西館 중정·테라스
    [2.3, 18.5], [2.3, 24], [8, 24.5], [14, 24.5], [20, 24.5], [26.6, 24], [26.6, 19], [26.6, 14], // 건물 바깥을 돌아 本館으로
    [M + 4, 14.1], [M + 10, 14.1], [M + 16, 14.1], [M + 21, 17], [M + 14, 21.5], // 本館 통로와 남쪽 계단 앞
  ],
  2: [[15.7, 15.4], [15.7, 12], [15.7, 9], [10.5, 9], [5.2, 9]], // 西館 통로. 계단을 올라온 자리에서 시작한다
};
const FRONT = { umigohan: [[8, 24.5], [14, 22]], zin: [[13.5, 10.2], [16.9, 11], [16.9, 12]], fuwafuwa: [[M + 10, 14.1], [M + 13.5, 12.2]], gotetsu: [[M + 10, 14.1], [M + 6, 16.1]] };
const START_LOOK = { 1: [15, 6], 2: [15.2, 6] }; // 처음 설 때 바라보는 곳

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

const words = [...plan.units.map((u) => findShop(u.shop)?.name ?? u.label), ...Object.keys(plan.wings).map(wingName)].join('');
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
function label(lines, { fg = PAPER.ink, px = 28, tall = false }) {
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
const noPick = (o) => { o.raycast = () => {}; return o; }; // 누를 수 없는 이름표가 뒤의 점포를 가리지 않게

for (const f of floorNumbers) {
  for (const [id, wing] of Object.entries(plan.wings)) {
    const units = plan.units.filter((u) => u.wing === id && u.floor === f);
    if (!units.length) continue;
    const rects = f === floorNumbers[0] ? [[0, 0, wing.w, wing.d], ...units.map((u) => u.rect).filter((r) => r[0] < 0)] : units.filter((u) => u.kind !== 'stairs').map((u) => u.rect);
    for (const [x, y, w, d] of rects) box(groups[f], w, 0.2, d, PAPER.plate, wing.offsetX + x + w / 2, floorY(f) - 0.1, y + d / 2);
  }
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: '#f0ece2' }));
ground.rotation.x = -Math.PI / 2;
ground.position.set(center.x, -0.21, center.z);
ground.receiveShadow = true;
scene.add(ground);

const COLOR = {
  shop: { body: PAPER.wall },
  paused: { body: '#efebe1', roof: PAPER.paused[0] },
  vacant: { body: PAPER.wall, roof: '#e9e0cc' },
  staff: { body: '#dedad0', roof: PAPER.staff },
};
const roofOf = (s) => (s.paused ? PAPER.paused : PAPER.floors[s.category] ?? PAPER.floors.default); // [지붕, 그 위의 글자]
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
function wallSpan(u, i, at, out) {
  const b = bounds(u), front = at + out * 0.05; // 벽 바로 앞
  let from = b[i], to = b[i + 2];
  for (const o of pieces(u).map((p) => bounds(p))) {
    if (o[1 - i] > front || o[3 - i] < front || o[i] > to - EPS || o[i + 2] < from + EPS) continue; // 이 벽을 가리지 않는다
    if (o[i] > from + EPS) to = o[i]; else from = o[i + 2];
  }
  return [from, to];
}
const steps = plan.units.filter((u) => u.kind === 'stairs' && u.floor === floorNumbers[0]).flatMap((u) => treads(plan, u).filter((s) => !s.top).map((s) => ({ ...s, wing: u.wing })));
function openSides(u) {
  const [x0, y0, x1, y1] = bounds(u);
  return [
    { i: 0, at: y1, out: 1, rot: 0 }, // 남
    { i: 0, at: y0, out: -1, rot: Math.PI }, // 북
    { i: 1, at: x1, out: 1, rot: Math.PI / 2 }, // 동
    { i: 1, at: x0, out: -1, rot: -Math.PI / 2 }, // 서
  ].map(({ i, at, out, rot }) => {
    let [from, to] = wallSpan(u, i, at, out);
    const free = (v) => isOpen(u, ...(i ? [at + out * (IN + 0.3), v] : [v, at + out * (IN + 0.3)]));
    while (to - from > 0.5 && !free(from + 0.05)) from += 0.05;
    while (to - from > 0.5 && !free(to - 0.05)) to -= 0.05;
    const len = to - from;
    const point = (t, gap) => (i ? [at + out * gap, from + len * t] : [from + len * t, at + out * gap]);
    const clear = (v) => { const [px, py] = i ? [at + out * (IN + 0.3), v] : [v, at + out * (IN + 0.3)]; return isOpen(u, px, py) && !(u.floor === floorNumbers[0] && steps.some((s) => s.wing === u.wing && s.h > 0.55 && px > s.rect[0] && px < s.rect[2] && py > s.rect[1] && py < s.rect[3])); };
    let run = null, best = [from, from];
    for (let v = from + 0.025; v < to; v += 0.05) {
      if (!clear(v)) { run = null; continue; }
      run ??= v;
      if (v - run > best[1] - best[0]) best = [run, v];
    }
    const mid = (best[0] + best[1]) / 2, room = best[1] - best[0];
    const sign = { x: rot === Math.PI || rot === Math.PI / 2 ? to - mid : mid - from, room }; // 북쪽·동쪽 벽은 밖에서 보면 좌우가 뒤집힌다
    return { len, rot, sign, pos: point(0.5, 0.01), at: (t) => point(t, IN + 0.3) }; // 간판 판은 벽에서 1cm 띄운다
  }).filter((s) => s.len > 0.5 && [0.1, 0.3, 0.5, 0.7, 0.9].filter((t) => isOpen(u, ...s.at(t))).length >= 2);
}
const LIT = ['#f3ecde', '#e6dcc6'], DARK = ['#cdd3d4', '#aab2b4']; // 유리 색: 불 켜진 가게, 빈 구획
function facade(W, sign, { name, note, plate, fg = '#fbfaf6', shut, glass }) {
  const k = Math.min(160, 4096 / W); // 1m 당 px
  const c = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  const g = c.getContext('2d');
  g.scale(k, k); // 아래는 전부 m 단위
  g.fillStyle = '#f1ede3'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8f897c'; g.fillRect(0, H - 0.12, W, 0.12); // 걸레받이
  const n = Math.max(1, Math.round((W - 0.4) / 1.3)), pw = (W - 0.4) / n; // 창 한 칸의 폭
  for (let i = 0; i < n && (shut || glass); i++) {
    const x = 0.2 + i * pw;
    g.fillStyle = '#756e60'; g.fillRect(x, 0.95, pw, H - 1.07);
    if (shut) {
      g.fillStyle = '#b4b1a9'; g.fillRect(x + 0.04, 0.99, pw - 0.08, H - 1.11);
      g.fillStyle = '#9d9a92';
      for (let y = 1.07; y < H - 0.14; y += 0.1) g.fillRect(x + 0.04, y, pw - 0.08, 0.015);
    } else {
      const lit = g.createLinearGradient(0, 0.95, 0, H);
      lit.addColorStop(0, glass[0]); lit.addColorStop(1, glass[1]);
      g.fillStyle = lit; g.fillRect(x + 0.03, 0.98, pw - 0.06, H - 1.13);
      const inner = g.createLinearGradient(0, 0.98, 0, H - 0.15);
      inner.addColorStop(0, 'rgb(84 74 58 / .22)'); inner.addColorStop(0.22, 'rgb(84 74 58 / 0)'); inner.addColorStop(0.74, 'rgb(84 74 58 / 0)'); inner.addColorStop(0.75, 'rgb(84 74 58 / .1)'); inner.addColorStop(1, 'rgb(84 74 58 / .16)');
      g.fillStyle = inner; g.fillRect(x + 0.03, 0.98, pw - 0.06, H - 1.13);
    }
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (plate) { g.fillStyle = plate; g.fillRect(0, 0.2, W, 0.6); }
  const { x } = sign, room = sign.room - 0.3;
  if (name && room > 0.3) {
    g.fillStyle = fg; g.font = '500 0.36px "Shippori Mincho", "Yu Mincho", serif'; g.fillText(name, x, 0.51, room);
    if (note) {
      const nw = Math.min(1.5, room);
      g.fillStyle = '#fbfaf6'; g.fillRect(x - nw / 2, 1.35, nw, 0.42);
      g.fillStyle = '#191a1c'; g.font = '500 0.22px "Zen Kaku Gothic New", "Yu Gothic", sans-serif'; g.fillText(note, x, 1.57, nw - 0.1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t }));
}

const both = (lines, opt) => {
  const t = label(lines, opt);
  t.userData.tall = label(lines, { ...opt, tall: true });
  t.userData.tall.userData.wide = t;
  return t;
};
const tags = []; // 전체 화면에서만 보이는 구획 이름표
for (const u of plan.units) {
  const [x, y, w, d] = u.rect;
  const cx = wingX(u.wing) + x + w / 2, cz = y + d / 2, base = floorY(u.floor), g = groups[u.floor];
  if (OPEN.includes(u.kind)) {
    const stairs = u.kind === 'stairs';
    if (stairs) {
      const lower = u.floor === floorNumbers[0], mine = treads(plan, u), below = lower ? [] : steps.filter((s) => s.wing === u.wing).map((s) => s.rect.join());
      mine.forEach(({ rect: [a, b, c, e], h, top }, i) => {
        if (lower ? top : below.includes([a, b, c, e].join())) return;
        const y1 = floorY(floorNumbers[0]) + STEP * h, t = lower ? STEP * h : 0.2;
        const side = lower || u.up === 'turn' ? 0 : 0.3; // 밑에 있는 구획의 간판 앞으로 튀어나오지 않게
        box(g, c - a, t, e - b - side, i % 2 ? '#e6dfd0' : '#dbd3c2', wingX(u.wing) + (a + c) / 2, y1 - t / 2, (b + e) / 2);
      });
    } else box(g, w, 0.04, d, PAPER.court, cx, base + 0.02, cz);
    if (!u.label || u.part) continue;
    const l = noPick(label([u.label], { fg: PAPER.sub, px: 19 }));
    const edge = stairs && y + d > plan.wings[u.wing].d - 1; // 건물 남쪽 끝의 계단은 가게 간판을 피해 앞쪽 바닥에 쓴다
    l.position.set(stairs ? cx : cx - w * 0.22, edge ? 0.2 : base + (stairs && u.floor === floorNumbers[0] ? STEP + 0.4 : 0.9), edge ? y + d + 2.2 : cz); // 중정 글자는 동쪽에 쓰는 クレープ 의 이름을 피한다
    l.userData.floor = u.floor;
    if (edge) l.userData.frontX = cx;
    tags.push(l);
    g.add(l);
    continue;
  }
  const shop = u.kind === 'shop' ? findShop(u.shop) : null;
  const c = shop ? (shop.paused ? COLOR.paused : COLOR.shop) : COLOR[u.kind];
  const [x0, z0, x1, z1] = bounds(u, 0.05), bx = wingX(u.wing) + (x0 + x1) / 2, bz = (z0 + z1) / 2;
  const under = underStairs(plan, u), tall = under ? STEP / 2 : H; // 계단 밑 구획은 천장이 낮다(앞면 그림은 그대로 세워 계단 옆을 가린다)
  const body = box(g, x1 - x0, tall, z1 - z0, c.body, bx, base + tall / 2, bz);
  const roof = box(g, x1 - x0 + 0.1, 0.14, z1 - z0 + 0.1, shop ? roofOf(shop)[0] : c.roof, bx, base + tall + 0.07, bz);
  const deep = Math.max(d, ...pieces(u).map((o) => o.rect[1] + o.rect[3] - y)); // 남쪽에 붙은 조각까지의 깊이
  const small = deep < 2.5 && u.kind !== 'staff', aside = !small ? (deep - d) / 2 * (deep > d && d < 2.5) : isOpen(u, x + w / 2, y + d + 0.5) ? d / 2 + 2 : -d / 2 - 3.4;
  let tag; // ㄱ자 구획의 이름표는 본체에만 단다
  if (u.part) tag = null;
  else if (shop) tag = both(shop.paused ? [shop.name, '休業中'] : [shop.name], { fg: small ? PAPER.ink : roofOf(shop)[1] });
  else if (u.kind === 'vacant') tag = label([u.label, '空き区画'], {});
  else { tag = noPick(both(u.label.split(' '), { fg: PAPER.sub, px: 20 })); noPick(tag.userData.tall); }
  for (const t of [tag, tag?.userData.tall].filter(Boolean)) {
    t.userData.room = deep;
    t.position.set(w > d * 3 && w > 15 ? cx + w * 0.1 : small && t.userData.wide && aside > 0 ? cx + 4.5 : cx, small ? base + 0.3 : base + H + 0.2, cz + aside);
    t.userData.floor = u.floor;
    tags.push(t);
    g.add(t);
  }
  const look = shop ? { name: shop.name, plate: plateOf(shop), shut: shop.paused, glass: LIT, note: shop.paused ? '休業中' : '' }
    : u.kind === 'vacant' ? { name: u.label, fg: '#191a1c', glass: DARK, note: '空き区画' } : { name: u.label, fg: '#6b6a64', note: '関係者のみ' };
  const fronts = openSides(u).filter((s) => !under || s.rot >= 0).map((s) => {
    const m = facade(s.len, s.sign, u.part ? { ...look, name: '' } : look); // 간판 글자도 본체에만 쓴다
    m.position.set(wingX(u.wing) + s.pos[0], base + H / 2, s.pos[1]);
    m.rotation.y = s.rot;
    g.add(m);
    return m;
  });
  if (u.kind !== 'staff') for (const o of [body, roof, ...(tag ? [tag, tag.userData.tall].filter(Boolean) : []), ...fronts]) o.userData.pick = shop ? { shop } : { vacant: u };
}

for (const u of plan.units) if (u.kind === 'passage') {
  const [x, y, w, d] = u.rect, top = floorY(u.floor) + 1, X = wingX(u.wing), g = groups[u.floor];
  const on = (px, py) => plan.units.some((o) => o.wing === u.wing && o.floor === u.floor && px > o.rect[0] && px < o.rect[0] + o.rect[2] && py > o.rect[1] && py < o.rect[1] + o.rect[3]);
  for (const [i, at, out] of [[0, y, -1], [0, y + d, 1], [1, x, -1], [1, x + w, 1]]) {
    const from = i ? y : x, len = i ? d : w, cut = 0.05;
    const free = (v) => !on(...(i ? [at + out * 0.2, v] : [v, at + out * 0.2]));
    let run = null;
    for (let v = from; v <= from + len + cut; v += cut) {
      if (v < from + len - 0.001 && free(v + cut / 2)) { run ??= v; continue; }
      if (run === null) continue;
      const a = run, b = Math.min(v, from + len), n = Math.max(1, Math.round(b - a)), q = at - out * 0.05;
      run = null;
      if (b - a < 0.3) continue;
      if (i) box(g, 0.06, 0.06, b - a, '#8a8375', X + q, top, (a + b) / 2); else box(g, b - a, 0.06, 0.06, '#8a8375', X + (a + b) / 2, top, q);
      for (let j = 0; j <= n; j++) { const p = a + ((b - a) * j) / n; box(g, 0.03, 1, 0.03, '#8a8375', X + (i ? q : p), top - 0.5, i ? p : q); }
    }
  }
}

const wingTags = Object.entries(plan.wings).map(([id, wing]) => {
  const t = noPick(label([wingName(id)], { px: 36 }));
  t.userData.wing = wing;
  scene.add(t);
  return t;
});

const rings = [];
for (const f of floorNumbers) {
  for (const [x, z] of SPOTS[f] ?? []) {
    const at = new THREE.Vector3(x, floorY(f) + EYE, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.45, 48), new THREE.MeshBasicMaterial({ color: '#1d3b5c' }));
    ring.add(new THREE.Mesh(new THREE.CircleGeometry(0.4, 48), new THREE.MeshBasicMaterial({ color: '#fdfbf6', transparent: true, opacity: 0.85 })));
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
  ...categories.map((c) => [(PAPER.floors[c] ?? PAPER.floors.default)[0], c]),
  [COLOR.paused.roof, '休業中'], [COLOR.vacant.roof, '空き区画'], [COLOR.staff.roof, '関係者のみ'],
].map(([color, name]) => `<li><i style="background:${color}"></i>${esc(name)}</li>`).join('') + '<li class="lg-note">配置は店舗配置図をもとにした目安です</li>';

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
let placed = null; // overview 가 놓은 카메라 자리. 그대로면 손님이 아직 돌리지 않은 것이다
let ppm = 8, small = 1; // 전체 화면에서 1m 의 크기(px)는 overview 가, 이름표의 배율은 sizeLabels 가 정한다

$('floors').innerHTML = floorNumbers.map((f) => `<button type="button" data-floor="${f}">${f}F</button>`).join('');

function show() {
  const walk = mode === 'walk';
  renderer.shadowMap.needsUpdate = true;
  for (const f of floorNumbers) groups[f].visible = walk || f <= view;
  for (const r of rings) r.visible = walk && r.userData.floor === floor;
  const needTall = (t) => isPortrait() && t.userData.size[0] * small > t.userData.room * ppm;
  for (const t of tags) {
    const { tall, wide } = t.userData;
    if (t.userData.frontX) t.position.x = t.userData.frontX - (innerHeight <= 500 && !isPortrait() ? 4 : 0); // 눕힌 스마트폰에서는 옆 점포 이름이 길게 나온다
    t.visible = !walk && t.userData.floor === view && (tall ? !needTall(t) : wide ? needTall(wide) : true);
  }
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
  const az = portrait ? -Math.PI / 2 : 0.3, el = portrait ? THREE.MathUtils.clamp(0.75 + (innerHeight / innerWidth - 1.8) * 0.8, 0.75, 1) : 0.85; // 키가 작은 화면은 더 눕혀서 건물을 넓게 쓴다
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = dir.clone().cross(right);
  const target = new THREE.Vector3(center.x, floorY(view) / 2 + 1, center.z);
  const tanV = Math.tan((camera.fov * Math.PI) / 360), tanH = tanV * camera.aspect;
  const top = $('legend').getBoundingClientRect().bottom + 6, bottom = $('hint').getBoundingClientRect().top - 4;
  const mx = 1 - (portrait ? 40 : 260) / innerWidth, my = portrait ? (bottom - top) / innerHeight : 1 - Math.min(300, innerHeight * 0.34) / innerHeight;
  let dist = 0;
  for (const w of Object.values(plan.wings)) for (const x of portrait ? [w.offsetX - 3.6, w.offsetX + w.w + (w.offsetX ? 4 : 0)] : [w.offsetX, w.offsetX + w.w]) for (const z of [0, w.d]) for (const y of [0, floorY(view) + H]) {
    const c = new THREE.Vector3(x, y, z).sub(target);
    dist = Math.max(dist, c.dot(dir) + Math.max(Math.abs(c.dot(right)) / (tanH * mx), Math.abs(c.dot(up)) / (tanV * my)));
  }
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  if (portrait) target.addScaledVector(up, (dist * tanV * (top + bottom - innerHeight)) / innerHeight); // 비어 있는 자리의 가운데로 옮긴다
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
  if (walk) floor = toFloor ?? floor;
  else if (toFloor) view = toFloor;
  controls.enabled = !walk;
  document.body.dataset.mode = mode;
  for (const b of $('modes').children) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  const coarse = matchMedia('(pointer: coarse)').matches, tap = coarse ? 'タップ' : 'クリック';
  $('hint').textContent = walk ? `ドラッグで見まわす　床の丸い印を${tap}で進む` : `ドラッグで回す　${coarse ? 'ピンチ' : 'ホイール'}で拡大　店舗を${tap}`;
  $('legend').hidden = walk;
  camera.fov = FOV[mode];
  camera.near = walk ? 0.1 : 5; // 멀리서 볼 때 얇은 판끼리 어른거리지 않게
  camera.updateProjectionMatrix();
  if (!walk) { scene.fog = null; overview(); }
  sizeLabels();
  show();
  if (walk) {
    const spots = rings.filter((r) => r.userData.floor === floor).map((r) => r.userData.at);
    let look = START_LOOK[floor], at = spots[0];
    if (FRONT[near?.shop]) {
      const [[x, z], to, tall = to] = FRONT[near.shop];
      at = spots.find((p) => p.x === x && p.z === z);
      look = camera.aspect < 1 ? tall : to; // 세로 화면은 좌우가 좁아 간판 한가운데를 본다
    } else if (near) {
      const [x, y, w, d] = near.rect, x0 = wingX(near.wing) + x;
      const gap = (p) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x0 - w), Math.max(y - p.z, 0, p.z - y - d));
      at = spots.reduce((a, b) => (Math.abs(gap(b) - 4) < Math.abs(gap(a) - 4) ? b : a));
      look = [x0 + w / 2, y + d / 2];
    }
    goal.copy(at);
    camera.position.copy(goal);
    yaw = -Math.atan2(look[0] - at.x, at.z - look[1]); pitch = 0;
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
addEventListener('resize', () => { const was = camera.aspect < 1; resize(); if (mode === 'all' && (was !== isPortrait() || camera.position.distanceTo(placed) < 0.01)) overview(); show(); redraw(); }); // 화면을 돌리거나, 돌려 보기 전에 창 크기가 바뀌면 다시 맞춘다
resize();
setMode(location.hash === '#walk' ? 'walk' : 'all');

redraw();
