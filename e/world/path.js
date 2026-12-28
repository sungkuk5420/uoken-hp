export const QUAY = 1.2;
export const ORIGIN = [23.45, 11];
export const at = (x, y, h) => [x - ORIGIN[0], h + QUAY, y - ORIGIN[1]];
const inMain = (x, y, h) => at(x + 28.6, y, h);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, f) => a * (1 - f) + b * f;
const lerp3 = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));

export const GATE = [-69, -78];

export function locate(y, anchors) {
  if (y <= anchors[0][1]) return { i: 0, f: 0 };
  for (let i = 1; i < anchors.length; i++) {
    if (y < anchors[i][0]) return { i: i - 1, f: smooth(anchors[i - 1][1], anchors[i][0], y) };
    if (y <= anchors[i][1]) return { i, f: 0 };
  }
  return { i: anchors.length - 1, f: 0 };
}

export function spotOf(y, knots) {
  let i = 0;
  while (i < knots.length - 2 && y >= knots[i + 1]) i++;
  return i + clamp((y - knots[i]) / (knots[i + 1] - knots[i] || 1));
}
export function yOf(spot, knots) {
  const i = Math.min(Math.floor(spot), knots.length - 2);
  return lerp(knots[i], knots[i + 1], spot - i);
}

function spline(points, f, dist) {
  const n = points.length - 1, len = dist ?? points.slice(1).map((p, i) => Math.hypot(...p.map((v, k) => v - points[i][k])) + 0.01);
  let d = f * len.reduce((x, y) => x + y), i = 0;
  while (i < n - 1 && d > len[i]) d -= len[i++];
  const t = clamp(d / len[i]), p = (k) => points[clamp(k, 0, n)], [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return { at: p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)), len };
}
const KEYS = ['tod', 'lift', 'sx', 'sy', 'shade', 'fov'];
export function blendView(a, b, f) {
  const out = { pos: lerp3(a.pos, b.pos, f), look: lerp3(a.look, b.look, f) };
  for (const key of KEYS) out[key] = lerp(a[key], b[key], f);
  return out;
}
export function mixView(a, b, f) {
  const out = blendView(a, b, f);
  if (b.via && f > 0 && f < 1) {
    const { at: pos, len } = spline([a.pos, ...b.via.map((v) => v.pos), b.pos], f);
    out.pos = pos; out.look = spline([a.look, ...b.via.map((v) => v.look), b.look], f, len).at;
  }
  return out;
}
export function walk(stops, p) {
  const t = clamp(p) * (stops.length - 1), i = Math.min(Math.floor(t), stops.length - 2);
  return stops.length < 2 ? stops[0] : mixView(stops[i], stops[i + 1], smooth(0.08, 0.7, t - i));
}

export const TOWN = [[[4, -13, 21, -1.6], 6.6], [[12, 23.8, 24.6, 36], 4.4], [[29, -15, 45, -2.6], 8], [[29, 24, 44, 36], 5], [[2, -36, 24, -18], 5.4], [[30, -44, 46, -20], 8], [[58, -30, 82, -8], 7], [[60, 26, 84, 46], 6.4]];
const SOLID = [
  [3.3, -0.4, 24.9, 8, 0, 10.4], [16.5, 7.7, 24.9, 16.7, 0, 10.4], [4.3, 16.2, 24.9, 22.3, 0, 9.7], [1.7, 16.5, 4.6, 22.2, 2.6, 4],
  [3.8, 7.7, 16.9, 10.4, 3.2, 5.4], [6.9, 10.2, 16.9, 16.5, 0, 5.4], [24.6, 0, 28.6, 20, 2.6, 6],
  [28.4, -0.3, 41.5, 20, 0, 10.4], [41.3, -0.3, 47.2, 18.6, 2.6, 10.4], [47, 8.3, 49.9, 13.3, 0, 3.2],
  ...[[0, 0.95], [5.7, 6.5], [11.6, 12.3], [17.4, 18.3]].map(([a, b]) => [45.8, a - 0.3, 47.2, b + 0.3, 0, 3]),
  ...TOWN.map(([r, h]) => [...r, 0, h]),
];
export const FLIGHT = (far) => Math.min(46, far * 0.17);
export function blocked(a, b) {
  const arc = FLIGHT(Math.hypot(...a.map((v, i) => v - b[i])));
  for (let i = 0; i <= 200; i++) {
    const f = i / 200, [x, y, z] = lerp3(a, b, f), px = x + ORIGIN[0], py = z + ORIGIN[1], h = y + Math.sin(Math.PI * f) * arc - QUAY;
    if (h < 0.2 || SOLID.some(([x0, y0, x1, y1, h0, h1]) => px > x0 && px < x1 && py > y0 && py < y1 && h > h0 && h < h1)) return true;
  }
  return false;
}

export function backOf(to) {
  const pos = to.pos.map((v, i) => v + (v - to.look[i]) * (i === 1 ? 0 : 0.12));
  return { ...to, pos: blocked(pos, to.pos) ? [...to.pos] : pos };
}

export const NOREN = {
  pudding: { at: at(1.62, 5.4, 0), side: 'w', size: [3.5, 1.75], top: 2.5 },
  zin: { at: at(14.5, 12.15, 0), side: 'w', size: [3.2, 1.75], top: 3.35 },
  umigohan: { at: at(1.9, 18.7, 0), side: 'w', size: [3.4, 1.8], top: 2.85 },
  crepe: { at: at(12.95, 13.85, 0), side: 'n', size: [2.2, 1.3], top: 2.15 },
  tsuboimo: { at: inMain(14.95, 17.05, 0), side: 'e', size: [2.1, 1.3], top: 2.5 },
  gotetsu: { at: inMain(6.5, 15.8, 0), side: 'n', size: [2, 1.4], top: 2.55 },
  fuwafuwa: { at: inMain(18.55, 3.3, 0), side: 'e', size: [3.4, 1.7], top: 2.95 },
};

export function views(narrow, ids) {
  const v = (pos, look, tod, o = {}) => ({ pos, look, tod, lift: 0, sx: 0, sy: 0, shade: 1, fov: 0, ...o });
  const by = (pos, look) => ({ pos, look });
  const side = narrow ? { sy: 0.17 } : { sx: 0.17 };
  const stand = {
    pudding: [narrow ? at(-7.6, 5.4, 2) : at(-5.4, 6.6, 2.1), at(2, 5.4, narrow ? 1.9 : 2), {}, [by(at(-26, 20, 16), at(4, 9, 3))]],
    zin: [narrow ? at(6.6, 12.1, 2.2) : at(7, 12.2, 2.3), at(14.6, 12.15, 2.5), {}, [by(at(-3, 12.4, 2.6), at(9, 12, 2.6))]],
    umigohan: [narrow ? at(-7.4, 18.7, 2.1) : at(-5.6, 17.6, 2.1), at(2, 18.7, 2.15), {}, [by(at(-2.6, 13, 2.4), at(8, 14.4, 2.5))]],
    crepe: [narrow ? at(13.7, 8.7, 2) : at(12.2, 9.7, 2.1), at(12.95, 13.9, 1.7), {}, [by(at(-1.4, 13.4, 2.5), at(8, 14, 2.4)), by(at(7.6, 11.9, 2.4), at(12.4, 14, 2)), ...(narrow ? [by(at(13.6, 11, 2.2), at(12.95, 13.9, 1.8))] : [])]],
    tsuboimo: [narrow ? inMain(20.6, 15.6, 2) : inMain(20, 15.4, 2.1), inMain(14.9, 17.05, 2), {}, [...(narrow ? [by(at(13.6, 11, 2.3), at(12.6, 15.4, 2.3))] : []), by(at(11.8, 12.1, 3), at(11.6, 17, 3)), by(at(11.4, 12.4, 10.6), at(7, 19, 6)), by(at(14, 12.3, 15), at(4, 15, 6)), by(at(32, 13, 17), at(14, 13, 9)), by(inMain(25, 14.6, 9), inMain(12, 14.6, 4))]],
    gotetsu: [narrow ? inMain(7.4, 12.75, 1.9) : inMain(8.3, 12.75, 2), inMain(6.5, 15.8, 1.85), { fov: narrow ? 12 : 8 }, [by(inMain(16.4, 14.6, 2), inMain(9, 14.8, 1.9)), by(inMain(11.4, 13.7, 2), inMain(6.4, 15.2, 1.9))]],
    fuwafuwa: [narrow ? inMain(26.4, 3.5, 2.1) : inMain(25, 4.6, 2.1), inMain(18.5, 3.3, 2.2), {}, [by(inMain(12.4, 14.2, 2), inMain(6, 15, 2)), by(inMain(17.6, 14.9, 2), inMain(8, 15, 2)), by(inMain(24.6, 14.6, 2.3), inMain(15, 13, 2.4))]],
  };
  const noren = ids.map((id, i) => {
    const [pos, look, o, via] = stand[id] ?? [narrow ? at(-13, 12.4, 2.6) : at(-9, 12.6, 2.6), at(9, 11.6, 3.6), {}];
    return v(pos, look, 1.5 + (0.5 * i) / ids.length, { ...(narrow ? { sy: 0.19 } : { sx: i % 2 ? -0.19 : 0.19 }), ...o, via });
  });
  const front = noren.map(({ via, ...n }) => (narrow ? { ...n, sy: 0.16 } : { ...n, sx: 0.2, shade: 0.8 }));
  return {
    hero: v(narrow ? at(-47, 12, 3) : at(-40, 10.6, 3.6), at(4, 10.6, 5), 0, { shade: 0, sx: narrow ? 0 : -0.24 }),
    gate: v([-50, 7, 66], narrow ? [-85, 22, -34] : [-83, 21, -34], 0.35, { ...side, sx: narrow ? 0 : 0.12, via: [by(at(-44, 40, 5), at(-30, 0, 6))] }),
    west: [
      v(narrow ? at(-27, 11.6, 2.6) : at(-19, 12.6, 2.6), at(4, 10.8, 4.4), 0.95, { ...side, via: [by(at(-34, 40, 5), at(-8, 8, 5))] }),
      v(at(-0.6, 12.8, 2.3), at(12, 12.2, 3.5), 0.98, { ...side, sx: narrow ? 0 : 0.1 }),
      v(at(4.4, 14.9, 2.5), at(14, 15.2, 5), 1.0, { ...side, sx: narrow ? 0 : 0.12 }),
      v(at(15.7, 9.3, 6), at(4, 9, 5), 1.04, { ...side, sx: narrow ? 0 : 0.1, fov: 6, via: [by(at(9.4, 15.45, 4.6), at(16.4, 14.8, 6.2)), by(at(13.6, 15.4, 6), at(17.2, 12.4, 6.1)), by(at(15.8, 13.6, 6.1), at(14.6, 7, 5.8))] }),
    ],
    main: [
      v(narrow ? inMain(49, 10.5, 3) : inMain(41, 11, 2.8), inMain(16, narrow ? 9.4 : 10.6, narrow ? 4.4 : 4.6), 1.1, { ...(narrow ? side : { sx: -0.17 }), via: [by(at(16, 10.6, 13.5), at(5, 12, 6)), by(at(31, 11, 18), at(14, 12, 8)), by(inMain(26, 10.8, 13), inMain(12, 11, 5))] }),
      v(narrow ? inMain(29.4, 14.6, 2.2) : inMain(25.4, 14.6, 2.1), inMain(16, narrow ? 14.4 : 14.8, 3.4), 1.14, narrow ? side : { sx: -0.17 }),
    ],
    open: v(narrow ? [-40, 62, 79] : [-28, 38, 50], [0, narrow ? 7 : 5.5, 0], 1.3, { lift: 1, ...(narrow ? { sy: 0.27 } : side), via: [by([46, 24, 30], [10, 5, 2])] }),
    noren, front,
    news: v(narrow ? [16, 27, 62] : [14, 24, 52], [-16, narrow ? 21 : 19, -30], 2.4, { ...(narrow ? { sy: 0.1 } : { sx: 0.1 }), via: [by(inMain(34, 14, 14), inMain(6, 2, 8))] }),
    access: v([-112, 30, 34], [-30, 4, -6], 2.65, side),
    tenant: v(narrow ? [-48, 40, 66] : [-34, 27, 42], [-6, 10, -2], 2.8, { lift: 0.75, ...side }),
    end: v(narrow ? at(-46, 11.4, 3) : at(-36, 10.6, 3), at(4, 10.6, narrow ? 5 : 6), 3, { sy: narrow ? 0.12 : 0.02, via: [by([-62, 16, 30], [-16, 7, 0])] }),
    shops: v(narrow ? at(-13, 12.4, 2.6) : at(-9, 12.6, 2.6), at(9, 11.6, 3.6), 1.85, { shade: 0.78, sy: narrow ? 0.21 : 0.06, sx: narrow ? 0 : 0.1 }),
    floor: v(narrow ? [-44, 68, 88] : [-24, 44, 58], [0, 6, 0], 1.3, { lift: 1, shade: narrow ? 0.45 : 0.5, sx: narrow ? 0 : 0.1, sy: narrow ? 0.02 : 0.03 }),
    guide: v(narrow ? at(-3, 12.9, 2.4) : at(-0.4, 12.9, 2.4), at(12, 12.2, 3.8), 1.0, { shade: 0.82, sx: narrow ? 0 : 0.1, sy: narrow ? 0.23 : 0.05 }),
    place: v([-64, 12, 78], [-86, 17, -34], 0.6, { shade: 0.82, sy: narrow ? 0.2 : 0.04, sx: narrow ? 0 : 0.12 }),
    letter: v([-58, 8, 40], [-88, narrow ? 17 : 20, -46], 0.15, { shade: 0.82, sx: narrow ? 0 : 0.18, sy: narrow ? 0.21 : 0.04 }),
    vacant: v(narrow ? [-46, 40, 60] : [-36, 26, 40], [-5, 10, -2], 2.2, { lift: 0.75, shade: 0.8, sx: narrow ? 0 : 0.17, sy: narrow ? 0.14 : 0.05 }),
    night: v(narrow ? at(-36, 11.4, 3) : at(-26, 12, 2.8), at(4, 10.6, 4.6), 3, { shade: 0.6, sx: narrow ? 0 : 0.2, sy: narrow ? 0.21 : 0.06 }),
  };
}

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const T = (sky, deep, shallow, sunColor, sun, sunPower, amb, ambPower, lamp, ridge, stars) => ({ sky: sky.map(hex), deep: hex(deep), shallow: hex(shallow), sunColor: hex(sunColor), sun, sunPower, amb: hex(amb), ambPower, lamp, ridge: hex(ridge), stars });
export const TIMES = [
  T(['#f7b184', '#fbdcb4', '#c3d8cc', '#5f9dab'], '#17505f', '#4b9696', '#ffc08a', [0.75, 0.32, 0.35], 1.7, '#e4e8e0', 3.0, 0.75, '#2f6474', 0),
  T(['#f6ead0', '#dbe8dc', '#9fcbcf', '#4a93ac'], '#14647a', '#5fb3b0', '#fff0cf', [-0.62, 0.66, 0.42], 2.35, '#e2ebe6', 2.3, 0.1, '#4d8796', 0),
  T(['#ee6a36', '#f9ad5e', '#ecc995', '#3f7c8b'], '#123f50', '#3c7177', '#ff9a4d', [-0.985, 0.075, -0.2], 1.9, '#cbc6ba', 2.35, 0.8, '#244c5b', 0),
  T(['#e2a878', '#6d8f8b', '#1f4f5f', '#0b2836'], '#07202c', '#1a4a55', '#9fc4c9', [-0.5, 0.6, 0.6], 0.6, '#7ea6ae', 1.6, 1.15, '#12333f', 1),
];
const mixAny = (a, b, f) => (Array.isArray(a) ? a.map((v, i) => mixAny(v, b[i], f)) : lerp(a, b, f));
export function lightAt(tod) {
  const t = clamp(tod, 0, TIMES.length - 1), i = Math.min(Math.floor(t), TIMES.length - 2), f = t - i;
  return Object.fromEntries(Object.keys(TIMES[0]).map((k) => [k, mixAny(TIMES[i][k], TIMES[i + 1][k], f)]));
}

export function outline(rects) {
  const cut = (k) => [...new Set(rects.flatMap((r) => (k ? [r[1], r[3]] : [r[0], r[2]])))].sort((a, b) => a - b);
  const xs = cut(0), ys = cut(1), out = [];
  const full = (i, j) => { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; return rects.some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]); };
  const push = (s) => {
    const last = out.at(-1);
    if (last && last[2] === s[0] && last[3] === s[1] && (last[0] === last[2]) === (s[0] === s[2])) { last[2] = s[2]; last[3] = s[3]; } else out.push(s);
  };
  for (let j = 0; j < ys.length; j++) for (let i = 0; i < xs.length - 1; i++) if (full(i, j) !== full(i, j - 1)) push([xs[i], ys[j], xs[i + 1], ys[j]]);
  for (let i = 0; i < xs.length; i++) for (let j = 0; j < ys.length - 1; j++) if (full(i, j) !== full(i - 1, j)) push([xs[i], ys[j], xs[i], ys[j + 1]]);
  return out;
}
