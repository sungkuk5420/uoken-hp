import { plan, shops } from '../data.js';
import { heightsEst as H, mainEst, westEst } from '../real/facts.js';

export const EYE = 1.58;
const M = plan.wings.main.offsetX;
export const floorY = (floor, x = 0) => (floor < 2 ? 0 : x < M - 3 ? H.floor2 : H.mainFloor2);
export const topOf = (u) => (u.shop === 'crepe' ? 2.2 : u.floor > 1 ? (u.wing === 'main' ? H.mainTop : H.roofWest) : u.wing === 'main' ? H.mainFloor2 : H.floor2);
export const QUAY = [-15, -14, 53, 34];
const { steps, ramp, blueDeck } = westEst;
export const BLOCKS = {
  north: [4.5, -9.5, 13, -1.6], south: [6, 22.5, 20, 30],
  ivy: [M + 1, 22, M + 18.3, 22.4],
  container: [M + mainEst.container.x[0], mainEst.container.y[0], M + mainEst.container.x[1], mainEst.container.y[1]],
  cream: [11.95, 11.15, 12.25, 11.45],
  deckN: [blueDeck.x[0], blueDeck.y[0], blueDeck.x[1], blueDeck.y[0]], deckS: [blueDeck.x[0], blueDeck.y[1], blueDeck.x[1], blueDeck.y[1]],
  deckNW: [blueDeck.x[0], blueDeck.y[0], blueDeck.x[0], blueDeck.step.y[0]], deckSW: [blueDeck.x[0], blueDeck.step.y[1], blueDeck.x[0], blueDeck.y[1]],
  rampWall: [0.2, ramp.y[1], ramp.x[1], ramp.y[1] + 0.18],
  tables: [7.75, 8.95, 14.25, 9.5], longTable: [M + 15.6, 16.7, M + 17.45, 18],
  eaves: [M + 5.1, 15.38, M + 7.9, 16.1],
  stairWall: [M + 12, 19.8, M + 12.5, 19.96],
  lowWall: [M + 17.95, mainEst.yellowLow.y[0], M + 18.2, mainEst.yellowLow.y[1]],
  ...Object.fromEntries(mainEst.frame.columns.map(([a, b], i) => [`column${i}`, [M + mainEst.frame.front[0], a, M + mainEst.frame.front[1], b]])),
  ...Object.fromEntries([[4.35, 10.03], [8.5, 10.03], [12.7, 10.03], [2.05, 16.8], [2.05, 21.9]].map(([x, z], i) => [`post${i}`, [x - 0.07, z - 0.07, x + 0.07, z + 0.07]])),
};
export function groundAt(floor, x, z) {
  if (floor > 1) return floorY(floor, x);
  if (x > 0 && x < 24.6 && z > ramp.y[0] && z < steps.y[1]) {
    if (z < ramp.y[1] + 0.1) return Math.min(1, x / ramp.x[1]) * H.court;
    return (steps.x.filter((v) => x > v).length / 3) * H.court;
  }
  const on = (d) => x > d.x[0] && x < d.x[1] && z > d.y[0] && z < d.y[1];
  return on(blueDeck) ? blueDeck.h : on(blueDeck.step) ? blueDeck.h / 2 : 0;
}

const OPEN = ['court', 'passage'];
export const world = (u, off = plan.wings[u.wing].offsetX) => { const [x, y, w, d] = u.rect; return [x + off, y, x + off + w, y + d]; };
export const isSolid = (u) => !OPEN.includes(u.kind) && u.kind !== 'stairs';
const inside = (r, x, z, pad = 0) => x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad;

const wallOf = (u) => { const r = world(u), front = u.wing === 'main' && r[2] > M + 18 ? M + (r[1] < 12 ? mainEst.windows2f.x : mainEst.tsuboFrontX) : r[2]; return [r[0], r[1], front, r[3]]; };
const BLOCKED = [...plan.units.filter((u) => u.floor === 1 && (isSolid(u) || u.kind === 'stairs')).map(wallOf), ...Object.values(BLOCKS)];
const WALLS2 = plan.units.filter((u) => u.floor > 1 && isSolid(u) && !(u.wing === 'main' && u.part)).map((u) => world(u));
const POSTS2 = westEst.pergola.x.map((x) => [x - 0.07, westEst.pergola.y - 0.07, x + 0.07, westEst.pergola.y + 0.07]);
export function canStand(floor, x, z, pad = 0.3) {
  if (floor === 1) return inside(QUAY, x, z, -pad) && !BLOCKED.some((r) => inside(r, x, z, pad));
  if (POSTS2.some((r) => inside(r, x, z, pad))) return false;
  const way = plan.units.filter((u) => u.floor === floor && u.kind === 'passage').map((u) => world(u));
  return [[-pad, 0], [pad, 0], [0, -pad], [0, pad]].every(([dx, dz]) => way.some((r) => inside(r, x + dx, z + dz, 0.01)));
}
const clearAhead = (x, z, dx, dz, m) => { const l = Math.hypot(dx, dz); for (let t = 0; t <= m; t += 0.2) if (!canStand(1, x + (dx / l) * t, z + (dz / l) * t)) return false; return true; };
const SIGHT = 0.9;
const sees = (x, z, dx, dz) => { const l = Math.hypot(dx, dz); for (let t = 0; t <= SIGHT + 0.01; t += 0.05) if (!canStand(1, x + (dx / l) * t, z + (dz / l) * t, 0)) return false; return true; };
const SIGHT2 = 1.6;
const toWall2 = (x, z, dx, dz) => { const l = Math.hypot(dx, dz) || 1; let t = 0; while (t < SIGHT2 && !WALLS2.some((r) => inside(r, x + (dx / l) * t, z + (dz / l) * t))) t += 0.05; return t; };
export function step(floor, [x, z], [dx, dz], face = [dx, dz]) {
  if (floor === 1) {
    const ahead = canStand(1, x, z, 0.9) ? 2 : 0.6, main = Math.abs(dx) > Math.abs(dz) ? [dx, 0] : [0, dz], rest = main[0] ? [0, dz] : [dx, 0];
    const far = ([a, b]) => (a || b) && canStand(1, x + a, z + b, 0.9), near = ([a, b]) => (a || b) && clearAhead(x + a, z + b, a, b, ahead) && (sees(x + a, z + b, dx, dz) || !sees(x, z, dx, dz));
    const d = [[[dx, dz], far], [main, far], [[dx, dz], near], [main, near], [rest, far], [rest, near]].find(([v, ok]) => ok(v))?.[0] ?? [0, 0];
    return [x + d[0], z + d[1]];
  }
  const left = toWall2(x, z, ...face), [a, b] = [[dx, dz], [dx, 0], [0, dz]].find(([a, b]) => canStand(floor, x + a, z + b) && toWall2(x + a, z + b, ...face) >= left) ?? [0, 0];
  return [x + a, z + b];
}

export function route(floor, from, to) {
  const G = 0.6, clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2); for (let i = 1; i < n; i++) if (!canStand(floor, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
  if (clear(from, to)) return [];
  const near = ([x, z]) => { const c = [Math.round(x / G), Math.round(z / G)], all = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const p = [(c[0] + i) * G, (c[1] + j) * G]; if (canStand(floor, ...p) && clear([x, z], p)) all.push([Math.hypot(p[0] - x, p[1] - z), c[0] + i, c[1] + j]); } return all.sort((a, b) => a[0] - b[0])[0]?.slice(1); };
  const a = near(from), b = near(to); if (!a || !b) return [];
  const came = new Map([[a.join(), null]]), queue = [a];
  for (let n = 0; n < queue.length && !came.has(b.join()); n++) {
    const [i, j] = queue[n];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = [i + di, j + dj], k = c.join(); if (!came.has(k) && canStand(floor, c[0] * G, c[1] * G)) { came.set(k, [i, j]); queue.push(c); } }
  }
  if (!came.has(b.join())) return [];
  const path = [to]; for (let c = b; c; c = came.get(c.join())) path.push([c[0] * G, c[1] * G]); path.push(from); path.reverse();
  const out = []; for (let i = 0; i < path.length - 1;) { let j = path.length - 1; while (j > i + 1 && !clear(path[i], path[j])) j--; out.push(path[j]); i = j; }
  return out.slice(0, -1);
}

const FAR = 50;
const ALLEY = [23, -2, M - 0.4, 21];
export function apart(floor, from, to) {
  const pts = [from, ...route(floor, from, to), to];
  if (pts.reduce((sum, p, i) => sum + (i && Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])), 0) > FAR) return true;
  return pts.some((p, i) => i && Array.from({ length: 41 }, (_, k) => pts[i - 1].map((v, n) => v + ((p[n] - v) * k) / 40)).some(([x, z]) => inside(ALLEY, x, z)));
}

export function side(rect, key) {
  const [x0, z0, x1, z1] = rect;
  const f = {
    s: { o: [x0, z1], u: [1, 0], n: [0, 1], len: x1 - x0, rot: 0 },
    n: { o: [x1, z0], u: [-1, 0], n: [0, -1], len: x1 - x0, rot: Math.PI },
    e: { o: [x1, z1], u: [0, -1], n: [1, 0], len: z1 - z0, rot: Math.PI / 2 },
    w: { o: [x0, z0], u: [0, 1], n: [-1, 0], len: z1 - z0, rot: -Math.PI / 2 },
  }[key];
  return { ...f, key, at: (u, y, n) => [f.o[0] + f.u[0] * u + f.n[0] * n, y, f.o[1] + f.u[1] * u + f.n[1] * n] };
}
export function openRuns(unit, key) {
  const s = side(world(unit), key);
  const walls = plan.units.filter((o) => o !== unit && o.floor === unit.floor && isSolid(o)).map((o) => world(o));
  const runs = [];
  let from = null;
  const n = Math.round(s.len / 0.1);
  for (let i = 0; i <= n; i++) {
    const [x, , z] = s.at(Math.min((i + 0.5) * 0.1, s.len), 0, 0.3);
    const free = i < n && !walls.some((r) => inside(r, x, z));
    if (free) from ??= i * 0.1;
    else if (from !== null) { if (i * 0.1 - from > 0.5) runs.push([from, Math.min(i * 0.1, s.len)]); from = null; }
  }
  return runs;
}

export const SPOTS = {
  1: [
    [-11.4, 12], [-3.6, 3.4], [-3.6, 11.4], [-3.6, 19], [1.4, 13.6], [7.4, 12.4], [14.6, 10.6], [15.8, 15.4],
    [-3.6, 31.6], [16, 32], [M + 4, 32], [M + 21.6, 26], [M + 22, 16.9], [M + 23, 5], [M + 16, 14.1], [M + 10, 14.1], [M + 4, 14.1], [M + 15.4, 20.2],
  ],
  2: [[15.75, 15], [15.75, 11.8], [14, 9], [9.5, 9], [5.4, 9], [M + 7, 14.8], [M + 7, 17.4]],
};
export const FRONT = {
  pudding: { floor: 1, at: [-3.4, 4.6], look: [4, 2.5, 4.3] },
  zin: { floor: 1, at: [9.8, 13], look: [15.4, 2.7, 12.1] },
  umigohan: { floor: 1, at: [-3.4, 19], look: [4.6, 2.9, 19.2] },
  crepe: { floor: 1, at: [10.8, 11], look: [12.9, 1.7, 14.2] },
  tsuboimo: { floor: 1, at: [M + 19.6, 16.6], look: [M + 14.6, 1.9, 17] },
  gotetsu: { floor: 1, at: [M + 12.8, 13.15], look: [M + 8.47, 1.7, 16] },
  fuwafuwa: { floor: 1, at: [M + 23, 3.8], look: [M + 17.7, 3.35, 3.8] },
};
export const ENTRY = { floor: 1, at: [1.2, 13.6], look: [13.2, 2.9, 11.6] };
const HOME = {
  west: { 1: ENTRY, 2: { floor: 2, at: [8.6, 9], look: [16.9, 5.5, 11.2] } },
  main: { 1: { floor: 1, at: [M + 22, 16.9], look: [M + 15, 2.9, 15] }, 2: { floor: 2, at: [M + 7, 17.4], look: [M + 6.9, 5.2, 12.2] } },
};
export const homeOf = (floor, x) => HOME[x > 24 ? 'main' : 'west'][floor];
export const FACES = {
  pudding: ['w', 's'], zin: ['w'], umigohan: ['w'], crepe: ['n'], tsuboimo: ['e', 'n'], gotetsu: ['n'], fuwafuwa: ['e'],
};

function openFront(id) {
  const units = plan.units.filter((u) => u.shop === id), floor = Math.min(...units.map((u) => u.floor));
  const runs = units.filter((u) => u.floor === floor).flatMap((u) => ['s', 'w', 'e', 'n'].flatMap((key) => openRuns(u, key).map(([a, b]) => ({ f: side(world(u), key), mid: (a + b) / 2, len: b - a }))));
  for (const { f, mid } of runs.sort((a, b) => b.len - a.len)) {
    let at = null;
    for (let d = 0.6; d < 4.4; d += 0.1) { const [x, , z] = f.at(mid, 0, d); if (!canStand(floor, x, z) || (floor === 1 && inside(ALLEY, x, z))) break; at = [x, z]; }
    if (at) return { key: f.key, floor, at, look: f.at(mid, floorY(floor, at[0]) + 1.9, 0) };
  }
  return null;
}
export function seatOf(id) {
  if (FRONT[id]) return id;
  const near = (u, [x, , z]) => { const r = world(u); return Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3])); };
  const units = plan.units.filter((u) => u.shop === id && u.floor === 1);
  return Object.keys(FRONT).filter((k) => !shops.some((s) => s.id === k)).flatMap((k) => units.map((u) => [near(u, FRONT[k].look), k])).filter(([d]) => d < 1.8).sort((a, b) => a[0] - b[0])[0]?.[1] ?? id;
}
export const frontOf = (id) => FRONT[seatOf(id)] ?? openFront(id) ?? ENTRY;
export const facesOf = (id) => FACES[seatOf(id)] ?? [openFront(id)?.key ?? 's'];

export const DAY = [8, 19];
const JST = 9 * 3600e3;
export const hourOf = (now = new Date()) => { const d = new Date(now.getTime() + JST); return d.getUTCHours() + d.getUTCMinutes() / 60; };
export function dateAt(hour, now = new Date()) {
  const midnight = Math.floor((now.getTime() + JST) / 864e5) * 864e5 - JST;
  return new Date(midnight + Math.round(hour * 60) * 60e3);
}
export const clock = (hour) => { const m = Math.round(hour * 60); return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; };
export function everyMinute(fn) { const wait = () => setTimeout(() => { fn(); wait(); }, 60000 - (Date.now() % 60000) + 50); wait(); }
export const hourNumber = (hm) => Number(hm.slice(0, 2)) + Number(hm.slice(3)) / 60;

const KEYS = [
  { h: 0, top: '#06182b', mid: '#0c2c47', low: '#1c4a63', hill: '#0a2135', fuji: '#17364f', snow: '#8fa6b3', sea: '#06192a', sun: '#8fb0cf', power: 0.35, amb: '#4f7391', fill: 0.75, night: 1 },
  { h: 5.2, top: '#0d2f4d', mid: '#28607a', low: '#d99a72', hill: '#12304a', fuji: '#24506c', snow: '#e3b9a0', sea: '#0c2b43', sun: '#e8b28c', power: 0.5, amb: '#7d9aa9', fill: 0.95, night: 0.9 },
  { h: 7, top: '#4d97b1', mid: '#a9d0c9', low: '#f7dca9', hill: '#3c7078', fuji: '#5b93a6', snow: '#fff3df', sea: '#1c6a7f', sun: '#ffd49a', power: 2.1, amb: '#e8eadb', fill: 1.5, night: 0.12 },
  { h: 10, top: '#1f7ea6', mid: '#7cc0c9', low: '#f3efd6', hill: '#35716f', fuji: '#3f84a3', snow: '#fffaf0', sea: '#146680', sun: '#fff1d6', power: 2.05, amb: '#f2f2e6', fill: 1.6, night: 0 },
  { h: 14, top: '#1f7ea6', mid: '#86c2c4', low: '#f6ecca', hill: '#35716f', fuji: '#3f84a3', snow: '#fffaf0', sea: '#146680', sun: '#ffeecb', power: 2.05, amb: '#f2f0e0', fill: 1.6, night: 0 },
  { h: 15.6, top: '#2b7896', mid: '#a4c4b0', low: '#f8cf83', hill: '#376463', fuji: '#4a8095', snow: '#fff0d8', sea: '#17607a', sun: '#ffd391', power: 2.3, amb: '#f0e2c6', fill: 1.5, night: 0.18 },
  { h: 16.7, top: '#186679', mid: '#ecc489', low: '#e5522c', hill: '#1d4358', fuji: '#2a5d78', snow: '#f8c49c', sea: '#0f4058', sun: '#ff9a55', power: 1.6, amb: '#cdb8a8', fill: 1.35, night: 0.6 },
  { h: 17.6, top: '#0b3454', mid: '#23667f', low: '#dd6a3e', hill: '#0f2c43', fuji: '#1c4763', snow: '#c99d8b', sea: '#0a2a42', sun: '#d98a68', power: 0.6, amb: '#6f8b9c', fill: 0.95, night: 0.9 },
  { h: 19, top: '#071d33', mid: '#0f3855', low: '#28627a', hill: '#0a2338', fuji: '#183a55', snow: '#93a9b5', sea: '#071e32', sun: '#8fb0cf', power: 0.4, amb: '#55798f', fill: 0.8, night: 1 },
  { h: 24, top: '#06182b', mid: '#0c2c47', low: '#1c4a63', hill: '#0a2135', fuji: '#17364f', snow: '#8fa6b3', sea: '#06192a', sun: '#8fb0cf', power: 0.35, amb: '#4f7391', fill: 0.75, night: 1 },
];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export function skyAt(hour) {
  const h = ((hour % 24) + 24) % 24;
  const i = KEYS.findIndex((k, n) => h >= k.h && h < KEYS[n + 1].h);
  const a = KEYS[i], b = KEYS[i + 1], t = (h - a.h) / (b.h - a.h);
  return Object.fromEntries(Object.keys(a).filter((k) => k !== 'h').map((k) => [k,
    typeof a[k] === 'string' ? hex(rgb(a[k]).map((v, n) => v + (rgb(b[k])[n] - v) * t)) : a[k] + (b[k] - a[k]) * t]));
}
export function sunAt(hour) {
  const t = Math.min(Math.max((hour - 6) / 11.4, 0.06), 0.94) * Math.PI;
  const v = hour < 5.5 || hour > 18 ? [-0.5, 0.8, 0.6] : [Math.cos(t), Math.sin(t) * 0.75 + 0.1, 0.62];
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
}
