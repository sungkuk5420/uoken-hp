import { plan } from '../../data.js';

const YAW = (27 * Math.PI) / 180;
const PITCH = (33 * Math.PI) / 180;
const LIFT = 27; // 층과 층 사이를 띄운 높이(m)
const WALL = 2.4;
const GAP = 0.18; // 칸 사이의 틈

const pt = (x, y, z) => [
  x * Math.cos(YAW) - y * Math.sin(YAW),
  (x * Math.sin(YAW) + y * Math.cos(YAW)) * Math.sin(PITCH) - z * Math.cos(PITCH),
];

export function isoSvg() {
  const all = [];
  const poly = (cls, ps) => {
    const q = ps.map((p) => pt(...p));
    all.push(...q);
    return `<path class="${cls}" d="M${q.map(([a, b]) => `${a.toFixed(2)} ${b.toFixed(2)}`).join('L')}Z"/>`;
  };
  const box = (cls, x, y, w, d, z0, z1) => `<g class="${cls}">${
    poly('s', [[x, y + d, z0], [x + w, y + d, z0], [x + w, y + d, z1], [x, y + d, z1]])}${
    poly('e', [[x + w, y, z0], [x + w, y + d, z0], [x + w, y + d, z1], [x + w, y, z1]])}${
    poly('t', [[x, y, z1], [x + w, y, z1], [x + w, y + d, z1], [x, y + d, z1]])}</g>`;

  const cells = (floor, base) => plan.units.filter((u) => u.floor === floor && u.kind !== 'court').map((u) => {
    let [x, y, w, d] = u.rect;
    if (u.part) { y -= GAP * 2; d += GAP * 2; }
    x += plan.wings[u.wing].offsetX;
    const h = u.kind === 'passage' || (u.kind === 'stairs' && floor > 1) ? 0.3 : u.kind === 'stairs' ? WALL / 2 : WALL;
    return { depth: (x + w / 2) * Math.sin(YAW) + (y + d / 2) * Math.cos(YAW), svg: box(`i-${u.kind}`, x + GAP, y + GAP, w - GAP * 2, d - GAP * 2, base, base + h) };
  }).sort((a, b) => a.depth - b.depth).map((c) => c.svg).join('');

  const wings = Object.values(plan.wings);
  const slabs = wings.map((w) => box('i-slab', w.offsetX - 0.8, -0.8, w.w + 1.6, w.d + 1.6, -0.9, 0)).join('');
  const guides = [['west', 4, 7.7], ['west', 24.6, 0], ['main', 0, 18.3], ['main', 12.7, 0]].map(([w, x, y]) => {
    const at = x + plan.wings[w].offsetX;
    return `<path class="i-guide" d="M${pt(at, y, 0).join(' ')}L${pt(at, y, LIFT).join(' ')}"/>`;
  }).join('');
  const body = slabs + guides + cells(1, 0) + cells(2, LIFT);

  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs) - 0.5;
  const y0 = Math.min(...ys) - 0.5;
  return `<svg class="iso" viewBox="${[x0, y0, Math.max(...xs) - x0 + 0.5, Math.max(...ys) - y0 + 0.5].map((v) => v.toFixed(2)).join(' ')}" aria-hidden="true" focusable="false">${body}</svg>`;
}
