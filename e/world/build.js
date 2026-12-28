import * as THREE from '../../vendor/three/three.module.min.js';
import { colorOf, colors, heightsEst, mainEst, westEst } from '../../real/facts.js';
import { realFaces } from '../../real/building-real.js';
import { FLOOR_F, FLOOR_V, GLOW_F, GLOW_V, grain, market as marketMat, NOREN_F, NOREN_V, CONCRETE, STONE } from './shaders.js';
import { GATE, NOREN, ORIGIN, outline, QUAY, TOWN } from './path.js';

export const DYES = { 食事: '#1c4a5e', スイーツ: '#a4482a', 体験: '#477368' };
export const CUT = [1.8, heightsEst.floor2 + 1.4];
const css = (s) => new THREE.Color(s);

function merge(list) {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  for (const name of Object.keys(flat[0].attributes)) {
    const size = flat[0].attributes[name].itemSize, data = new Float32Array(flat.reduce((n, g) => n + g.attributes[name].array.length, 0));
    let at = 0;
    for (const g of flat) { data.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  return out;
}
const box = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.deleteAttribute('uv'); return g; };

export function buildWorld({ plan, shops, common, narrow }) {
  const scene = new THREE.Scene();
  const mats = new Map();
  const matte = (color) => { if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color: css(color) })); return mats.get(color); };
  const solid = (geos, color, parent = scene, shadow = true) => {
    const m = new THREE.Mesh(merge(geos), matte(color));
    m.castShadow = m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };
  const print = (vertexShader, fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...common, ...uniforms }, ...o });

  const market = new THREE.Group();
  market.position.set(-ORIGIN[0], QUAY, -ORIGIN[1]);
  scene.add(market);
  const KIND = { stucco: 1, pinkPanel: 1, greyWall: 1, redBrown: 1, mortar: 1, frame: 1, mainWall: 1, mainCream: 1, concrete: 1, unseen: 1, town: 1, yellow: 1, yellowLow: 1, tile: 2, stairTile: 2, paving: 2, darkWood: 3, tread: 3, stringer: 3, deck: 3, clapboard: 3, knotWood: 3, asphalt: 4, roof: 4, boardWhite: 5, boardMid: 5, boardDark: 5, glass: 6, opening: 7, navy: 7 };
  const OWN = { stripeR: '#b8323a', stripeO: '#dd7a35', stripeY: '#e3c23c', stripeG: '#5c9a50', stripeB: '#4779a6', stripeV: '#7f659c', town: '#c2c0b5' };
  const colorAt = (mat) => css(OWN[mat] ?? (colors[mat] ? colorOf(mat) : '#ffffff'));
  const NO_LINE = new Set(['darkWood', 'tread', 'stringer', 'steel', 'boardWhite', 'boardMid', 'boardDark', 'clapboard', 'stuccoText', 'stairTile']);
  const onShop = { value: new Array(shops.length + 1).fill(0) };
  function facade(faces, plane, quiet, root) {
    const pos = [], nor = [], col = [], mark = [], edges = new Map();
    for (const f of faces) {
      const p = f.pts.map((q) => new THREE.Vector3(...q)), n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0])).normalize(), c = colorAt(f.mat), kind = KIND[f.mat] ?? 0;
      const wide = Math.abs(n.y) > 0.7 ? [Math.max(...p.map((v) => v.x)) - Math.min(...p.map((v) => v.x)), Math.max(...p.map((v) => v.z)) - Math.min(...p.map((v) => v.z))] : [1, 0];
      const uv = (v) => (Math.abs(n.y) > 0.7 ? (wide[1] > wide[0] && kind === 3 ? [v.z, v.x] : [v.x, v.z]) : [Math.abs(n.x) > Math.abs(n.z) ? v.z : v.x, v.y]);
      const lamp = kind >= 6 ? shops.findIndex((s) => s.id === f.shop) + 1 : 0;
      for (let i = 1; i < p.length - 1; i++) for (const v of [p[0], p[i], p[i + 1]]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); mark.push(...uv(v), kind, lamp); }
      if (!NO_LINE.has(f.mat)) p.forEach((v, i) => {
        const w = p[(i + 1) % p.length], key = [v, w].map((q) => q.toArray().map((k) => k.toFixed(2)).join()).sort().join('|');
        if (v.distanceTo(w) > 0.45) edges.set(key, [v, w].flatMap((q) => [q.x + n.x * 0.012, q.y + n.y * 0.012, q.z + n.z * 0.012]));
      });
    }
    const g = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['mark', mark, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    const clip = plane ? { clippingPlanes: [plane], clipShadows: true } : {};
    const m = new THREE.Mesh(g, marketMat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...clip }), { S0: common.S0, S1: common.S1, S2: common.S2, uLamp: common.uLamp, uQuiet: quiet, uOnShop: onShop }, shops.length));
    m.castShadow = m.receiveShadow = true;
    const ink = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...edges.values()].flat(), 3)), new THREE.LineBasicMaterial({ color: css('#22323a'), transparent: true, opacity: 0.42, ...clip }));
    root.add(m, ink);
  }
  const block = (mat, [x0, y0, x1, y1], [h0, h1], top = mat) => [
    ['w', [[x0, h0, y0], [x0, h0, y1], [x0, h1, y1], [x0, h1, y0]]], ['e', [[x1, h0, y1], [x1, h0, y0], [x1, h1, y0], [x1, h1, y1]]],
    ['n', [[x1, h0, y0], [x0, h0, y0], [x0, h1, y0], [x1, h1, y0]]], ['s', [[x0, h0, y1], [x1, h0, y1], [x1, h1, y1], [x0, h1, y1]]],
    ['t', [[x0, h1, y1], [x1, h1, y1], [x1, h1, y0], [x0, h1, y0]]]].map(([n, pts]) => ({ mat: n === 't' ? top : mat, n, pts }));

  const abs = (wing, [x, y, w, d]) => { const o = plan.wings[wing].offsetX; return [o + x, y, o + x + w, y + d]; };
  const units = [];
  for (const u of plan.units) {
    const rect = abs(u.wing, u.rect);
    if (u.part) { units.at(-1).rects.push(rect); continue; }
    const shop = u.kind === 'shop' ? shops.find((s) => s.id === u.shop) : null;
    units.push({ id: shop?.id ?? `${u.wing}/${u.label}`, kind: u.kind, shop, label: u.label, wing: u.wing, floor: u.floor, rects: [rect] });
  }
  const foot = units.filter((u) => u.floor === 1 && ['shop', 'staff'].includes(u.kind)).flatMap((u) => u.rects).map((r) => new THREE.Vector4(r[0] - ORIGIN[0], r[1] - ORIGIN[1], r[2] - ORIGIN[0], r[3] - ORIGIN[1]));
  const stony = (color) => grain(new THREE.MeshLambertMaterial({ color: css(color) }), { uFoot: { value: foot } }, STONE);
  const faces = realFaces(plan);
  const levels = [1, 2].map((floor) => {
    const root = new THREE.Group(), quiet = { value: 0 }, plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99), inside = new THREE.Group();
    market.add(root); root.add(inside);
    facade(faces.filter((f) => (floor === 1) === (f.layer === 'site' || f.layer === 'f1' || f.layer === 'props')), plane, quiet, root);
    const walls = [], caps = [];
    for (const u of units.filter((v) => v.floor === floor)) {
      const base = floor === 2 ? (u.wing === 'west' ? heightsEst.floor2 : heightsEst.mainFloor2) : u.wing === 'west' ? heightsEst.court : 0.02, top = CUT[floor - 1] - (floor === 2 && u.wing === 'main' ? 0.5 : 0) - 0.04;
      const kind = { shop: 0, vacant: 1, staff: 2 }[u.kind];
      if (u.label || u.shop) { u.anchor = new THREE.Vector3((u.rects[0][0] + u.rects[0][2]) / 2, base + (kind == null ? 0.3 : 0.9), (u.rects[0][1] + u.rects[0][3]) / 2); u.root = root; }
      const own = { uOn: { value: 0 }, uHot: { value: 0 }, uQuiet: quiet };
      u.on = own.uOn;
      if (kind == null) continue;
      if (kind < 2) u.hot = own.uHot;
      const all = [0, 1, 2, 3].map((k) => Math[k < 2 ? 'min' : 'max'](...u.rects.map((r) => r[k])));
      for (const [a, b, c, d] of u.rects) {
        const g = new THREE.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2).translate((a + c) / 2, base + 0.03, (b + d) / 2), m = new THREE.Mesh(g, print(FLOOR_V, FLOOR_F, { ...own, uKind: { value: kind }, uBox: { value: new THREE.Vector4(...all) } }));
        inside.add(m);
        if (floor === 2) walls.push(box(a + 0.05, base - 0.3, b + 0.05, c - 0.05, base, d - 0.05));
      }
      for (const [x0, y0, x1, y1] of outline(u.rects)) {
        const flat = y0 === y1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, within = (x, y) => u.rects.some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
        const s = flat ? (within(mx, my + 0.05) ? 1 : -1) : within(mx + 0.05, my) ? 1 : -1, T = 0.16, r = flat ? [x0, Math.min(y0, y0 + s * T), x1, Math.max(y0, y0 + s * T)] : [Math.min(x0, x0 + s * T), y0, Math.max(x0, x0 + s * T), y1];
        walls.push(box(r[0], base, r[1], r[2], top - 0.05, r[3])); caps.push(box(r[0], top - 0.05, r[1], r[2], top, r[3]));
      }
    }
    solid(walls, '#e2d9c6', inside); solid(caps, '#54483f', inside, false);
    return { floor, root, quiet, plane, inside };
  });
  const pts = [];
  for (const u of units.filter((x) => x.floor === 2 && ['vacant', 'shop'].includes(x.kind))) for (const r of u.rects.slice(0, 1)) for (const [x, z] of [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]]) pts.push(x, 0, z, x, 1, z);
  const ties = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: css('#fff0d6'), transparent: true, opacity: 0 }));
  ties.position.y = CUT[0];
  market.add(ties);

  const signs = [];
  const sign = (w, h, draw, place) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), k = narrow ? 90 : 140, t = new THREE.CanvasTexture(c);
    c.width = w * k; c.height = h * k; x.scale(k / 100, k / 100);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    Promise.all([700, 400].map((n) => document.fonts.load(`${n} 40px "Shio Gothic"`, '潮さい市場SHIOSAI ICHIBA'))).catch(() => {}).then(() => { draw(x); t.needsUpdate = true; });
    t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    place(m); market.add(m); signs.push(m);
  };
  { const { wallText: { x, h: [lo, hi] } } = westEst;
    sign(1, hi - lo, (g) => { g.translate(50, (hi - lo) * 50); g.rotate(Math.PI / 2); g.fillStyle = '#74503f'; g.font = '400 62px "Shio Gothic", sans-serif'; g.letterSpacing = '5px'; g.fillText('SHIOSAI ICHIBA', 0, 0, (hi - lo) * 100 - 20); }, (m) => { m.position.set(x, (lo + hi) / 2, 16.46); m.rotation.y = Math.PI; });
    const { x: ax, y: [a, b] } = mainEst.arch, H = heightsEst, aw = b - a, ah = H.archTop - H.archSpring;
    sign(aw, ah, (g) => { g.fillStyle = colorOf('archText'); [...'潮さい市場'].forEach((ch, i) => { g.font = `700 ${i === 1 || i === 2 ? 50 : 74}px "Shio Gothic", sans-serif`; g.fillText(ch, aw * 50 + [-136, -68, 0, 68, 136][i], ah * (46 - 7 * Math.cos((i - 2) * 0.7))); }); g.fillStyle = '#f2efe0'; g.font = '400 30px "Shio Gothic", sans-serif'; g.fillText('SHIOSAI ICHIBA', aw * 66, ah * 80); }, (m) => { m.position.set(28.6 + ax + 0.17, H.archSpring + ah / 2, (a + b) / 2); m.rotation.y = Math.PI / 2; }); }

  const land = [-14, -78, 118, 52], [lx0, lz0, lx1, lz1] = [land[0] - ORIGIN[0], land[1] - ORIGIN[1], land[2] - ORIGIN[0], land[3] - ORIGIN[1]];
  solid([box(lx0 + 0.15, -0.4, lz0 + 0.15, lx1 - 0.15, 0.35, lz1 - 0.15)], '#4e5a57');
  solid([box(lx0 - 0.08, 0.3, lz0, lx0 + 0.5, QUAY + 0.2, lz1), box(lx0, 0.3, lz1 - 0.5, lx1, QUAY + 0.2, lz1 + 0.08), box(lx0, 0.3, lz0 - 0.08, lx1, QUAY + 0.2, lz0 + 0.5)], '#d6cfbf').material = stony('#c9c2b2');
  const ground = (mat, r) => block(mat, r, [-0.22, -0.02]);
  const land1 = [
    ...ground('concrete', [-13.6, -77.6, -7, 51.6]), ...ground('asphalt', [-7, -77.6, 0, 51.6]), ...ground('concrete', [0, -77.6, 46.9, 51.6]), ...ground('paving', [46.9, -77.6, 52.9, 51.6]), ...ground('concrete', [52.9, -77.6, 117.6, 51.6]),
  ], town = [
    ...TOWN.flatMap(([r, h]) => block('town', r, [-0.02, h])),
  ];
  const outside = new THREE.Group();
  market.add(outside);
  facade(land1, null, { value: 0 }, outside);
  const masses = new THREE.Group();
  market.add(masses);
  facade(town, null, { value: 0 }, masses);

  const lamps = [], lamp = (x, y, z, size) => lamps.push([x, y, z, size]);

  const TURN = { w: -Math.PI / 2, e: Math.PI / 2, n: Math.PI, s: 0 }, rods = [], WIDE = 7.2;
  const cloths = shops.filter((s) => NOREN[s.id]).map((shop) => {
    const { at: [x, , z], side, size: [w, h], top } = NOREN[shop.id], k = w / WIDE, SIZE = [WIDE, h / k];
    const panel = (i) => {
      const pw = SIZE[0] / 3, g = new THREE.PlaneGeometry(pw, SIZE[1], 14, 24).translate(0, -SIZE[1] / 2, 0), p = g.attributes.position, uv = g.attributes.uv;
      for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) * (-p.getY(j) / SIZE[1] < 0.22 ? 1 : 0.972) + (i - 1) * pw);
      for (let j = 0; j < p.count; j++) uv.setXY(j, p.getX(j) / SIZE[0] + 0.5, 1 + p.getY(j) / SIZE[1]);
      g.setAttribute('slip', new THREE.BufferAttribute(new Float32Array(p.count).fill(i - 1), 1));
      return g;
    };
    const u = { uWind: { value: 0.7 }, uSize: { value: new THREE.Vector2(...SIZE) }, uMap: { value: null }, uLoaded: { value: 0 }, uDye: { value: css(DYES[shop.category]) } };
    const mesh = new THREE.Mesh(merge([0, 1, 2].map(panel)), print(NOREN_V, NOREN_F, u, { side: THREE.DoubleSide }));
    mesh.position.set(x, QUAY + top, z); mesh.rotation.y = TURN[side]; mesh.scale.setScalar(k);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const across = side === 'n' || side === 's', half = w / 2 + 0.14;
    rods.push(across ? box(x - half, QUAY + top - 0.03, z - 0.03, x + half, QUAY + top + 0.03, z + 0.03) : box(x - 0.03, QUAY + top - 0.03, z - half, x + 0.03, QUAY + top + 0.03, z + half));
    return { shop, mesh, u, ratio: h / w, state: 'idle' };
  });
  const rod = solid(rods, '#4a3a32', scene, false);

  const [gx, gz] = GATE, con = [], dark = [], roof = [], glass = [], SPAN = 21;
  const hip = (x, y, z, w, d, h) => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d).translate(x, y + h / 2, z); g.deleteAttribute('uv'); return g.toNonIndexed(); };
  for (const s of [-1, 1]) {
    const x = gx + s * SPAN;
    for (const e of [-1, 1]) con.push(box(x - 3.2 + (e > 0 ? 3.9 : 0), -1, gz - 4, x - 0.7 + (e > 0 ? 3.9 : 0), 27, gz + 4));
    con.push(box(x - 2.6, 4, gz - 3.4, x + 2.6, 25, gz + 3.0), box(x - 4.4, -1, gz - 5.2, x + 4.4, 2.2, gz + 5.2), box(x - 5.0, 26.2, gz - 5.4, x + 5.0, 27.2, gz + 5.4), box(x - 4.6, 30.4, gz - 5.0, x + 4.6, 31.1, gz + 5.0));
    glass.push(box(x - 4.4, 27.2, gz - 4.8, x + 4.4, 30.4, gz + 4.8));
    roof.push(hip(x, 31.1, gz, 11.4, 12.2, 3.2));
    for (let k = -4; k <= 4; k += 2) dark.push(box(x + k - 0.08, 27.2, gz + 4.8, x + k + 0.08, 30.4, gz + 4.95), box(x + k - 0.08, 27.2, gz - 4.95, x + k + 0.08, 30.4, gz - 4.8));
    for (let k = 0; k < 6; k++) dark.push(box(x + s * 4.0 - 1.3, 4 + k * 3.8, gz - 2.6, x + s * 4.0 + 1.3, 4.25 + k * 3.8, gz + 2.6));
    dark.push(box(x + s * 5.2 - 0.1, 2, gz - 2.6, x + s * 5.2 + 0.1, 25, gz - 2.4), box(x + s * 5.2 - 0.1, 2, gz + 2.4, x + s * 5.2 + 0.1, 25, gz + 2.6));
    lamp(x - 4.2, 3.2, gz + 5.0, 4.2); lamp(x + 4.2, 3.2, gz + 5.0, 4.2);
  }
  con.push(box(gx - SPAN + 5, 27.0, gz - 1.8, gx + SPAN - 5, 27.7, gz + 1.8), box(gx - SPAN + 5, 30.0, gz - 1.8, gx + SPAN - 5, 30.5, gz + 1.8));
  glass.push(box(gx - SPAN + 5, 27.7, gz - 1.6, gx + SPAN - 5, 30.0, gz + 1.6));
  for (let x = gx - SPAN + 6.5; x < gx + SPAN - 5; x += 1.9) dark.push(box(x - 0.07, 27.7, gz - 1.7, x + 0.07, 30.0, gz + 1.7));
  con.push(box(gx - SPAN + 3.2, 15.5, gz - 1.0, gx + SPAN - 3.2, 23.0, gz + 1.0));
  for (let y = 16.8; y < 23; y += 1.5) dark.push(box(gx - SPAN + 3.2, y - 0.08, gz + 1.0, gx + SPAN - 3.2, y + 0.08, gz + 1.14));
  const gate = new THREE.Group();
  scene.add(gate);
  solid(con, '#a3adad', gate, false).material = grain(new THREE.MeshLambertMaterial({ color: css('#a3adad') }), {}, CONCRETE); solid(dark, '#5d7078', gate, false); solid(roof, '#587078', gate, false);
  const lit = new THREE.MeshBasicMaterial({ color: css('#f7c27a') });
  gate.add(new THREE.Mesh(merge(glass), lit));

  const boat = (x, z, yaw, k = 1) => {
    const L = 5.2, sec = [[-1, 0.86, 1.5], [-0.55, 1, 1.35], [0.1, 1, 1.45], [0.62, 0.72, 1.9], [1, 0.04, 2.7]], v = [], idx = [];
    for (const [t, w, h] of sec) v.push(t * L, -0.25, 0, t * L * 0.97, 0.2, w * 1.0, t * L, h, w * 1.55, t * L, h, -w * 1.55, t * L * 0.97, 0.2, -w * 1.0);
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    for (let i = 0; i < sec.length - 1; i++) { const a = i * 5, b = a + 5; quad(a, b, b + 1, a + 1); quad(a + 1, b + 1, b + 2, a + 2); quad(a + 3, b + 3, b + 4, a + 4); quad(a + 4, b + 4, b, a); quad(a + 2, b + 2, b + 3, a + 3); }
    idx.push(0, 1, 2, 0, 2, 3, 0, 3, 4);
    const hull = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    hull.setIndex(idx);
    const h = hull.toNonIndexed();
    h.computeVertexNormals();
    const g = new THREE.Group(), white = matte('#e9e3d4').clone();
    white.side = THREE.DoubleSide;
    g.add(new THREE.Mesh(h, white));
    solid([box(-3.2, 1.35, -1.05, -0.6, 3.3, 1.05), box(-3.5, 3.3, -1.25, -0.3, 3.5, 1.25)], '#e4dccb', g, false);
    solid([box(-3.25, 2.3, -1.08, -0.55, 2.95, 1.08)], '#2b4853', g, false);
    solid([box(-1.0, 3.5, -0.06, -0.88, 8.4, 0.06), box(2.4, 1.6, -0.05, 2.5, 5.4, 0.05), box(-3.6, 6.4, -0.04, -0.9, 6.5, 0.04)], '#5a4334', g, false);
    solid([box(-5.1, 0.55, -1.52, 0.6, 0.78, 1.52)], '#b93a1c', g, false);
    g.position.set(x, 0, z); g.rotation.y = yaw; g.scale.setScalar(k);
    g.userData.phase = x;
    scene.add(g);
    lamp(x, 7.0 * k, z, 1.6);
    return g;
  };
  const boats = [boat(-43.5, 40, 1.52, 0.9), boat(-74, -26, 2.2, 0.95), boat(-96, 6, 0.5, 0.9)];

  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap((l) => l.slice(0, 3)), 3));
  gg.setAttribute('size', new THREE.Float32BufferAttribute(lamps.map((l) => l[3]), 1));
  const px = { value: 1 };
  const glow = new THREE.Points(gg, print(GLOW_V, GLOW_F, { uPx: px }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  glow.frustumCulled = false;
  scene.add(glow);

  const light = (on) => { shops.forEach((s, i) => { onShop.value[i + 1] = on(s) ? 1 : 0; }); for (const u of units) if (u.shop) u.on.value = on(u.shop) ? 1 : 0; };
  return { scene, light, market, levels, units, ties, cloths, rod, signs, masses, boats, lit, px };
}
