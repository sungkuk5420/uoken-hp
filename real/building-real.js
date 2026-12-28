import * as THREE from '../vendor/three/three.module.min.js';
import { treads } from '../building3d.js';
import { colorOf, colors, heightsEst as H, linkRoofEst, main, mainEst as M, tex, west, westEst as W } from './facts.js';

export const toWorld = (plan, wing, x, y, h = 0) => [plan.wings[wing].offsetX + x, h, y];

export function woodStairs() {
  const { x: [x0, x1], y: [y0, y1], lowerEst: lower, upper, landingEst } = west.stairs;
  const run = (x1 - x0 - landingEst) / (lower + upper), rise = (H.floor2 - H.court) / (lower + upper);
  const flight = (from, n, base) => treads({ units: [] }, { up: 'east', rect: [from, y0, run * n, y1 - y0] }, n).map((t) => ({ rect: t.rect, h: base + t.h * rise * n }));
  const xa = x0 + run * lower, mid = H.court + rise * lower;
  return [...flight(x0, lower, H.court), { rect: [xa, y0, xa + landingEst, y1], h: mid, landing: true }, ...flight(xa + landingEst, upper, mid)];
}

const SHADE = { t: 1, w: 0.93, e: 0.88, s: 0.82, n: 0.78, b: 0.5 };
const STRIPES = ['boardMid', 'boardWhite', 'boardDark', 'boardMid', 'boardDark', 'boardWhite', 'boardDark'];

const AXIS = { t: [1, 1], b: [1, -1], e: [0, 1], w: [0, -1], s: [2, 1], n: [2, -1] };
const facing = ([a, b, c], n) => {
  const [i, sign] = AXIS[n], j = (i + 1) % 3, k = (i + 2) % 3;
  return ((b[j] - a[j]) * (c[k] - a[k]) - (b[k] - a[k]) * (c[j] - a[j])) * sign > 0;
};

export function realFaces(plan, { props = true } = {}) {
  const out = [];
  let wing = 'west', layer = 'f1', shop = null;
  const face = (mat, pts, n) => {
    const p = pts.map(([x, y, h]) => toWorld(plan, wing, x, y, h)).filter((v, i, all) => v.some((c, k) => Math.abs(c - all.at(i - 1)[k]) > 1e-6));
    if (p.length > 2) out.push({ layer, mat, shop, n, pts: facing(p, n) ? p : p.reverse() }); };
  const box = (m, [x0, y0, x1, y1], [h0, h1]) => {
    const of = (k) => (typeof m === 'string' ? m : k in m ? m[k] : m.all);
    const put = (k, pts) => { const mat = of(k); if (mat) face(mat, pts, k); };
    put('w', [[x0, y0, h0], [x0, y1, h0], [x0, y1, h1], [x0, y0, h1]]);
    put('e', [[x1, y1, h0], [x1, y0, h0], [x1, y0, h1], [x1, y1, h1]]);
    put('n', [[x1, y0, h0], [x0, y0, h0], [x0, y0, h1], [x1, y0, h1]]);
    put('s', [[x0, y1, h0], [x1, y1, h0], [x1, y1, h1], [x0, y1, h1]]);
    put('t', [[x0, y1, h1], [x1, y1, h1], [x1, y0, h1], [x0, y0, h1]]);
    put('b', [[x0, y0, h0], [x1, y0, h0], [x1, y1, h0], [x0, y1, h0]]);
  };
  const panel = (m, side, at, [a0, a1], [h0, h1], out_ = 0.03) => {
    const r = { w: [at - out_, a0, at, a1], e: [at, a0, at + out_, a1], n: [a0, at - out_, a1, at], s: [a0, at, a1, at + out_] }[side];
    box({ all: m, [{ w: 'e', e: 'w', n: 's', s: 'n' }[side]]: null }, r, [h0, h1]);
  };
  const beam = (m, p, q, w, t) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / d) * (w / 2), ny = ((q[0] - p[0]) / d) * (w / 2);
    const c = (o, s, u) => [o[0] + nx * s, o[1] + ny * s, o[2] + u], along = Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1]);
    face(m, [c(p, 1, t), c(q, 1, t), c(q, -1, t), c(p, -1, t)], 't');
    face(m, [c(p, -1, 0), c(q, -1, 0), c(q, 1, 0), c(p, 1, 0)], 'b');
    face(m, [c(p, 1, 0), c(q, 1, 0), c(q, 1, t), c(p, 1, t)], along ? (ny > 0 ? 's' : 'n') : nx > 0 ? 'e' : 'w');
    face(m, [c(q, -1, 0), c(p, -1, 0), c(p, -1, t), c(q, -1, t)], along ? (ny > 0 ? 'n' : 's') : nx > 0 ? 'w' : 'e');
    face(m, [c(p, -1, 0), c(p, 1, 0), c(p, 1, t), c(p, -1, t)], along ? 'w' : 'n');
    face(m, [c(q, 1, 0), c(q, -1, 0), c(q, -1, t), c(q, 1, t)], along ? 'e' : 's');
  };
  const crown = (m, axis, pts, base, [c0, c1]) => {
    const of = (k) => (typeof m === 'string' ? m : k in m ? m[k] : m.all), P = (a, c, h) => (axis === 'y' ? [c, a, h] : [a, c, h]);
    const [front, back] = axis === 'y' ? ['w', 'e'] : ['n', 's'];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, ha] = pts[i], [b, hb] = pts[i + 1];
      if (of(front)) face(of(front), axis === 'y' ? [P(a, c0, base), P(b, c0, base), P(b, c0, hb), P(a, c0, ha)] : [P(b, c0, base), P(a, c0, base), P(a, c0, ha), P(b, c0, hb)], front);
      if (of(back)) face(of(back), axis === 'y' ? [P(b, c1, base), P(a, c1, base), P(a, c1, ha), P(b, c1, hb)] : [P(a, c1, base), P(b, c1, base), P(b, c1, hb), P(a, c1, ha)], back);
      if (of('t')) face(of('t'), axis === 'y' ? [P(a, c0, ha), P(b, c0, hb), P(b, c1, hb), P(a, c1, ha)] : [P(a, c1, ha), P(b, c1, hb), P(b, c0, hb), P(a, c0, ha)], 't');
    }
  };
  const rail = (p, q, { post = 1.5, bars = 4, tall = 1.1, m = 'darkWood' } = {}) => {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / post)), at = (k) => p.map((v, i) => v + (q[i] - v) * k);
    for (let i = 0; i <= n; i++) { const [x, y, h] = at(i / n); box({ all: m, b: null }, [x - 0.05, y - 0.05, x + 0.05, y + 0.05], [h, h + tall]); }
    for (let i = 1; i <= bars; i++) beam(m, at(0).map((v, k) => (k === 2 ? v + (tall * i) / bars - 0.06 : v)), at(1).map((v, k) => (k === 2 ? v + (tall * i) / bars - 0.06 : v)), i === bars ? 0.12 : 0.05, i === bars ? 0.07 : 0.05);
  };
  const boards = (side, at, a, [h0, h1]) => { for (let h = h0, i = 0; h < h1 - 0.01; h += W.boardWall.stripe, i++) panel(STRIPES[i % STRIPES.length], side, at, a, [h, Math.min(h + W.boardWall.stripe, h1)], 0.02); };
  const lit = (id, f) => { shop = id; f(); shop = null; };
  const glazed = (side, at, a, h, mat = 'glass', bars = 0) => {
    panel('darkWood', side, at, [a[0] - 0.08, a[1] + 0.08], [h[0] - 0.06, h[1] + 0.08], 0.03);
    const n = bars + 1, w = (a[1] - a[0]) / n;
    for (let i = 0; i < n; i++) panel(mat, side, at, [a[0] + w * i + 0.03, a[0] + w * (i + 1) - 0.03], h, 0.05);
  };

  const { w: ww, d: wd } = plan.wings.west, nx0 = 4, ex0 = 16.9, ny1 = 7.7, uy0 = 16.5, ux0 = 4.6, C = H.court;
  layer = 'site';
  box({ t: 'asphalt', w: 'asphalt', n: 'asphalt', s: 'asphalt' }, [-7, -2, 0, wd + 2], [-0.2, 0]);
  box({ all: 'concrete', b: null }, [0, 0, ww, wd], [-0.2, 0.02]);
  box({ t: 'tile' }, [0, 10.4, 4, uy0], [0, 0.04]);
  const { steps, ramp, blueDeck } = W;
  steps.x.forEach((x, i) => box({ all: 'tile', b: null, e: null }, [x, steps.y[0], steps.x[i + 1] ?? ex0, steps.y[1]], [0, (C * (i + 1)) / 3]));
  box({ t: 'tile', w: 'tile' }, [ramp.x[1], ny1, ex0, steps.y[0]], [0, C]);
  face('tile', [[ramp.x[0], ramp.y[1], 0.03], [ramp.x[1], ramp.y[1], C], [ramp.x[1], ramp.y[0], C], [ramp.x[0], ramp.y[0], 0.03]], 't');
  crown('concrete', 'x', [[0.2, 0.25], [ramp.x[1], C + 0.2]], 0, [ramp.y[1], ramp.y[1] + 0.18]);
  rail([0.3, ramp.y[1] + 0.09, 0.2], [ramp.x[1], ramp.y[1] + 0.09, C + 0.2], { bars: 2, tall: 0.8, m: 'steel' });
  box({ all: 'boardDark', t: 'boardMid', b: null }, [blueDeck.x[0], blueDeck.y[0], blueDeck.x[1], blueDeck.y[1]], [0, blueDeck.h]);
  box({ all: 'boardDark', t: 'boardMid', b: null }, [blueDeck.step.x[0], blueDeck.step.y[0], blueDeck.step.x[1], blueDeck.step.y[1]], [0, blueDeck.h / 2]);

  layer = 'f1';
  box({ w: 'boardMid', s: 'boardMid', n: 'unseen', e: 'unseen', t: 'concrete' }, [nx0, 0, ww, ny1], [0, H.floor2]);
  box({ w: 'opening', s: 'unseen', e: 'unseen', t: 'concrete' }, [ex0, ny1, ww, uy0], [0, H.floor2]);
  const b = W.boardWall, nf = W.northFront;
  for (const a of W.north1f.boards) boards('w', nx0, a, [blueDeck.h, 3.6]);
  panel('boardMid', 'w', nx0, [0, ny1], nf.band, 0.06);
  boards('s', ny1, [nx0, ex0], b.h);
  lit('pudding', () => {
    glazed('w', nx0, W.north1f.window.y, W.north1f.window.h, 'glass', 1);
    glazed('w', nx0, W.north1f.door.y, W.north1f.door.h, 'opening', 1);
    glazed('s', ny1, b.signWindow.x, b.signWindow.h, 'navy', 1);
    glazed('s', ny1, b.opening.x, b.opening.h, 'opening');
  });
  panel('boardMid', 's', ny1, b.door.x, b.door.h, 0.05);
  glazed('s', ny1, b.cornerDoor.x, b.cornerDoor.h, 'opening');
  const aw = W.awning;
  face('awning', [[aw.x[0], aw.y[1], aw.h[0]], [aw.x[1], aw.y[1], aw.h[1]], [aw.x[1], aw.y[0], aw.h[1]], [aw.x[0], aw.y[0], aw.h[0]]], 't');
  box({ all: 'awning', e: 'navy' }, [aw.x[0] - 0.03, aw.y[0], aw.x[0], aw.y[1]], [aw.h[0] - 0.05, aw.h[0] + 0.03]);
  box({ all: 'navy' }, [aw.x[0] - 0.03, aw.y[0], aw.x[0], aw.y[1]], [aw.h[0] - 0.22, aw.h[0] - 0.05]);
  lit('zin', () => panel('opening', 'w', ex0, [8.6, 14.2], [C, 3.2], 0.04));
  panel('redBrown', 'w', ex0, [7.75, 10.2], [C, 2.9], 0.06);
  panel('awning', 'w', ex0, W.zin.noren.y, W.zin.noren.h, 0.12);
  box('navy', [16.6, W.zin.post[0], 16.8, W.zin.post[1]], [C, H.deckUnder]);
  panel('zinSign', 'w', 14.6, W.zin.sign.y, W.zin.sign.h, 0.08);

  layer = 'f2';
  const R = H.roofWest, rs = west.roofStairs, ro = west.roofOpeningEst;
  box({ w: 'clapboard', s: 'redBrown', n: 'unseen', e: 'unseen', t: 'roof' }, [nx0, 0, ww, ny1], [H.floor2, R]);
  box({ w: 'greyWall', s: 'pinkPanel', e: 'unseen', t: 'roof' }, [ex0, ny1, ww, rs.yEst[0]], [H.floor2, R]);
  for (let h = nf.clapboard[0]; h < nf.clapboard[1] - 0.1; h += 0.39) panel('clapboard', 'w', nx0, [0, ny1], [h, h + 0.34], 0.03);
  { let y = nf.windows.y[0];
    panel('cornice', 'w', nx0, [nf.windows.y[0] - 0.12, nf.windows.y[1] + 0.12], [nf.windows.h[0] - 0.12, nf.windows.h[1] + 0.12], 0.06);
    lit('west/201号', () => { for (const c of nf.windows.cols) { const w = (c * (nf.windows.y[1] - nf.windows.y[0])) / nf.windows.cols.reduce((s, v) => s + v); panel('glass', 'w', nx0, [y + 0.05, y + w - 0.05], nf.windows.h, 0.09); y += w; } }); }
  panel('cornice', 'w', nx0, [0, ny1], nf.sign, 0.05);
  panel('awning', 'w', nx0, [-0.05, ny1 - 0.1], [nf.sign[0] + 0.05, nf.sign[1] - 0.05], 0.2);
  lit('west/201号', () => { for (const g of [W.north2f.glass, W.north2f.glass2]) glazed('s', ny1, g.x, g.h, 'glass', 2); });
  panel('darkWood', 's', ny1, [W.north2f.glass.x[0] - 0.3, W.north2f.glass2.x[1] + 0.3], [6.95, 7.2], 0.25);
  lit('west/202号', () => { glazed('w', ex0, W.east2f.glass.y, W.east2f.glass.h, 'glass', 2); glazed('w', ex0, W.east2f.door.y, W.east2f.door.h); });
  panel('darkWood', 'w', ex0, [W.east2f.glass.y[0] - 0.3, W.east2f.door.y[1] - 0.4], [6.95, 7.15], 0.25);
  box('greyWall', [ex0, rs.yEst[0], ex0 + 0.2, ro.y[0]], [H.floor2, R]);
  box('greyWall', [ex0, ro.y[1], ex0 + 0.2, uy0], [H.floor2, R]);
  box('greyWall', [ex0, ro.y[0], ex0 + 0.2, ro.y[1]], [ro.h[1], R]);
  box({ n: 'pinkPanel', t: 'parapet', w: 'greyWall', e: 'unseen', s: 'unseen' }, [ex0, rs.yEst[1], ww, uy0], [H.floor2, R + 0.35]);
  box({ t: 'concrete' }, [ex0, rs.yEst[0], rs.xEst[0], rs.yEst[1]], [H.floor2 - 0.1, H.floor2]);
  for (const t of treads({ units: [] }, { up: 'east', rect: [rs.xEst[0], rs.yEst[0], rs.xEst[1] - rs.xEst[0], rs.yEst[1] - rs.yEst[0]] }, rs.stepsEst)) box({ w: 'pinkRiser', t: 'concrete' }, t.rect, [H.floor2, H.floor2 + (R - H.floor2) * t.h]);
  box({ t: 'roof', e: 'unseen' }, [rs.xEst[1], rs.yEst[0], ww, rs.yEst[1]], [H.floor2, R]);
  rail([rs.xEst[0], rs.yEst[1] - 0.12, H.floor2], [rs.xEst[1], rs.yEst[1] - 0.12, R], { bars: 2, m: 'pinkPanel' });

  const decks = plan.units.filter((u) => u.wing === 'west' && u.floor === 2 && u.kind === 'passage').map(({ rect: [x, y, w, d] }) => [x, y, x + w, y + d]);
  for (const r of decks) box({ all: 'redBrown', t: 'deck', b: 'awning', e: null }, r, [H.deckUnder, H.floor2]);
  const [north, east] = decks, F = H.floor2;
  for (let y = north[1] + 0.25; y < north[3]; y += 0.25) box({ t: 'darkWood' }, [north[0], y - 0.012, north[2], y + 0.012], [F, F + 0.012]);
  for (let x = east[0] + 0.25; x < east[2]; x += 0.25) box({ t: 'darkWood' }, [x - 0.012, east[1], x + 0.012, east[3]], [F, F + 0.012]);
  rail([north[0] + 0.06, north[1] + 0.1, F], [north[0] + 0.06, north[3] - 0.06, F]);
  rail([north[0] + 0.06, north[3] - 0.06, F], [east[0] + 0.06, north[3] - 0.06, F]);
  rail([east[0] + 0.06, north[3], F], [east[0] + 0.06, west.stairs.y[0], F]);
  for (const x of W.deckPosts) box({ all: 'awning', t: null, b: null }, [x - 0.08, north[3] - 0.25, x + 0.08, north[3] - 0.09], [0, H.deckUnder]);
  const pg = W.pergola;
  for (const x of pg.x) { box('darkWood', [x - 0.07, pg.y - 0.07, x + 0.07, pg.y + 0.07], [F, pg.h]); beam('darkWood', [x, ny1, pg.h + 0.7], [x, pg.y + 0.5, pg.h - 0.1], 0.1, 0.16); }
  for (const [y, h] of [[pg.y, pg.h], [8.9, pg.h + 0.33]]) beam('darkWood', [pg.x[0] - 0.3, y, h + 0.1], [pg.x.at(-1) + 0.6, y, h + 0.1], 0.1, 0.12);
  for (const [x, y] of [[11.9, 7.95], [12.4, 7.95], [16.65, 7.95], [16.65, 8.4]]) box({ all: 'steel', b: null }, [x - 0.14, y - 0.14, x + 0.14, y + 0.14], [6.9, 9.6]);

  layer = 'f1';
  const st = woodStairs(), [sy0, sy1] = west.stairs.y;
  for (const t of st) box('tread', [t.rect[0] - 0.02, sy0 + 0.1, t.rect[2] + 0.02, sy1 - 0.1], [t.h - 0.07, t.h]);
  const land = st.find((t) => t.landing), slopes = [[[west.stairs.x[0], C], [land.rect[0], land.h]], [[land.rect[0], land.h], [land.rect[2], land.h]], [[land.rect[2], land.h], [west.stairs.x[1], F]]];
  for (const [[xa, ha], [xb, hb]] of slopes) {
    for (const y of [sy0 + 0.45, sy1 - 0.45]) beam('stringer', [xa, y, ha - 0.32], [xb, y, hb - 0.32], 0.12, 0.24);
    for (const y of [sy0 + 0.06, sy1 - 0.06]) rail([xa, y, ha], [xb, y, hb]);
  }
  const rectOf = (id) => plan.units.filter((v) => v.shop === id && !v.part).slice(0, 1).map((v) => v.rect);
  for (const [x, y, w, d] of rectOf('crepe')) { const hi = 2.2;
    box({ all: 'mainCream', t: null, b: null }, [x + 0.2, y + 0.15, x + w, y + d - 0.05], [C, hi]);
    lit('crepe', () => panel('glass', 'n', y + 0.15, [x + 0.6, x + w - 0.4], [C + 0.95, hi - 0.25], 0.04));
    beam('boardMid', [x + 0.3, y - 0.1, hi - 0.1], [x + w - 0.1, y - 0.1, hi - 0.1], 0.6, 0.06); }

  layer = 'f1';
  const tw = W.tower, sl = W.slope, ty1 = tw.y[1];
  box({ w: 'stucco', n: 'stucco', e: 'unseen' }, [ux0, uy0, ww, ty1], [0, H.floor2]);
  box({ w: 'stucco', s: 'unseen', e: 'unseen' }, [ux0, ty1, ww, wd], [0, H.floor2]);
  layer = 'f2';
  box({ n: 'stucco', s: 'stucco', e: 'unseen', t: 'roof' }, [ux0 + 0.3, uy0, ww, ty1], [H.floor2, H.towerEave]);
  box({ s: 'unseen', e: 'unseen', t: 'roof' }, [ux0 + 0.3, ty1, ww, wd], [H.floor2, sl.h[1] - 0.2]);
  crown('stucco', 'y', tw.front, H.floor2, [ux0, ux0 + 0.3]);
  crown('stucco', 'y', [[sl.y[0], sl.h[0]], [sl.y[1], sl.h[1]]], H.floor2, [ux0, ux0 + 0.3]);
  { const cap = tw.front.map(([y, h]) => [y, h + 0.02]);
    for (let i = 0; i < cap.length - 1; i++) beam('stucco', [ux0 + 0.05, cap[i][0] - (i ? 0 : 0.12), cap[i][1]], [ux0 + 0.05, cap[i + 1][0] + (i === cap.length - 2 ? 0.12 : 0), cap[i + 1][1]], 0.5, 0.2);
    box({ all: 'stucco' }, [ux0 + 0.3, uy0 - 0.02, ww, uy0 + 0.25], [H.towerEave, H.towerEave + 0.12]); }
  { const { y, h: [lo, hi], half } = W.diamond, mid = (lo + hi) / 2, x = ux0 - 0.03;
    for (const [p, q] of [[[y, hi], [y + half, mid]], [[y + half, mid], [y, lo]], [[y, lo], [y - half, mid]], [[y - half, mid], [y, hi]]]) beam('stuccoText', [x, p[0], p[1] - 0.03], [x, q[0], q[1] - 0.03], 0.05, 0.07); }
  lit('umigohan', () => glazed('w', ux0, W.umigohanWindows.y, W.umigohanWindows.h, 'glass', 3));
  panel('signCream', 'w', ux0, W.umigohanSign.y, W.umigohanSign.h, 0.15);
  layer = 'f1';
  const cn = W.canopy;
  panel('mortar', 'w', ux0, [uy0, wd], [0, cn.h[0]], 0.03);
  lit('umigohan', () => { glazed('w', ux0 - 0.03, W.umigohanDoor.y, [0.06, W.umigohanDoor.h[1]], 'opening', 1); glazed('w', ux0 - 0.03, W.umigohanWindow.y, W.umigohanWindow.h, 'opening', 1); });
  panel('signCream', 'w', ux0 - 0.03, [17.35, 19.7], [2.6, 2.98], 0.1);
  face('awning', [[cn.x[0], cn.y[1], cn.h[0]], [cn.x[1], cn.y[1], cn.h[1]], [cn.x[1], cn.y[0], cn.h[1]], [cn.x[0], cn.y[0], cn.h[0]]], 't');
  box('awning', [cn.x[0] - 0.05, cn.y[0], cn.x[0], cn.y[1]], [cn.h[0] - 0.2, cn.h[0] + 0.02]);
  for (const y of [cn.y[0] + 0.1, cn.y[1] - 0.1]) box('darkWood', [cn.x[0], y - 0.05, cn.x[0] + 0.1, y + 0.05], [0, cn.h[0]]);

  layer = 'roof';
  const wall = (m, r, top) => box({ ...m, b: null }, r, [R, top]);
  const nt = H.northTop, et = H.eastTop, inner = 'parapet';
  wall({ all: 'cornice', e: inner }, [nx0, 0, nx0 + 0.25, ny1], nt);
  wall({ all: 'unseen', s: inner, t: 'parapet' }, [nx0 + 0.25, 0, ww, 0.25], nt);
  wall({ all: 'cornice', n: inner }, [nx0 + 0.25, ny1 - 0.25, ex0, ny1], nt);
  wall({ all: 'cornice', e: inner }, [ex0, ny1 - 0.25, ex0 + 0.25, uy0], et);
  wall({ all: 'unseen', w: inner, t: 'parapet' }, [ww - 0.25, 0.25, ww, uy0], nt);
  wall({ all: 'parapet' }, [ex0 + 0.25, rs.yEst[0] - 0.2, rs.xEst[1], rs.yEst[0]], nt);
  box({ all: 'cornice', e: null }, [nx0 - 0.3, -0.12, nx0, ny1 + 0.12], nf.cornice);
  panel('cornice', 's', ny1, [nx0, ex0], [W.north2f.cornice[0], nt], 0.12);
  panel('cornice', 'w', ex0, [ny1, uy0], [W.east2f.cornice[0], et], 0.12);
  box({ all: 'steel', b: null }, [18.6, 3, 21.6, 4.6], [R, R + 1.9]);
  for (let i = 0; i < 5; i++) box({ all: 'awning', b: null }, [7 + i * 1.7, 0.9, 7.9 + i * 1.7, 1.3], [R, R + 0.85]);
  box({ all: 'steel', b: null }, [11.7, 5.2, 13.2, 6.1], [R, R + 0.9]);
  beam('steel', [12, 5.6, R + 0.9], [12, ny1 + 0.2, R + 0.9], 0.35, 0.35);

  layer = 'f1';
  { const { x, y, h } = linkRoofEst, n = 8, at = (i) => [y[0] + ((y[1] - y[0]) * i) / n, h[0] + (h[1] - h[0]) * Math.sin((Math.PI * i) / n)];
    crown({ n: null, s: null, all: 'membrane' }, 'y', Array.from({ length: n + 1 }, (_, i) => at(i)), h[0] - 0.05, x);
    layer = 'site';
    box({ t: 'concrete' }, [ww, 0, x[1], wd - 2], [-0.1, 0.01]); }

  wing = 'main';
  const { w: mw, d: md } = plan.wings.main, [py0, py1] = main.passage.y, bx = 12.7, M2 = H.mainFloor2, top = H.mainTop, fr = M.frame;
  layer = 'site';
  box({ t: 'concrete', s: 'concrete', n: 'concrete' }, [0, 0, mw, md], [-0.2, 0.02]);
  box({ t: 'paving', e: 'paving', n: 'paving', s: 'paving' }, [mw, -2, mw + 6, md + 2], [-0.2, 0]);
  layer = 'f1';
  box({ s: 'knotWood', n: 'unseen', w: 'unseen', e: 'mainWall', t: 'concrete' }, [0, 0, bx, py0], [0, M2]);
  lit('fuwafuwa', () => { panel('opening', 'e', bx, [5.9, 11.5], [0, 3.1], 0.04); glazed('e', bx, [1.2, 4.6], [1, 2.4]); });
  for (const u of plan.units.filter((v) => v.shop === 'gotetsu')) { const [x, y, w, d] = u.rect; box({ n: 'awning', e: 'mainWall', s: 'unseen', w: 'unseen', t: 'concrete' }, [x, y, x + w, y + d], [0, M2 - 0.02]); }
  lit('gotetsu', () => panel('darkWood', 'n', py1, [5.4, 7.6], [0, 2.3], 0.08));
  panel('mortar', 'n', py1, [0.3, 11.8], [0, 0.55], 0.12);
  for (const [x, y, , d] of rectOf('tsuboimo')) {
    box({ all: 'knotWood', w: null, t: null, s: 'mainWall' }, [x, y, M.tsuboFrontX, y + d], [0, 3.5]);
    lit('tsuboimo', () => { panel('opening', 'e', M.tsuboFrontX, [y + 0.3, y + d - 0.4], [0.9, 2.4], 0.04); panel('opening', 'n', y, [x + 0.4, M.tsuboFrontX - 0.3], [0.9, 2.4], 0.04); });
    panel('signCream', 'e', M.tsuboFrontX, [y + 0.2, y + 1.6], [2.55, 3.2], 0.08); }
  box({ all: 'mainCream', b: 'concrete' }, [6.3, py0, bx, 18.3], [M2 - 0.3, M2]);
  box({ all: 'mainCream', b: 'membrane', t: 'membrane' }, [bx, py0, M.creamWall.x, 18.3], [M2 - 0.25, M2 - 0.1]);
  box({ all: 'mainCream', b: 'concrete', t: 'concrete' }, [bx, 5.7, M.creamWall.x, py0], [M2 - 0.35, M2 - 0.1]);
  box('mainCream', [M.creamWall.x, M.creamWall.y[0], M.creamWall.x + 0.2, M.creamWall.y[1]], M.creamWall.h);
  box({ all: 'mainCream', e: 'signCream' }, [M.creamWall.x + 0.15, M.greenSign.y[0], M.creamWall.x + 0.4, M.greenSign.y[1]], M.greenSign.h);
  { const [a, c] = M.yellowLow.y, h = M.yellowLow.h;
    box('yellowLow', [mw - 0.35, a, mw - 0.1, c], [0, h]);
    rail([mw - 0.22, a, h], [mw - 0.22, c, h], { bars: 3, tall: M.yellowLow.rail - h, post: 0.6 }); }

  layer = 'f2';
  box({ all: 'unseen', e: 'mainWall', t: 'roof', s: 'mainWall' }, [0, 0, bx, py0], [M2, top]);
  box({ all: 'unseen', e: 'mainWall', t: 'roof', n: null }, [0, py0, 6.3, 18.3], [M2, top]);
  box({ all: 'mainWall', t: 'roof', n: null }, [0, py0, 6.3, py1], [3.2, M2]);
  lit('fuwafuwa', () => { for (const [a, c, lo, hi] of M.windows2f.list) glazed('e', bx, [a, c], [lo, hi]); });
  box({ all: 'mainCream', t: 'stairTile' }, [6.3, py0, 7.7, 18.5], [M2 - 0.1, M2 + 0.02]);

  layer = 'f1';
  for (const [a, c] of fr.columns) {
    box({ all: 'frame', b: null }, [fr.front[0], a, fr.front[1], c], [0, top]);
    box('frame', [bx, a, fr.front[0], c], [H.frameBeam, top]);
  }
  fr.columns.slice(1).forEach(([a], i) => box({ all: 'frame', n: null, s: null }, [fr.front[0], fr.columns[i][1], fr.front[1], a], [H.frameBeam, top]));
  { const [a, c] = fr.columns.at(-1);
    box({ all: 'frame', b: null }, [fr.backX[0], a, fr.backX[1], c], [M2, top]);
    box('frame', [fr.backX[0], py0, fr.backX[1], a], [H.frameBeam, top]);
    box('frame', [6.3, a, fr.backX[0], c], [H.frameBeam, top]); }

  { const [a, c] = M.arch.y, x = M.arch.x, m = (a + c) / 2, half = (c - a) / 2, n = 16, up = H.archTop - H.archSpring;
    const arc = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI - (Math.PI * i) / n; return [m + half * Math.cos(t), H.archSpring + up * Math.sin(t)]; });
    crown('archCream', 'y', arc, H.archSpring, [x, x + 0.12]);
    const wave = arc.map(([y, h]) => { const k = (c - y) / (c - a); return [y, Math.min(h - 0.04, H.archSpring + 0.12 + 0.95 * Math.max(0, Math.sin(Math.max(0, (k - 0.35) / 0.65) * Math.PI * 0.62)) + 0.16 * Math.max(0, 0.3 - k))]; });
    crown({ all: null, e: 'archWave' }, 'y', wave, H.archSpring, [x, x + 0.14]);
    box({ all: 'archWave', w: 'mainCream' }, [x, a - 0.05, x + 0.14, c + 0.05], [H.archBase, H.archSpring]);
    box({ all: 'mainCream', b: null }, [x + 0.14, a + 0.1, x + 0.17, a + 3.3], [H.archBase + 0.1, H.archSpring - 0.04]);
    const { y, h, r } = M.wheel, ring = (rr, mat, xx) => face(mat, Array.from({ length: 16 }, (_, i) => [xx, y - rr * Math.cos((i * Math.PI) / 8), h + rr * Math.sin((i * Math.PI) / 8)]), 'e');
    for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 4 + 0.2, d = [Math.cos(t) * r * 1.25, Math.sin(t) * r * 1.25]; beam('darkWood', [x + 0.22, y - d[0], h - d[1]], [x + 0.22, y + d[0], h + d[1]], 0.05, 0.05); }
    ring(r, 'darkWood', x + 0.26);
    ring(r * 0.72, 'archCream', x + 0.28); }

  const ys = plan.units.find((u) => u.wing === 'main' && u.floor === 1 && u.kind === 'stairs' && u.up === 'west'), [sx, sy, sw, sd] = ys.rect;
  for (const t of treads(plan, ys, 18)) box({ all: 'stairTile', b: null }, t.rect, [0, M2 * t.h]);
  box({ all: 'mainWall', t: 'stairTile' }, [6.3, sy, sx, sy + sd], [0, M2]);
  crown('yellow', 'x', [[6.15, M2 + 1.1], [sx, M2 + 1.1], [sx + sw + 0.5, 1]], 0, [sy + sd, sy + sd + 0.16]);
  box('yellow', [6.15, sy, 6.3, sy + sd], [M2, M2 + 1.1]);
  const back = plan.units.find((u) => u.wing === 'main' && u.floor === 2 && u.up === 'turn');
  for (const t of treads(plan, back, 16)) box('concrete', t.rect, [Math.max(0, M2 * t.h - (t.top ? 0.25 : 0.4)), M2 * t.h]);

  if (props) {
    layer = 'props';
    const c = M.container, [cx0, cx1] = c.x, [cy0, cy1] = c.y, bandColors = ['stripeR', 'stripeO', 'stripeY', 'stripeG', 'stripeB', 'stripeV'];
    box('opening', [cx0, cy0, cx1, cy1], c.h);
    const n = 24, w = (cy1 - cy0 - 0.2) / n;
    for (let i = 0; i < n; i++) panel(bandColors[(n - 1 - i) % 6], 'e', cx1, [cy0 + 0.1 + w * i, cy0 + 0.1 + w * (i + 1) - 0.04], [c.h[0] + 0.1, c.h[1] - 0.1], 0.02);
    panel('awning', 'e', cx1, [cy0 + 0.45, cy1 - 0.45], [1.05, 2.5], 0.06);
    const d = M.disc;
    face('awning', Array.from({ length: 20 }, (_, i) => [d.x + 0.35, d.y - d.r[0] * Math.cos((i * Math.PI) / 10), d.h + d.r[1] * Math.sin((i * Math.PI) / 10)]), 'e');
  }
  return out;
}

const stripeColors = { stripeR: '#c4242e', stripeO: '#ef7d1f', stripeY: '#f2cf17', stripeG: '#4aa63c', stripeB: '#3b7fc0', stripeV: '#8a62ad' };

const hexOf = (name) => (colors[name] ? colorOf(name) : stripeColors[name] ?? null);

export function buildReal(plan, { props = true, textures = null } = {}) {
  const groups = new Map();
  for (const f of realFaces(plan, { props })) {
    const key = [f.layer, f.mat, f.shop ?? ''].join('|');
    if (!groups.has(key)) groups.set(key, { layer: f.layer, material: f.mat, shop: f.shop, pos: [], nor: [], uv: [], col: [] });
    const g = groups.get(key), v = f.pts.map((p) => new THREE.Vector3(...p));
    const n = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).normalize();
    const uv = (p) => (Math.abs(n.y) > 0.7 ? [p.x, -p.z] : Math.abs(n.x) > Math.abs(n.z) ? [p.z * -Math.sign(n.x), p.y] : [p.x * Math.sign(n.z), p.y]);
    const s = SHADE[f.n];
    for (let i = 1; i < v.length - 1; i++) for (const p of [v[0], v[i], v[i + 1]]) { g.pos.push(p.x, p.y, p.z); g.nor.push(n.x, n.y, n.z); g.uv.push(...uv(p)); g.col.push(s, s, s); }
  }
  const group = new THREE.Group(), materials = {}, meshes = [], layers = {};
  for (const g of groups.values()) {
    const geo = new THREE.BufferGeometry();
    for (const [name, data, n] of [['position', g.pos, 3], ['normal', g.nor, 3], ['uv', g.uv, 2], ['color', g.col, 3]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
    materials[g.material] ??= Object.assign(new THREE.MeshBasicMaterial({ color: hexOf(g.material), vertexColors: true, side: THREE.DoubleSide }), { name: g.material });
    const mesh = new THREE.Mesh(geo, materials[g.material]);
    mesh.name = [g.layer, g.material, g.shop].filter(Boolean).join('/');
    mesh.userData = { layer: g.layer, material: g.material, shop: g.shop };
    layers[g.layer] ??= group.add(Object.assign(new THREE.Group(), { name: g.layer })).children.at(-1);
    layers[g.layer].add(mesh);
    meshes.push(mesh);
  }
  if (textures) {
    const map = new THREE.TextureLoader().load(textures + tex.boards.file), { x, h, wall } = tex.boards;
    map.colorSpace = THREE.SRGBColorSpace;
    materials.texBoards = Object.assign(new THREE.MeshBasicMaterial({ map, color: '#ffffff' }), { name: 'texBoards' });
    materials.texWindow = Object.assign(materials.texBoards.clone(), { name: 'texWindow' });
    for (const [material, shop, ax, ah, out] of [['texBoards', null, x, h, 0.07], ['texWindow', 'pudding', W.boardWall.signWindow.x, W.boardWall.signWindow.h, 0.08]]) {
      const geo = new THREE.PlaneGeometry(ax[1] - ax[0], ah[1] - ah[0]), uv = geo.attributes.uv;
      const at = (v, [lo, hi], [a, b]) => (lo + (hi - lo) * v - a) / (b - a);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, at(uv.getX(i), ax, x), at(uv.getY(i), ah, h));
      const m = new THREE.Mesh(geo, materials[material]);
      m.position.set((ax[0] + ax[1]) / 2, (ah[0] + ah[1]) / 2, wall.y + out);
      m.name = `f1/${material}`;
      m.userData = { layer: 'f1', material, shop };
      layers.f1.add(m);
      meshes.push(m);
    }
  }
  const box = new THREE.Box3().setFromObject(group);
  return {
    group, materials, meshes, layers,
    center: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()),
    repaint(make) {
      for (const name of Object.keys(materials)) { const m = make(name, hexOf(name), materials[name]); if (m) { materials[name] = m; m.name = name; } }
      for (const m of meshes) m.material = materials[m.userData.material];
    },
    dispose() { for (const m of meshes) m.geometry.dispose(); for (const m of Object.values(materials)) { m.map?.dispose(); m.dispose(); } },
  };
}
