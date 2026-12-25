import * as THREE from './vendor/three/three.module.min.js';

const WALL = 1.25, WALL_LOW = 0.5; // 벽 높이(m): 점포, 빈 구획. 안쪽 바닥이 보이게 눈높이 아래에서 잘랐다
const SLAB = 0.22; // 바닥판 두께
const WALL_UNDER = 0.7; // 계단 밑 구획의 벽
const RISE = WALL + SLAB; // 2층이 1층 위에 얹힐 때의 높이
const MARGIN = { side: 1.5, front: 2.9 }; // 건물 둘레의 받침 여백. 앞쪽에는 건물 이름을 쓴다
const EDGE = 0.35; // 바닥판이 벽보다 나온 길이

const MATERIAL = {
  wallT: 0.24, baseT: 0.9,             // 벽·받침 두께(m)
  hatch: [1.1, 0.02, 0.17],            // 빈 구획의 빗금: 간격(m), 굵기(간격에 대한 비), 농도
  joint: 1,                            // 중정 줄눈·테라스 널의 진하기(1 이 기본, 0 이면 민무늬)
  light: [0.6, 0.36, 0.05],            // 벽·옆면의 밝기: 바탕, 해를 받는 쪽, 위를 보는 면
  depth: [0.62, 0.62],                 // 그늘이 shade 색으로 가라앉는 정도: 옆면, 바닥(벽이 드리운 내부 그림자)
  glow: 0,                             // 켜진 구획의 안쪽 벽이 바닥 빛을 되받는 세기(0 은 없음, 1 이 가장 밝다)
  props: true,                         // 사람·테라스 자리
};

export const THEMES = {
  paper: {
    bg: '#f3f0e8', base: '#e9e4d7', plate: '#f8f5ee', wall: '#fdfbf6', staff: '#cbc6ba', court: '#e3dac5', stairs: '#efe9db', figure: '#fbf7ee',
    floors: { 食事: ['#46657f', '#ffffff'], スイーツ: ['#c9b38f', '#191a1c'], 体験: ['#a9654f', '#ffffff'], default: ['#8e8a80', '#ffffff'] },
    paused: ['#a8a499', '#191a1c'], vacant: ['#f1ebdd', '#191a1c'], quiet: ['#e4dfd2', '#6b6a64'], offer: ['#a9654f', '#ffffff'],
    hot: null, rim: '#191a1c', shade: '#574c3c', shadow: 0.34, line: '#8b8473',
    dim: 0.62, mute: 0.35, ink: '#191a1c', sub: '#514c43', font: '"Zen Kaku Gothic New", "Yu Gothic", sans-serif', wingFont: '"Shippori Mincho", "Yu Mincho", serif', numFont: 'italic 500 1.55em/1 "Cormorant Garamond", "Times New Roman", serif',
    azimuth: 31, elevation: 45,
  },
  night: {
    bg: '#0b1620', base: '#142634', plate: '#22394a', wall: '#5f7b89', staff: '#2f4656', court: '#1a3a45', stairs: '#3a5363', figure: '#8fa5b1',
    floors: { default: ['#e4e0d6', '#0b1620'] },
    paused: ['#5a6f7c', '#f1eee6'], vacant: ['#2b4454', '#f1eee6'], quiet: ['#3a4f5d', '#c3cfd6'], offer: ['#f1eee6', '#0b1620'],
    hot: ['#c9603f', '#0b1620'], rim: '#d98a6f', shade: '#02080d', shadow: 0.6, line: '#6f8794',
    dim: 0.33, mute: 0.16, ink: '#f1eee6', sub: '#b4c3cc', font: '"Zen Kaku Gothic New", "Yu Gothic", sans-serif', wingFont: null, numFont: '400 1.6em/1 "Instrument Serif", "Times New Roman", serif',
    azimuth: -28, elevation: 46,
  },
  white: {
    bg: '#ffffff', base: '#e2e8ec', plate: '#f8fafa', wall: '#ffffff', staff: '#c9d1d6', court: '#e9e5db', stairs: '#edf0f1', figure: '#ffffff',
    floors: { default: ['#cfdfec', '#14181c'] },
    paused: ['#dfe2e4', '#3f484f'], vacant: ['#f6f3ea', '#14181c'], quiet: ['#e6eaec', '#5c6670'], offer: ['#1f4e8c', '#ffffff'],
    hot: ['#1f4e8c', '#ffffff'], rim: '#1f4e8c', shade: '#3c5263', shadow: 0.3, line: '#8b99a3',
    dim: 0.3, mute: 0.35, ink: '#14181c', sub: '#4d5861', font: '"IBM Plex Sans JP", "Yu Gothic", sans-serif', wingFont: null, numFont: '700 1.05em/1 "IBM Plex Sans JP", sans-serif',
    azimuth: -20, elevation: 54,
  },
};

export function treads(plan, u, n = 12) {
  const [x, y, w, d] = (plan.units.find((o) => o.kind === 'stairs' && o.wing === u.wing && o.floor > u.floor && o.up === u.up) ?? u).rect;
  const row = (count, at) => Array.from({ length: count }, (_, i) => at(i));
  const all = u.up === 'turn'
    ? [ // 동쪽 줄로 남쪽까지 반 층 오르고, 참에서 돌아 서쪽 줄로 올라온다
      ...row(n / 2, (i) => ({ rect: [x + w / 2, y + d * (0.31 + (0.38 * i) / (n / 2)), x + w, y + d * (0.31 + (0.38 * (i + 1)) / (n / 2))], h: (i + 1) / n })),
      { rect: [x, y + d * 0.69, x + w, y + d], h: 0.5 },
      ...row(n / 2, (i) => ({ rect: [x, y + d * (0.69 - (0.38 * (i + 1)) / (n / 2)), x + w / 2, y + d * (0.69 - (0.38 * i) / (n / 2))], h: 0.5 + (i + 1) / n })),
      { rect: [x, y, x + w, y + d * 0.31], h: 1, top: true },
    ]
    : row(n, (i) => { const k = u.up === 'west' ? n - 1 - i : i; return { rect: [x + (w * k) / n, y, x + (w * (k + 1)) / n, y + d], h: (i + 1) / n }; });
  const [a, b, c, e] = u.rect;
  return all.filter(({ rect: r }) => r[0] > a - 0.01 && r[1] > b - 0.01 && r[2] < a + c + 0.01 && r[3] < b + e + 0.01);
}
export const underStairs = (plan, u) => plan.units.some((o) => o.kind === 'stairs' && o.wing === u.wing && o.floor === u.floor + 1
  && o.rect[0] < u.rect[0] + u.rect[2] && o.rect[0] + o.rect[2] > u.rect[0] && o.rect[1] < u.rect[1] + u.rect[3] && o.rect[1] + o.rect[3] > u.rect[1]);

const uniq = (list) => [...new Set(list.map((n) => Math.round(n * 1000) / 1000))].sort((a, b) => a - b);
const within = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
function cells(rects, cuts = []) {
  const all = [...rects, ...cuts];
  const xs = uniq(all.flatMap((r) => [r[0], r[2]])), ys = uniq(all.flatMap((r) => [r[1], r[3]]));
  const full = (i, j) => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2;
    return rects.some((r) => within(r, x, y)) && !cuts.some((r) => within(r, x, y));
  };
  const out = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) if (full(i, j)) out.push({ i, j, rect: [xs[i], ys[j], xs[i + 1], ys[j + 1]] });
  return { full, list: out };
}
function loops(rects, cuts) {
  const { full, list } = cells(rects, cuts);
  const from = new Map();
  const add = (a, b) => { const k = a.join(); from.set(k, [...(from.get(k) ?? []), { a, b }]); };
  for (const { i, j, rect: [x0, y0, x1, y1] } of list) {
    if (!full(i, j - 1)) add([x0, y0], [x1, y0]);
    if (!full(i + 1, j)) add([x1, y0], [x1, y1]);
    if (!full(i, j + 1)) add([x1, y1], [x0, y1]);
    if (!full(i - 1, j)) add([x0, y1], [x0, y0]);
  }
  const out = [];
  for (const start of from.values()) while (start.length) {
    const pts = [];
    let e = start.pop();
    const home = e.a.join();
    for (;;) {
      pts.push(e.a);
      if (e.b.join() === home) break;
      const next = from.get(e.b.join());
      const turn = [Math.sign(e.a[1] - e.b[1]), Math.sign(e.b[0] - e.a[0])]; // 모서리만 맞닿은 두 칸은 자기 칸 쪽으로 돈다
      const k = next.findIndex((n) => Math.sign(n.b[0] - n.a[0]) === turn[0] && Math.sign(n.b[1] - n.a[1]) === turn[1]);
      [e] = next.splice(Math.max(k, 0), 1);
    }
    out.push(pts.filter((p, n) => { const a = pts.at(n - 1), b = pts[(n + 1) % pts.length]; return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]); }));
  }
  return out;
}
const area = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const holds = (pts, [x, y]) => pts.reduce((c, p, i) => { const q = pts[(i + 1) % pts.length]; return (p[1] > y) !== (q[1] > y) && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0] ? !c : c; }, false);
function shapes(rects, cuts) {
  const all = loops(rects, cuts), vec = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, -y));
  return all.filter((l) => area(l) > 0).map((outer) => {
    const s = new THREE.Shape(vec(outer));
    s.holes = all.filter((l) => area(l) < 0 && holds(outer, [l[0][0] + 1e-4, l[0][1] + 1e-4])).map((l) => new THREE.Path(vec(l)));
    return s;
  });
}
const grow = ([x0, y0, x1, y1], m) => [x0 - m, y0 - m, x1 + m, y1 + m];

function block(rects, h, y = 0, cuts = [], bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shapes(rects, cuts), { depth: h - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 1 });
  return g.translate(0, 0, bevel).rotateX(-Math.PI / 2).translate(0, y, 0);
}
const sheet = (rects, y) => new THREE.ShapeGeometry(shapes(rects)).rotateX(-Math.PI / 2).translate(0, y, 0);
function merge(list) {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const data = new Float32Array(flat.reduce((n, g) => n + g.attributes[name].array.length, 0));
    let at = 0;
    for (const g of flat) { data.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(data, 3));
  }
  return out;
}

const raw = (css) => new THREE.Color().setStyle(css, THREE.LinearSRGBColorSpace);
const VERT = `
varying vec3 vN; varying vec3 vP; varying float vH;
void main() { vN = normal; vH = position.y; vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = `
uniform vec3 uColor, uBg, uShade, uSun, uHatch, uLight; uniform vec2 uDepth; uniform float uDim, uAlpha, uPat, uGround, uJoint, uGlow; uniform sampler2D uMap; uniform vec4 uBox;
varying vec3 vN; varying vec3 vP; varying float vH;
float line(float v, float w) { float f = fwidth(v); return 1.0 - smoothstep(w, w + f * 1.4, abs(fract(v - 0.5) - 0.5)); }
void main() {
  vec3 n = normalize(vN);
  vec2 uv = vec2((vP.x - uBox.x) / uBox.z, 1.0 - (vP.z - uBox.y) / uBox.w);
  if (uGround > 0.0) {
    vec2 m = min(uv, 1.0 - uv) * uBox.zw;                          // 그림 가장자리에서 그림자가 잘려 보이지 않게 옅어진다
    float s = max(0.0, 1.0 - texture2D(uMap, uv).r - 0.05) * smoothstep(0.0, 4.0, min(m.x, m.y));
    gl_FragColor = vec4(uShade, clamp(s * uGround, 0.0, 1.0) * uAlpha);
    return;
  }
  if (uPat > 3.5) {                                                // 켜진 구획의 안쪽 벽: 바닥에서 올라온 빛이 위로 갈수록 옅어진다
    gl_FragColor = vec4(mix(uColor, uBg, uDim), uAlpha * uGlow * mix(1.0, 0.25, smoothstep(0.0, 1.25, vH)));
    return;
  }
  float side = uLight.x + uLight.y * max(dot(n, uSun), 0.0) + uLight.z * n.y;
  side *= mix(0.86, 1.0, smoothstep(0.0, 1.1, vH));              // 바닥에 닿는 곳은 조금 어둡다
  float flatTop = smoothstep(0.90, 0.99, n.y);
  float light = uPat >= 0.0 ? texture2D(uMap, uv).r : 1.0;        // 바닥은 구워 둔 그림자를 읽는다
  float shade = mix(side, light, flatTop);
  vec3 c = uColor;
  if (uPat > 0.5 && uPat < 1.5) c *= 1.0 - 0.075 * uJoint * max(line(vP.x / 1.2, 0.012), line(vP.z / 1.2, 0.012));  // 중정: 판석 줄눈
  if (uPat > 1.5 && uPat < 2.5) c = mix(c, uShade, uHatch.z * line((vP.x + vP.z) / uHatch.x, uHatch.y));  // 빈 구획: 빗금
  if (uPat > 2.5) c *= 1.0 - 0.085 * uJoint * line(vP.x / 0.4, 0.03);                                           // 테라스: 널
  c = mix(mix(c, uShade, mix(uDepth.x, uDepth.y, flatTop)), c, shade);
  gl_FragColor = vec4(mix(c, uBg, uDim), uAlpha);
}`;

const STYLE = `
.b3d{position:relative;overflow-x:clip;touch-action:pan-y pinch-zoom;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.b3d.is-hot{cursor:pointer}.b3d.is-drag{cursor:grabbing}
.b3d canvas,.b3d>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.b3d>svg{pointer-events:none;overflow:visible}
.b3d svg line{stroke:var(--b3-ink);stroke-width:1;opacity:.55}.b3d svg circle{fill:var(--b3-ink)}
.b3d-t{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;font:500 13px/1.35 var(--b3-font);letter-spacing:.02em;color:var(--b3-ink);text-align:center;white-space:nowrap;will-change:transform;transition:opacity .25s,color .2s}
.b3d-t[hidden]{display:block;visibility:hidden;opacity:0;pointer-events:none}
span.b3d-t{pointer-events:none;color:var(--b3-sub);font-size:12px}
button.b3d-t{cursor:pointer;font-weight:700;border-radius:2px}
button.b3d-t::after{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%)}
button.b3d-t:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.b3d-t small{display:block;font-size:11px;font-weight:500;line-height:1.4;opacity:.86}
.b3d-t .n{display:block;font:var(--b3-num)}
.b3d-t.out{color:var(--b3-ink)!important}
span.b3d-t.wing{font:600 15px/1 var(--b3-wing);letter-spacing:.14em;color:var(--b3-ink)}
span.b3d-t.fl{font:var(--b3-num);font-size:30px;color:var(--b3-ink)}
span.b3d-t.b3d-chip{padding:4px 8px;border-radius:2px;font-size:12px!important;font-weight:600;transition:none}
.b3d-home{position:absolute;right:0;bottom:0;min-height:44px;padding:0 14px;border:0;background:none;color:var(--b3-ink);font:500 12px/1 var(--b3-font);letter-spacing:.06em;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px;cursor:pointer;transition:opacity .25s}
.b3d-home[hidden]{display:block;visibility:hidden;opacity:0}
.b3d.narrow .b3d-t{font-size:12px}.b3d.narrow span.b3d-t{font-size:11px}.b3d.narrow .b3d-t small{font-size:10.5px}
.b3d.narrow span.b3d-t.wing{font-size:13px}.b3d.narrow span.b3d-t.fl{font-size:24px}
@media (prefers-reduced-motion:reduce){.b3d-t,.b3d-home{transition:none}}`;

const breakName = (s) => { const m = /^(\S+)\s+(.+)$/.exec(s) ?? /^(.*?[\u3040-\u309f\u4e00-\u9fff])([\u30a0-\u30ff].*)$/.exec(s); return m ? [m[1], m[2]] : null; };

export function mountBuilding3d(host, opts) {
  const { plan, shops, wingNames = {}, labels: labelMode = 'number', numberOf = (s) => String(shops.indexOf(s) + 1), stack = true, vacantOnly = false, focusable = true,
    onPick, onHover, onFloor, onLost, onLabels, ariaLabel = '館内の立体図', resetLabel = '向きを戻す' } = opts;
  const custom = typeof opts.theme === 'object' ? opts.theme : { preset: opts.theme }, preset = THEMES[custom.preset ?? 'paper'];
  const theme = { ...MATERIAL, ...preset, ...custom, floors: { ...preset.floors, ...custom.floors } };
  const T = theme.wallT, BASE = theme.baseT;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wings = Object.entries(plan.wings).map(([id, w]) => ({ id, rect: [w.offsetX, 0, w.offsetX + w.w, w.d] }));
  const floors = [...new Set(plan.units.map((u) => u.floor))].sort((a, b) => a - b);
  const maxX = Math.max(...wings.map((w) => w.rect[2])), maxZ = Math.max(...wings.map((w) => w.rect[3]));
  const foot = [-MARGIN.side, -MARGIN.side, maxX + MARGIN.side, maxZ + MARGIN.front];
  const mapBox = grow(foot, 5); // 그림자를 굽는 범위
  const shopOf = (id) => shops.find((s) => s.id === id);

  const units = [];
  for (const u of plan.units) {
    const [x, y, w, d] = u.rect, ox = plan.wings[u.wing].offsetX, rect = [ox + x, y, ox + x + w, y + d];
    if (u.part) { units.at(-1).rects.push(rect); continue; }
    const shop = u.kind === 'shop' ? shopOf(u.shop) ?? null : null;
    units.push({ id: shop?.id ?? `${u.wing}/${u.label}`, kind: u.kind, shop, label: u.label, wing: u.wing, floor: u.floor, rects: [rect], src: u, wall: u.kind === 'vacant' ? WALL_LOW : underStairs(plan, u) ? WALL_UNDER : WALL, pick: u.kind === 'shop' || u.kind === 'vacant', heat: 0 });
  }
  const info = ({ id, kind, shop, label, wing, floor }) => ({ id, kind, shop, label, wing, floor });

  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 500);
  const home = { az: THREE.MathUtils.degToRad(theme.azimuth), el: THREE.MathUtils.degToRad(theme.elevation) };
  const sun = new THREE.Vector3(-Math.cos(home.az) * 0.86 + Math.sin(home.az) * 0.3, 1.05, Math.sin(home.az) * 0.86 + Math.cos(home.az) * 0.3).normalize();
  const boxUniform = { value: new THREE.Vector4(mapBox[0], mapBox[1], mapBox[2] - mapBox[0], mapBox[3] - mapBox[1]) };
  const levels = floors.map((floor, k) => {
    const root = new THREE.Group();
    scene.add(root);
    const mine = units.filter((u) => u.floor === floor);
    const shared = { uBg: { value: raw(theme.bg) }, uShade: { value: raw(theme.shade) }, uSun: { value: sun }, uHatch: { value: new THREE.Vector3(...theme.hatch) }, uLight: { value: new THREE.Vector3(...theme.light) }, uDepth: { value: new THREE.Vector2(...theme.depth) }, uJoint: { value: theme.joint }, uGlow: { value: theme.glow }, uDim: { value: 0 }, uAlpha: { value: 1 }, uMap: { value: null }, uBox: boxUniform };
    const casters = [], receivers = [], owned = [];
    const put = (geo, color, pat, { cast = false, receive = false, ground = 0 } = {}) => {
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...shared, uColor: { value: raw(color) }, uPat: { value: pat }, uGround: { value: ground } } });
      const mesh = new THREE.Mesh(geo, mat);
      root.add(mesh);
      owned.push(mesh);
      if (cast) casters.push(geo);
      if (receive) receivers.push(geo);
      return mesh;
    };
    const rectsOf = (kind) => mine.filter((u) => u.kind === kind).flatMap((u) => u.rects);
    const wallRects = (list) => list.flatMap((u) => loops(u.rects).flatMap((pts) => pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return grow([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])], T / 2); })));

    const ground = plan.units.filter((u) => u.floor === floors[0] && u.kind === 'court');
    const stairs = rectsOf('stairs'), well = k ? stairs : [];
    const plates = (k ? mine.filter((u) => u.kind !== 'stairs').flatMap((u) => u.rects) : [...wings.map((w) => w.rect), ...stairs]).map((r) => grow(r, EDGE));
    put(block(plates, SLAB, -SLAB, well), theme.plate, 0, { cast: true, receive: true });
    if (!k) {
      put(block([foot], BASE, -SLAB - BASE, [], 0.09), theme.base, 0, { cast: true, receive: true });
      const floorPlane = new THREE.PlaneGeometry(mapBox[2] - mapBox[0], mapBox[3] - mapBox[1]).rotateX(-Math.PI / 2).translate((mapBox[0] + mapBox[2]) / 2, -SLAB - BASE - 0.01, (mapBox[1] + mapBox[3]) / 2);
      const m = put(floorPlane, theme.bg, 0, { receive: true, ground: theme.shadow });
      m.material.transparent = true;
      m.material.depthWrite = false;
      m.renderOrder = -1;
    }
    const walled = mine.filter((u) => u.kind === 'shop'), vacant = mine.filter((u) => u.kind === 'vacant'), staff = mine.filter((u) => u.kind === 'staff');
    for (const h of [WALL, WALL_UNDER]) { const list = [...walled, ...staff].filter((u) => u.wall === h); if (list.length) put(block(wallRects(list), h), theme.wall, -1, { cast: true }); }
    if (vacant.length) put(block(wallRects(vacant), WALL_LOW), theme.wall, -1, { cast: true });
    for (const u of staff) put(block(u.rects.map((r) => grow(r, -T / 2)), WALL - 0.03), theme.staff, -1);
    for (const u of mine) {
      if (u.kind === 'court') u.mesh = put(sheet(u.rects, 0.012), theme.court, /テラス/.test(u.label ?? '') ? 3 : 1);
      if (u.kind === 'passage') u.mesh = put(sheet(u.rects, 0.012), theme.court, 3);
      if (!u.pick) continue;
      const pair = u.kind === 'vacant' ? (vacantOnly ? theme.offer : theme.vacant) : vacantOnly ? theme.quiet : u.shop?.paused ? theme.paused : theme.floors[u.shop?.category] ?? theme.floors.default;
      u.fill = raw(pair[0]);
      u.ink = pair[1];
      u.hot = theme.hot ? raw(theme.hot[0]) : u.fill.clone().lerp(raw('#ffffff'), 0.16);
      u.hotInk = theme.hot?.[1] ?? pair[1];
      u.mesh = put(sheet(u.rects, 0.012), pair[0], u.kind === 'vacant' ? 2 : 0);
      if (theme.glow && (u.kind === 'vacant' ? vacantOnly : !vacantOnly && !u.shop?.paused)) {
        const m = put(block(u.rects, u.wall - 0.03, 0.006, wallRects([u]).map((r) => grow(r, 0.006)), 0.002), pair[0], 4).material;
        m.side = THREE.BackSide;
        m.uniforms.uColor = u.mesh.material.uniforms.uColor;
        m.userData.blend = true;
      }
      u.rim = put(block(wallRects([u]).map((r) => grow(r, 0.03)), 0.07, u.wall, [], 0.015), theme.rim, -1);
      u.rim.visible = false;
    }
    for (const u of mine) if (u.kind === 'stairs') {
      const ox = plan.wings[u.wing].offsetX, list = treads(plan, u.src).filter((s) => k || !s.top);
      put(merge(list.map(({ rect: [x0, y0, x1, y1], h }) => block([[ox + x0, y0, ox + x1, y1]], k ? 0.12 : RISE * h, k ? RISE * (h - 1) - 0.12 + (stack ? 0 : 0.015) : 0, [], 0.02))), theme.stairs, -1, { cast: !k });
    }
    if (!k && theme.props) {
      const extras = [];
      const person = (x, z, s = 1) => extras.push(new THREE.CylinderGeometry(0.13 * s, 0.21 * s, 1.3 * s, 14).translate(x, 0.65 * s, z), new THREE.SphereGeometry(0.15 * s, 14, 10).translate(x, 1.5 * s, z));
      for (const u of ground) {
        const ox = plan.wings[u.wing].offsetX, [x, y, w, d] = u.rect;
        if (/テラス/.test(u.label ?? '')) {
          for (let i = 0; i < 4; i++) {
            const cx = ox + x + w * (i % 2 ? 0.62 : 0.4), cz = y + (d * (i + 0.5)) / 4;
            extras.push(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 24).translate(cx, 0.72, cz), new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8).translate(cx, 0.35, cz));
            for (const a of [0.4, 2.5, 4.6]) extras.push(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 14).translate(cx + Math.cos(a) * 0.86, 0.21, cz + Math.sin(a) * 0.86));
          }
        } else for (const [fx, fz, s] of [[0.2, 0.72, 1], [0.255, 0.75, 0.94], [0.8, 0.3, 1]]) person(ox + x + w * fx, y + d * fz, s);
      }
      const main = plan.wings.main;
      if (main) for (const [fx, z, s] of [[0.5, 14.2, 1], [0.76, 13.9, 0.96], [0.8, 14.1, 0.66]]) person(main.offsetX + main.w * fx, z, s);
      if (extras.length) put(merge(extras), theme.figure, -1, { cast: true });
    }
    return { floor, k, root, shared, corners: loops(plates).flat(), casters, receivers, owned, map: null, lift: 0, dim: 0, alpha: 1 };
  });
  const guide = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: raw(theme.line), transparent: true, opacity: 0.2 }));
  guide.frustumCulled = false;
  guide.visible = stack && levels.length > 1;
  scene.add(guide);

  function bake() {
    const W = 1536, Hpx = Math.round((W * boxUniform.value.w) / boxUniform.value.z);
    const cx = (mapBox[0] + mapBox[2]) / 2, cz = (mapBox[1] + mapBox[3]) / 2, half = Math.hypot(mapBox[2] - mapBox[0], mapBox[3] - mapBox[1]) / 2;
    const top = new THREE.OrthographicCamera(mapBox[0] - cx, mapBox[2] - cx, cz - mapBox[1], cz - mapBox[3], 1, 100);
    top.position.set(cx, 50, cz);
    top.up.set(0, 0, -1);
    top.lookAt(cx, 0, cz);
    const shot = new THREE.WebGLRenderTarget(W, Hpx);
    const add = new THREE.ShaderMaterial({ uniforms: { t: { value: shot.texture }, w: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; uniform float w; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(t, v).rgb * w, w); }' });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add), flat = new THREE.Scene(), cam = new THREE.Camera();
    quad.frustumCulled = false;
    flat.add(quad);
    const SUN = 20, SKY = 44, dirs = [];
    const side = new THREE.Vector3(-sun.z, 0, sun.x).normalize(), over = new THREE.Vector3().crossVectors(side, sun);
    for (let i = 0; i < SUN; i++) { const r = 0.13 * Math.sqrt((i + 0.5) / SUN), a = i * 2.39996; dirs.push([sun.clone().addScaledVector(side, r * Math.cos(a)).addScaledVector(over, r * Math.sin(a)).normalize(), 0.42 / SUN]); }
    for (let i = 0; i < SKY; i++) { const r = Math.sqrt((i + 0.5) / SKY) * 0.97, a = i * 2.39996; dirs.push([new THREE.Vector3(r * Math.cos(a), Math.sqrt(1 - r * r), r * Math.sin(a)), 0.58 / SKY]); }
    const receive = new THREE.MeshLambertMaterial({ color: raw('#ffffff') }), cast = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setPixelRatio(1);
    for (const L of levels) {
      L.map?.dispose();
      L.map = new THREE.WebGLRenderTarget(W, Hpx, { type: THREE.HalfFloatType, depthBuffer: false });
      const s = new THREE.Scene(), light = new THREE.DirectionalLight('#ffffff', 1);
      s.background = raw('#ffffff');
      for (const g of L.receivers) { const m = new THREE.Mesh(g, receive); m.receiveShadow = true; s.add(m); }
      for (const g of L.casters) { const m = new THREE.Mesh(g, cast); m.castShadow = true; s.add(m); }
      light.castShadow = true;
      light.shadow.mapSize.set(1536, 1536);
      Object.assign(light.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 160 });
      light.shadow.normalBias = 0.03;
      light.target.position.set(cx, 0, cz);
      s.add(light, light.target);
      renderer.setRenderTarget(L.map);
      renderer.setClearColor('#000000', 0);
      renderer.clear();
      for (const [d, w] of dirs) {
        light.position.copy(d).multiplyScalar(80).add(light.target.position);
        light.intensity = Math.PI / d.y; // 그늘이 없으면 어느 방향에서나 1 이 되게
        renderer.setRenderTarget(shot);
        renderer.render(s, top);
        add.uniforms.w.value = w;
        renderer.setRenderTarget(L.map);
        renderer.autoClear = false;
        renderer.render(flat, cam);
        renderer.autoClear = true;
      }
      light.dispose();
      L.shared.uMap.value = L.map.texture;
      L.owned.forEach((m) => { m.material.uniforms.uMap.value = L.map.texture; });
    }
    renderer.setRenderTarget(null);
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor('#000000', 0);
    for (const x of [shot, add, quad.geometry, receive, cast]) x.dispose();
  }

  if (!document.getElementById('b3d-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'b3d-css', textContent: STYLE }));
  host.classList.add('b3d');
  for (const [k, v] of Object.entries({ ink: theme.ink, sub: theme.sub, font: theme.font, wing: theme.wingFont ?? theme.font, num: theme.numFont })) host.style.setProperty(`--b3-${k}`, v);
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const layer = document.createElement('div');
  host.append(canvas, svg, layer);
  canvas.setAttribute('aria-hidden', 'true');
  if (focusable) { layer.setAttribute('role', 'group'); layer.setAttribute('aria-label', ariaLabel); } else layer.setAttribute('aria-hidden', 'true');
  const tags = [];
  const tag = (cls, at, floor, more = {}) => {
    const el = document.createElement(more.unit?.pick ? 'button' : 'span');
    el.className = `b3d-t ${cls}`;
    layer.append(el);
    const t = { el, at, home: at, floor, dx: 0, dy: 0, ...more };
    tags.push(t);
    return t;
  };
  const rows = (el, lines, small, num) => {
    el.replaceChildren(...[num && Object.assign(document.createElement('span'), { className: 'n', textContent: num }), ...lines.flatMap((s, i) => (i ? [document.createElement('br'), s] : [s])), small && Object.assign(document.createElement('small'), { textContent: small })].filter(Boolean));
  };
  const subOf = opts.subOf ?? ((u) => (u.kind === 'vacant' ? '空き区画' : u.shop?.paused ? '休業中' : u.label));
  const middle = (r, y) => [(r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2];
  for (const u of units) {
    if (u.kind !== 'shop' && !u.label) continue;
    const t = tag('', middle(u.rects[0], u.kind === 'staff' ? WALL : 0.45), u.floor, { unit: u });
    if (!u.pick) { t.el.textContent = u.label; continue; }
    t.el.type = 'button';
    t.el.style.color = u.ink;
    if (!focusable) t.el.tabIndex = -1;
    t.el.setAttribute('aria-label', [`${u.floor}F`, u.shop?.name ?? u.label, u.kind === 'vacant' ? '空き区画' : u.shop?.paused ? '休業中' : u.label].filter(Boolean).join(' '));
  }
  for (const w of wings) if (wingNames[w.id]) tag('wing', [w.rect[0] + (w.rect[2] - w.rect[0]) * 0.32, -SLAB, w.rect[3] + MARGIN.front * 0.55], floors[0], { wing: w.id }).el.textContent = wingNames[w.id];
  if (stack) for (const f of floors) tag('fl', [0, 0, 0], f, { level: true }).el.textContent = `${f}F`;
  const back = Object.assign(document.createElement('button'), { type: 'button', className: 'b3d-home', textContent: resetLabel, hidden: true });
  if (!focusable) back.tabIndex = -1;
  layer.append(back);
  const chip = Object.assign(document.createElement('span'), { className: 'b3d-t b3d-chip', hidden: true });
  chip.setAttribute('aria-hidden', 'true');
  chip.style.cssText = `background:${theme.ink};color:${theme.bg}`;
  layer.append(chip);

  let selFloor = opts.floor === undefined ? (stack ? null : floors[0]) : opts.floor;
  if (!stack && !floors.includes(selFloor)) selFloor = floors[0];
  let hoverId = null, markId = null, selId = null, size = [0, 0], frame = 0, last = 0, dead = false, laid = false, spread = reduced.matches || !stack ? 1 : 0;
  let mode = '', laidPose = '';
  const view = { ...home }, goal = { ...home };
  const right = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), eye = new THREE.Vector3();
  const fit = { s: 1, x: 0, y: 0, cx: 0, cy: 0 };
  const lit = (L) => selFloor === null || L.floor === selFloor;

  function basis() {
    const { az, el } = view;
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    right.set(Math.cos(az), 0, -Math.sin(az));
    up.crossVectors(dir, right);
  }
  function gapOf() {
    const chord = Math.min(maxX / Math.max(Math.abs(Math.sin(view.az)), 1e-3), maxZ / Math.max(Math.abs(Math.cos(view.az)), 1e-3));
    return chord * Math.tan(view.el) + 1.2;
  }
  const proj = (x, y, z) => [x * right.x + y * right.y + z * right.z, x * up.x + y * up.y + z * up.z];
  function frameView() {
    const [W, Hh] = size, gap = gapOf() * spread, pts = [];
    levels.forEach((L) => {
      if (stack) L.lift = L.k * (RISE + gap);
      const top = (stack ? L.lift : L.k * RISE) + WALL;
      if (!L.k) for (const y of [-SLAB - BASE, 0]) for (const x of [foot[0], foot[2]]) for (const z of [foot[1], foot[3]]) pts.push(proj(x, y, z));
      for (const w of wings) for (const x of [w.rect[0], w.rect[2]]) for (const z of [w.rect[1], w.rect[3]]) pts.push(proj(x, top, z));
    });
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const edge = W < 520 ? 4 : 16, pad = { x: edge, l: edge, t: 8, b: 22 };
    fit.s = Math.min((W - pad.x - pad.l) / (x1 - x0), (Hh - pad.t - pad.b) / (y1 - y0));
    fit.x = (x0 + x1) / 2;
    fit.y = (y0 + y1) / 2;
    fit.cx = pad.l + (W - pad.x - pad.l) / 2;
    fit.cy = pad.t + (Hh - pad.t - pad.b) / 2;
    Object.assign(camera, { left: -fit.cx / fit.s, right: (W - fit.cx) / fit.s, top: fit.cy / fit.s, bottom: -(Hh - fit.cy) / fit.s });
    camera.updateProjectionMatrix();
    eye.set(0, 0, 0).addScaledVector(right, fit.x).addScaledVector(up, fit.y);
    camera.position.copy(eye).addScaledVector(dir, 220);
    camera.up.copy(up);
    camera.lookAt(eye);
  }
  const toScreen = (x, y, z) => { const [a, b] = proj(x, y, z); return [(a - fit.x) * fit.s + fit.cx, fit.cy - (b - fit.y) * fit.s]; };
  function toPlan(px, py, y) {
    const a = (px - fit.cx) / fit.s + fit.x, b = (fit.cy - py) / fit.s + fit.y;
    const t = (y - b * up.y) / dir.y; // right 는 늘 수평이다
    return [a * right.x + b * up.x + t * dir.x, a * right.z + b * up.z + t * dir.z];
  }
  function unitAt(px, py) {
    for (const L of [...levels].reverse()) {
      if (L.alpha < 0.5) continue;
      const [x, z] = toPlan(px, py, L.lift + 0.3), u = units.find((v) => v.floor === L.floor && v.rects.some((r) => within(r, x, z)));
      if (u) return u;
      if (wings.some((w) => within(w.rect, x, z))) return { floor: L.floor };
    }
    return null;
  }
  const HEIGHTS = [0, 0.35, WALL_LOW, 0.8, 1.05, WALL];
  const solids = units.filter((u) => u.pick || u.kind === 'staff').map((u) => ({ u, steps: HEIGHTS.filter((h) => h <= u.wall).length, rects: u.rects.map((r) => grow(r, T / 2)) }));
  function coverAt(px, py) {
    for (let k = levels.length - 1; k >= 0; k--) {
      const L = levels[k];
      if (L.alpha < 0.5) continue;
      const pts = HEIGHTS.map((y) => toPlan(px, py, L.lift + y));
      for (const { u, steps, rects } of solids) if (u.floor === L.floor) for (let i = 0; i < steps; i++) for (const r of rects) if (within(r, pts[i][0], pts[i][1])) return u;
      if (wings.some((w) => within(w.rect, pts[0][0], pts[0][1]))) return { floor: L.floor };
    }
    return null;
  }

  const drawnAt = (px, py) => levels.some((L) => {
    const [low, high] = [L.lift - (L.k ? 0 : SLAB), L.lift + WALL].map((y) => toPlan(px, py, y));
    return (!L.k && within(foot, ...low)) || units.some((u) => u.floor === L.floor && u.rects.some((r) => within(r, ...low) || within(r, ...high)));
  });

  function layout() {
    laid = true;
    const [W, Hh] = size, narrow = W < 520, boxes = [];
    host.classList.toggle('narrow', narrow);
    for (const t of tags) t.el.hidden = false; // 감춰진 글자는 크기가 0 으로 재어져 아무 데나 들어간다. 다시 감추는 일은 placeAll 이 한다
    const m = labelMode === 'number' || narrow ? 'number' : 'name';
    if (m !== mode) { mode = m; onLabels?.(m); }
    const rectOf = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
    const near = (a, b, m) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
    const hits = (a, m = 3) => boxes.some((b) => near(a, b, m));
    const inside = (u, L, x, y, w, h, low = 0.05, high = 0.3) => [[0, low], [u.wall, high]].every(([z, slack]) => [-1, 0, 1].every((i) => [-1, 1].every((j) => { const p = toPlan(x + (i * w) / 2, y + (j * h) / 2, L.lift + z); return u.rects.some((r) => within(grow(r, slack), ...p)); })))
      && [-1, 1].every((i) => [-1, 1].every((j) => { const v = coverAt(x + (i * w) / 2, y + j * h * 0.35); return !v?.id || v === u; })); // 앞 칸의 벽 위에 얹히지도 않아야 한다
    const measure = (t) => [t.el.offsetWidth, t.el.offsetHeight];
    for (const t of tags) if (t.level) {
      const [w, h] = measure(t), grid = [-0.5, -0.25, 0, 0.25, 0.5];
      const cost = (side) => { t.side = side; place(t); return grid.reduce((n, i) => n + grid.filter((j) => drawnAt(t.x + i * w, t.y + j * h)).length, 0) * 10 + (hits(rectOf(t.x, t.y, w, h)) ? 500 : 0) + side; };
      t.side = [0, 1, 2, 3].map((side) => [cost(side), side]).sort((a, b) => a[0] - b[0])[0][1];
      place(t);
      if (shownFloor(t)) boxes.push(rectOf(t.x, t.y, w, h)); }
    const order = (t) => (t.unit.pick ? 0 : 1);
    const late = [];
    for (const t of tags.filter((v) => v.unit).sort((a, b) => order(a) - order(b))) {
      const u = t.unit, L = levels.find((l) => l.floor === u.floor);
      t.dx = t.dy = 0;
      t.out = false;
      t.off = !shownFloor(t);
      t.at = t.home;
      t.el.classList.remove('out');
      if (t.off) continue;
      place(t);
      if (!u.pick) { late.push(t); continue; }
      const name = u.shop?.name ?? u.label, numbered = (labelMode === 'number' || narrow) && u.shop, small = subOf(u);
      const thin = u.shop?.paused || u.kind === 'vacant' ? small : null;
      const tries = numbered ? [[[], null, numberOf(u.shop)]] : [[[name], small], [[name], narrow ? null : thin], ...(breakName(name) ? [[breakName(name), small], [breakName(name), null]] : []), [[name], null]];
      const spots = u.rects.flatMap((r) => [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].flatMap((fx) => [0.5, 0.4, 0.3].map((fz) => [r[0] + (r[2] - r[0]) * fx, 0.02, r[1] + (r[3] - r[1]) * (Math.cos(view.az) < 0 ? 1 - fz : fz)])));
      const center = ([lines, s, n]) => { rows(t.el, lines, s, n); t.at = t.home; place(t); const [w, h] = measure(t); return inside(u, L, t.x, t.y, w + 4, h); };
      const moved = ([lines, s, n]) => { rows(t.el, lines, s, n); const [w, h] = measure(t); return spots.some((at) => { t.at = at; place(t); return inside(u, L, t.x, t.y, w + 2, h - (n ? 5 : 4), -T / 2, -T / 2); }); };
      const whole = tries.filter(([lines]) => lines.length < 2), split = tries.filter(([lines]) => lines.length > 1);
      if (whole.some(center) || whole.some(moved) || split.some(center) || split.some(moved)) { const [w, h] = measure(t); boxes.push(rectOf(t.x, t.y, w, h)); continue; }
      t.at = t.home;
      place(t);
      t.wait = numbered ? tries[0] : [[name], thin];
      late.unshift(t);
    }
    for (const t of late) if (t.unit.pick) boxes.push(rectOf(t.x, t.y, 12, 12)); // 선의 끝점을 다른 글자가 덮지 않게
    const items = [];
    for (const t of late.filter((v) => v.unit.pick)) {
      rows(t.el, ...t.wait);
      const [w, h] = measure(t), { x, y, unit: u } = t, cands = [];
      let clean = 0; // 아무것에도 걸치지 않는 자리가 넉넉하면 더 먼 곳은 보지 않는다
      for (const r of [14, 22, 30, 38, 48, 60, 74, 90, 110]) if (clean < 20) for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8, nx = x + Math.cos(a) * (r + w / 2), ny = y + Math.sin(a) * (r + h / 2 - 8), box = rectOf(nx, ny, w, h);
        if (box[0] < 3 || box[2] > W - 3 || box[1] < 0 || box[3] > Hh || hits(box)) continue;
        const cut = Math.min(1, w / 2 / Math.max(Math.abs(nx - x), 0.01), h / 2 / Math.max(Math.abs(ny - y), 0.01));
        const line = Array.from({ length: 8 }, (_, i) => [x + ((nx - x) * (1 - cut) * (i + 1)) / 8, y + ((ny - y) * (1 - cut) * (i + 1)) / 8]);
        let own = 0, other = 0, away = 0;
        for (const i of [-0.56, -0.37, -0.18, 0, 0.18, 0.37, 0.56]) for (const j of [-0.48, 0, 0.48]) {
          const v = coverAt(nx + i * w, ny + j * h);
          if (v === u) own++; else if (v?.id) other++; else if (v && v.floor !== u.floor) away++;
        }
        const crossed = line.some(([p, q]) => { const v = coverAt(p, q); return v?.id && v !== u; });
        if (!own && !other && !away && !crossed) clean++;
        cands.push({ cost: r + (own && 120 + own * 14) + (other && 220 + other * 20) + (away && 25) + (crossed ? 60 : 0), dx: nx - x, dy: ny - y, box, line });
      }
      items.push({ t, cands: [...cands.sort((a, b) => a.cost - b.cost).slice(0, 40), { cost: 3000, off: true }] });
    }
    for (const t of tags) if (t.wing) {
      const w = wings.find((v) => v.id === t.wing).rect, cands = [0.32, 0.2, 0.45, 0.1, 0.6, 0.75, 0.88].map((fx) => {
        t.at = [w[0] + (w[2] - w[0]) * fx, t.home[1], t.home[2]];
        place(t);
        return { cost: Math.abs(fx - 0.32) * 80, at: t.at, box: rectOf(t.x, t.y, ...measure(t)), line: [] };
      });
      items.unshift({ t, cands: [...cands.filter((c) => !hits(c.box)), { ...cands[0], cost: 900, box: null }] }); // 자리가 적은 것부터 놓아야 빨리 끝난다
    }
    const clash = (a, b) => a.box && b.box && (near(a.box, b.box, 8) || a.line.some(([x, y]) => near([x, y, x, y], b.box, 2)) || b.line.some(([x, y]) => near([x, y, x, y], a.box, 2)));
    const rest = items.map((_, i) => items.slice(i).reduce((n, v) => n + v.cands[0].cost, 0)).concat(0);
    let best = null, bestCost = Infinity, turns = 0;
    const pickOf = (i, sum, chosen) => {
      if (i === items.length) { best = chosen; bestCost = sum; return; }
      for (const c of items[i].cands) {
        if (sum + c.cost + rest[i + 1] >= bestCost || (best && ++turns > 20000)) return;
        if (!chosen.some((d) => clash(c, d))) pickOf(i + 1, sum + c.cost, [...chosen, c]);
      }
    };
    pickOf(0, 0, []);
    items.forEach(({ t }, i) => {
      const c = best[i];
      if (c.box) boxes.push(c.box);
      if (t.wing) { t.at = c.at; return; }
      t.off = Boolean(c.off);
      if (c.off) return;
      t.out = true;
      t.el.classList.add('out');
      Object.assign(t, { dx: c.dx, dy: c.dy });
    });
    for (const t of late) if (!t.unit.pick) {
      const u = t.unit, L = levels.find((l) => l.floor === u.floor), r = u.rects[0], [w, h] = measure(t);
      const spot = [[0.5, 0.5], [0.5, 0.3], [0.35, 0.4], [0.65, 0.4], [0.3, 0.6], [0.7, 0.65], [0.5, 0.8], [0.25, 0.35], [0.2, 0.5], [0.8, 0.45]].find(([fx, fz]) => {
        t.at = [r[0] + (r[2] - r[0]) * fx, t.at[1], r[1] + (r[3] - r[1]) * fz];
        place(t);
        const raise = u.kind === 'staff' ? WALL : 0.1;
        const fits = [-1, 1].every((i) => [-1, 1].every((j) => { const p = toPlan(t.x + (i * w) / 2, t.y + (j * h) / 2, L.lift + raise); const v = coverAt(t.x + (i * w) / 2, t.y + j * h * 0.35); return within(grow(r, 0.4), ...p) && (!v?.id || v === u); })); // 앞 칸의 벽 위에 얹히지 않게
        return fits && !hits(rectOf(t.x, t.y, w, h), 8); // 점포 이름과 한 줄로 이어져 읽히지 않게
      });
      t.off = !spot;
      if (spot) boxes.push(rectOf(t.x, t.y, w, h));
    }
    svg.replaceChildren(...tags.filter((t) => t.out && !t.off).flatMap((t) => { t.line = document.createElementNS(NS, 'line'); t.dot = document.createElementNS(NS, 'circle'); /* 점은 바닥색 위에 찍힌다 */ t.dot.setAttribute('r', '2'); t.dot.style.fill = t.unit.ink; return [t.line, t.dot]; }));
  }
  function shownFloor(t) {
    const L = levels.find((l) => l.floor === t.floor);
    if (t.level) return true;
    if (t.wing) return true;
    return lit(L);
  }
  function place(t) {
    const L = levels.find((l) => l.floor === t.floor);
    let p;
    if (t.level) {
      const y = L.k ? L.lift : -SLAB;
      const c = (L.k ? L.corners : [[foot[0], foot[1]], [foot[0], foot[3]], [foot[2], foot[1]], [foot[2], foot[3]]]).map(([x, z]) => toScreen(x, y, z)).sort((a, b) => a[0] - b[0])[t.side >> 1];
      p = [Math.max(c[0] - (t.side & 1 ? t.el.offsetWidth + 8 : 0), 2) + t.el.offsetWidth / 2, Math.max(c[1] - t.el.offsetHeight / 2 - (size[0] < 520 ? 12 : 26), t.el.offsetHeight / 2)];
    } else p = toScreen(t.at[0], t.at[1] + (t.wing ? 0 : L.lift), t.at[2]);
    [t.x, t.y] = p;
  }
  function placeAll() {
    const heat = selId ?? markId ?? hoverId;
    for (const t of tags) {
      place(t);
      t.el.hidden = Boolean(t.off) || !shownFloor(t) || (t.unit && spread < 0.98);
      if (t.level) t.el.style.opacity = lit(levels.find((l) => l.floor === t.floor)) ? 1 : 0.5;
      t.el.style.transform = `translate(${(t.x + t.dx).toFixed(1)}px,${(t.y + t.dy).toFixed(1)}px) translate(-50%,-50%)`;
      if (t.unit?.pick) t.el.style.color = t.unit.id === heat || t.unit.id === hoverId ? t.unit.hotInk : t.unit.ink;
      if (t.line) {
        const ex = t.x + t.dx, ey = t.y + t.dy, w = t.el.offsetWidth / 2 + 3, h = t.el.offsetHeight / 2 + 1;
        const k = Math.min(1, w / Math.max(Math.abs(t.dx), 0.01), h / Math.max(Math.abs(t.dy), 0.01));
        const on = !t.el.hidden && t.out;
        for (const [n, v] of Object.entries({ x1: t.x, y1: t.y, x2: ex - t.dx * k, y2: ey - t.dy * k })) t.line.setAttribute(n, v.toFixed(1));
        t.dot.setAttribute('cx', t.x.toFixed(1));
        t.dot.setAttribute('cy', t.y.toFixed(1));
        t.line.style.visibility = t.dot.style.visibility = on ? '' : 'hidden';
      }
    }
  }

  function placeChip() {
    const id = hoverId ?? markId ?? selId, t = mode === 'number' && id && tags.find((v) => v.unit?.shop && v.unit.id === id && !v.el.hidden);
    chip.hidden = !t;
    if (!t) return;
    chip.textContent = t.unit.shop.name;
    const w = chip.offsetWidth / 2 + 2, h = chip.offsetHeight, top = t.y + t.dy - t.el.offsetHeight / 2 - h / 2 - 4;
    chip.style.transform = `translate(${Math.max(w, Math.min(size[0] - w, t.x + t.dx)).toFixed(1)}px,${Math.max(h / 2, top).toFixed(1)}px) translate(-50%,-50%)`;
  }

  const redraw = () => { if (!dead) frame ||= requestAnimationFrame(draw); };
  let shown = reduced.matches;
  function draw(now) {
    frame = 0;
    if (!size[0] || !host.clientWidth) return; // 숨겨져 있으면 글자 크기를 잴 수 없다. 다시 보이면 resize 가 그린다
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
    let busy = false;
    const go = (from, to, speed) => {
      if (reduced.matches || Math.abs(to - from) < 0.002) return to;
      busy = true;
      return from + (to - from) * (1 - Math.exp(-speed * dt));
    };
    view.az = go(view.az, goal.az, 14);
    view.el = go(view.el, goal.el, 14);
    if (shown) spread = go(spread, 1, 5);
    for (const L of levels) {
      L.dim = go(L.dim, lit(L) ? 0 : theme.dim, 8);
      if (!stack) {
        const above = L.floor > selFloor;
        L.alpha = go(L.alpha, above ? 0 : 1, 9);
        L.lift = L.k * RISE + (1 - L.alpha) * 5;
      }
    }
    const heat = selId ?? markId;
    for (const u of units) if (u.pick) {
      const on = u.id === heat || u.id === hoverId;
      u.heat = go(u.heat, on ? 1 : 0, 14);
      u.mute = go(u.mute ?? 0, selId && !on ? theme.mute : 0, 10);
    }
    basis();
    frameView();
    for (const L of levels) {
      L.root.position.y = L.lift;
      L.root.visible = L.alpha > 0.01;
      L.shared.uDim.value = L.dim;
      L.shared.uAlpha.value = L.alpha;
      for (const m of L.owned) if (!m.material.uniforms.uGround.value) m.material.transparent = L.alpha < 0.999 || Boolean(m.material.userData.blend);
    }
    const plateColor = raw(theme.plate);
    for (const u of units) if (u.pick) {
      u.mesh.material.uniforms.uColor.value.copy(u.fill).lerp(plateColor, Math.min(1, u.mute + levels.find((l) => l.floor === u.floor).dim * (theme.dim < 0.5 ? 2 : 1.3))).lerp(u.hot, u.heat);
      u.rim.visible = u.heat > 0.02;
      u.rim.position.y = (u.heat - 1) * 0.08;
    }
    if (guide.visible) {
      const p = [];
      for (let k = 1; k < levels.length; k++) {
        const c = levels[k].corners.map(([x, z]) => [proj(x, 0, z)[0], x, z]).sort((a, b) => a[0] - b[0]);
        for (const [, x, z] of [c[0], c.at(-1)]) p.push(x, levels[k - 1].lift, z, x, levels[k].lift - SLAB, z);
      }
      guide.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    }
    const still = !busy && !drag?.on;
    const pose = [view.az, view.el, ...levels.map((L) => L.lift)].join();
    if (!laid || (still && pose !== laidPose)) { layout(); laidPose = pose; }
    placeAll();
    placeChip();
    renderer.render(scene, camera);
    back.hidden = Math.abs(goal.az - home.az) + Math.abs(goal.el - home.el) < 0.02;
    last = busy ? now : 0;
    if (busy) redraw();
  }

  let drag = null, dragged = false;
  const local = (e) => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const targetOf = (e) => {
    const t = tags.find((v) => v.unit?.pick && v.el.contains(e.target)), u = unitAt(...local(e));
    return t && (t.out || !u?.pick) ? t.unit : u;
  };
  const setHover = (u) => {
    const id = u?.pick && lit(levels.find((l) => l.floor === u.floor)) ? u.id : null;
    host.classList.toggle('is-hot', Boolean(id || (u && selFloor !== null && u.floor !== selFloor && stack)));
    if (id === hoverId) return;
    hoverId = id;
    onHover?.(id ? info(u) : null);
    redraw();
  };
  const on = {
    pointerdown(e) {
      dragged = false;
      if (e.isPrimary && !e.button && !back.contains(e.target)) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, az: goal.az, el: goal.el, on: false, mouse: e.pointerType === 'mouse' };
    },
    pointermove(e) {
      if (drag?.id === e.pointerId && !e.buttons) end(e); // 바깥에서 손을 뗐다
      if (drag?.id === e.pointerId) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.on && Math.hypot(dx, dy) > 6) { drag.on = dragged = true; host.setPointerCapture(e.pointerId); host.classList.add('is-drag'); setHover(null); }
        if (drag.on) {
          goal.az = THREE.MathUtils.clamp(drag.az - dx * 0.006, home.az - 1.1, home.az + 1.1);
          if (drag.mouse) goal.el = THREE.MathUtils.clamp(drag.el + dy * 0.004, 0.5, 1.2);
          redraw();
        }
      } else if (e.pointerType === 'mouse' && !drag) setHover(targetOf(e));
    },
    pointerup: end, pointercancel: end,
    pointerleave() { if (!drag) setHover(null); },
    click(e) {
      if ((dragged && e.detail) || back.contains(e.target)) return; // 끌기를 마친 뒤의 click 은 버린다
      const u = e.detail === 0 ? tags.find((t) => t.el === e.target.closest?.('button'))?.unit : targetOf(e); // detail 0: 키보드
      if (!u) return;
      if (!lit(levels.find((l) => l.floor === u.floor))) { onFloor?.(u.floor); return; }
      if (u.pick) onPick?.(info(u));
    },
    focusin(e) { const u = tags.find((t) => t.unit?.pick && t.el === e.target)?.unit; if (u && e.target.matches(':focus-visible')) setHover(u); },
    focusout() { setHover(null); },
  };
  function end(e) { if (drag?.id !== e.pointerId) return; drag = null; host.classList.remove('is-drag'); redraw(); }
  for (const [n, f] of Object.entries(on)) host.addEventListener(n, f);
  const reset = () => { Object.assign(goal, home); redraw(); };
  back.addEventListener('click', reset);

  const shownAgain = (e) => { if (e.persisted) setHover(null); };
  addEventListener('pageshow', shownAgain);

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) { size = [0, 0]; return; }
    if (w === size[0] && h === size[1]) return;
    size = [w, h];
    renderer.setSize(w, h, false);
    laid = false;
    redraw();
  };
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { shown = true; io.disconnect(); redraw(); } }, { threshold: 0.25 });
  let lostTimer = 0;
  const lost = (e) => { e.preventDefault(); lostTimer = setTimeout(() => onLost?.(), 4000); };
  const restored = () => { clearTimeout(lostTimer); for (const L of levels) L.map = null; bake(); redraw(); };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);

  for (const L of levels) { L.dim = lit(L) ? 0 : theme.dim; L.alpha = !stack && L.floor > selFloor ? 0 : 1; }
  bake();
  ro.observe(host);
  io.observe(host);
  resize();
  document.fonts?.ready.then(() => { laid = false; redraw(); });

  return {
    setFloor(f) { if (f === selFloor || (f !== null && !floors.includes(f)) || (f === null && !stack)) return; selFloor = f; setHover(null); laid = false; redraw(); },
    highlight(id) { markId = id ?? null; redraw(); },
    select(id) { selId = id ?? null; redraw(); },
    reset,
    dispose() {
      dead = true;
      cancelAnimationFrame(frame);
      clearTimeout(lostTimer);
      ro.disconnect();
      io.disconnect();
      removeEventListener('pageshow', shownAgain);
      for (const [n, f] of Object.entries(on)) host.removeEventListener(n, f);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      for (const L of levels) { L.map?.dispose(); for (const m of L.owned) { m.geometry.dispose(); m.material.dispose(); } }
      guide.geometry.dispose();
      guide.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove(); svg.remove(); layer.remove();
      host.classList.remove('b3d', 'narrow', 'is-hot', 'is-drag');
    },
  };
}
