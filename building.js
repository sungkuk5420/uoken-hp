const COS = Math.cos(Math.PI / 6);
const SLAB = 0.4; // 바닥판 두께(m)
const HEIGHT = { shop: 1.4, vacant: 1.4, staff: 1.4, stairs: 1, court: 0.12, passage: 0.12 }; // 칸 높이(m). 실제보다 낮게 그려 뒤쪽의 계단과 작은 칸이 앞 칸에 가리지 않게 한다
const FALLBACK = ['#8e8e93', '#636366', '#48484a']; // colors 에 없는 분류도 그림은 그린다(표시용 기본값)
const TONE = {
  vacant: ['#fbfaf6', '#e2dccd', '#d3ccba'],
  staff: ['#c9c5bc', '#aaa59a', '#979287'],
  stairs: ['#ddd7c8', '#c4bdab', '#b3ac99'],
  court: ['#e3dfd2', '#cfc9b9', '#c4bdab'],
  passage: ['#e3dfd2', '#cfc9b9', '#c4bdab'],
};
const FLOOR_TONE = ['#fbfaf6', '#d9d3c4', '#c4bdab'];

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const behind = (a, b) => a.x1 <= b.x0 + 1e-6 || a.y1 <= b.y0 + 1e-6;
function paintOrder(items) {
  const rest = [...items];
  const out = [];
  while (rest.length) {
    const i = rest.findIndex((a) => !rest.some((b) => b !== a && behind(b, a) && !behind(a, b)));
    out.push(...rest.splice(Math.max(i, 0), 1));
  }
  return out;
}

function sharedEdge(a, b) {
  const near = (m, n) => Math.abs(m - n) < 1e-6;
  const [y0, y1] = [Math.max(a.y0, b.y0), Math.min(a.y1, b.y1)];
  const [x0, x1] = [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)];
  if (y1 > y0 && (near(a.x1, b.x0) || near(a.x0, b.x1))) return { axis: 'x', at: near(a.x1, b.x0) ? a.x1 : a.x0, from: y0, to: y1 };
  if (x1 > x0 && (near(a.y1, b.y0) || near(a.y0, b.y1))) return { axis: 'y', at: near(a.y1, b.y0) ? a.y1 : a.y0, from: x0, to: x1 };
  return null;
}
function overlapInto(b, main) {
  const e = main && sharedEdge(b, main);
  if (!e) return b;
  const side = `${e.axis}${b[`${e.axis}0`] === e.at ? 0 : 1}`;
  return { ...b, [side]: e.at + (side.endsWith('0') ? -0.15 : 0.15) };
}

export function buildingSvg(plan, shops, colors, { unit = 10, wingNames = {}, shopHref = (id) => `shop.html?id=${encodeURIComponent(id)}`, vacantHref = 'tenant.html' } = {}) {
  const pts = [];
  const p = (x, y, z) => {
    const q = [(x - y) * COS * unit, ((x + y) / 2 - z) * unit];
    pts.push(q);
    return q;
  };
  const xy = (q) => q.map((n) => n.toFixed(1)).join(',');
  const poly = (fill, ...corners) => `<polygon fill="${fill}" points="${corners.map((c) => xy(p(...c))).join(' ')}"/>`;
  const box = (b, z0, z1, [top, left, right]) =>
    poly(left, [b.x0, b.y1, z0], [b.x1, b.y1, z0], [b.x1, b.y1, z1], [b.x0, b.y1, z1]) +
    poly(right, [b.x1, b.y0, z0], [b.x1, b.y1, z0], [b.x1, b.y1, z1], [b.x1, b.y0, z1]) +
    poly(top, [b.x0, b.y0, z1], [b.x1, b.y0, z1], [b.x1, b.y1, z1], [b.x0, b.y1, z1]);
  const text = (cls, x, y, z, s, more = '') => { const [sx, sy] = p(x, y, z); return `<text x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" class="${cls}">${esc(s)}${more && `<tspan class="b-long">${esc(more)}</tspan>`}</text>`; };
  const room = (b) => 2 * Math.min(b.x1 - b.x0, b.y1 - b.y0) * COS * unit * 0.9;

  const shopOf = Object.fromEntries(shops.map((s) => [s.id, s]));
  const floors = [...new Set(plan.units.map((u) => u.floor))].sort((a, b) => a - b);
  const rectOf = (u) => { const [x, y, w, d] = u.rect; const ox = plan.wings[u.wing].offsetX; return { x0: ox + x, y0: y, x1: ox + x + w, y1: y + d }; };
  const wingRect = (id) => { const g = plan.wings[id]; return { x0: g.offsetX, y0: 0, x1: g.offsetX + g.w, y1: g.d }; };

  const span = (f) => {
    const items = plan.units.filter((u) => u.floor === f).map((u) => ({ ...rectOf(u), h: HEIGHT[u.kind] ?? 0 }));
    if (f !== floors[0]) items.push(...Object.keys(plan.wings).map((id) => ({ ...wingRect(id), h: 0 })));
    return { low: Math.max(...items.map((b) => (b.x1 + b.y1) / 2)), high: Math.min(...items.map((b) => (b.x0 + b.y0) / 2 - b.h)) };
  };
  const base = {};
  floors.forEach((f, k) => { base[f] = k ? base[floors[k - 1]] + span(f).low - span(floors[k - 1]).high + 3 : 0; });

  let body = '';
  floors.forEach((f, k) => {
    const z = base[f];
    const first = k === 0;
    for (const id of Object.keys(plan.wings)) {
      const g = wingRect(id);
      if (first) body += box(g, z - SLAB, z, FLOOR_TONE);
      else body += `<polygon class="b-outline" points="${[[g.x0, g.y0], [g.x1, g.y0], [g.x1, g.y1], [g.x0, g.y1]].map(([x, y]) => xy(p(x, y, z))).join(' ')}"/>`;
    }
    let main = null;
    const items = plan.units.filter((u) => u.floor === f).map((u) => { const b = { ...rectOf(u), u }; if (!u.part) main = b; return { ...b, main }; });
    let labels = '';
    let group = null; // 이어 그리는 본체와 part 조각을 한 g 로 묶는다(마우스를 올리면 함께 밝아지게)
    for (const item of paintOrder(items)) {
      const { u } = item;
      const b = u.part ? overlapInto(item, item.main) : item;
      if (group !== item.main) body += `${group ? '</g>' : ''}<g class="b-unit">`;
      group = item.main;
      const h = u.kind === 'stairs' && !first ? HEIGHT.passage : HEIGHT[u.kind] ?? 0; // 위층의 계단은 내려가는 자리라 바닥만 그린다
      if (first && u.kind === 'stairs') body += box(b, z - SLAB, z, FLOOR_TONE); // 건물 바닥판 밖에 있는 계단
      const [cx, cy] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      if (u.kind === 'shop') {
        const s = shopOf[u.shop];
        const name = s?.name ?? u.shop;
        body += `<a href="${esc(shopHref(u.shop))}" tabindex="-1"><title>${esc(name)}</title>${box(b, z, z + h, colors[s?.category] ?? FALLBACK)}</a>`;
        if (s?.mark && !u.part) labels += text('b-no', cx, cy, z + h, s.mark);
      } else if (u.kind === 'vacant') {
        const label = [u.label, '空き区画'].filter(Boolean).join(' ');
        body += `<a href="${esc(vacantHref)}" tabindex="-1"><title>${esc(label)}</title>${box(b, z, z + h, TONE.vacant)}</a>`;
        if (!u.part) labels += text('b-vacant', cx, cy, z + h, u.label ?? '空き', room(b) >= label.length * 12 ? ' 空き区画' : '');
      } else {
        body += box(b, z, z + h, TONE[u.kind] ?? TONE.staff);
        const label = u.part ? '' : u.label ?? '';
        const [lx, ly] = u.kind === 'court' ? [b.x0 + (b.x1 - b.x0) * 0.25, b.y0 + (b.y1 - b.y0) * 0.6] : u.kind === 'stairs' ? [cx - 0.3, cy - 0.4] : [cx, cy];
        if (label && room(b) >= label.length * 11) labels += text('b-label', lx, ly, z + h, label);
      }
    }
    if (group) body += '</g>';
    const vacant = items.filter((b) => b.u.kind === 'vacant');
    vacant.forEach((a, i) => vacant.slice(i + 1).forEach((b) => {
      const e = a.main.u !== b.main.u && sharedEdge(a, b);
      if (!e) return;
      const at = (along, h) => xy(p(...(e.axis === 'x' ? [e.at, along] : [along, e.at]), h));
      const top = z + HEIGHT.vacant;
      body += `<polyline fill="none" stroke="#a59d8a" points="${at(e.from, top)} ${at(e.to, top)} ${at(e.to, z)}"/>`;
    }));
    body += labels;
    const west = wingRect(Object.keys(plan.wings)[0]);
    const [tx, ty] = p(west.x0, west.y1, z);
    body += `<text x="${(tx - 14).toFixed(1)}" y="${(ty + 6).toFixed(1)}" class="b-floor">${f}F</text>`;
  });
  for (const [id, label] of Object.entries(wingNames)) {
    if (!plan.wings[id]) continue;
    const g = wingRect(id);
    body += text('b-wing', (g.x0 + g.x1) / 2 + 1.5, g.y1 + 1.5, base[floors[0]] - SLAB, label);
  }

  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const pad = 40;
  const [minX, minY] = [Math.min(...xs) - pad - 30, Math.min(...ys) - pad / 2];
  const view = `${minX.toFixed(0)} ${minY.toFixed(0)} ${(Math.max(...xs) - minX + pad).toFixed(0)} ${(Math.max(...ys) - minY + pad).toFixed(0)}`;
  return `<svg viewBox="${view}" role="group" aria-label="各階の店舗の配置を表した立体図">${body}</svg>`;
}
