// 평면 배치(data.js 의 plan)를 층별로 띄워 쌓은 입체(등각 투영) 건물 그림을 SVG 로 만든다.
// 두 건물(西館·本館)이 나란히 서고, 1층 위에 2층이 떠 있다. 칸의 위치·크기는 plan 의 m 값 그대로다.
const COS = Math.cos(Math.PI / 6);
const SLAB = 0.4; // 바닥판 두께(m)
const HEIGHT = { shop: 1.4, vacant: 1.4, staff: 1.4, stairs: 1, court: 0.12 }; // 칸 높이(m). 실제보다 낮게 그려 뒤쪽의 계단과 작은 칸이 앞 칸에 가리지 않게 한다
const FALLBACK = ['#8e8e93', '#636366', '#48484a']; // colors 에 없는 분류도 그림은 그린다(표시용 기본값)
// 점포가 아닌 칸의 색: [윗면, 왼쪽 면, 오른쪽 면]
const TONE = {
  vacant: ['#fbfaf6', '#e2dccd', '#d3ccba'],
  staff: ['#c9c5bc', '#aaa59a', '#979287'],
  stairs: ['#ddd7c8', '#c4bdab', '#b3ac99'],
  court: ['#e3dfd2', '#cfc9b9', '#c4bdab'],
};
const FLOOR_TONE = ['#fbfaf6', '#d9d3c4', '#c4bdab'];

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 겹치지 않는 두 칸 a, b 에서 a 를 먼저 그려야 하면 true(a 가 서쪽이나 북쪽에 완전히 떨어져 있다)
const behind = (a, b) => a.x1 <= b.x0 + 1e-6 || a.y1 <= b.y0 + 1e-6;
// 뒤에 있는 칸부터 그리는 순서. 칸 수가 적어 하나씩 고른다
function paintOrder(items) {
  const rest = [...items];
  const out = [];
  while (rest.length) {
    const i = rest.findIndex((a) => !rest.some((b) => b !== a && behind(b, a) && !behind(a, b)));
    out.push(...rest.splice(Math.max(i, 0), 1));
  }
  return out;
}

// 맞닿은 두 칸이 함께 쓰는 변: { axis: 'x'|'y'(변이 놓인 좌표축), at, from, to }. 닿지 않으면 null
function sharedEdge(a, b) {
  const near = (m, n) => Math.abs(m - n) < 1e-6;
  const [y0, y1] = [Math.max(a.y0, b.y0), Math.min(a.y1, b.y1)];
  const [x0, x1] = [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)];
  if (y1 > y0 && (near(a.x1, b.x0) || near(a.x0, b.x1))) return { axis: 'x', at: near(a.x1, b.x0) ? a.x1 : a.x0, from: y0, to: y1 };
  if (x1 > x0 && (near(a.y1, b.y0) || near(a.y0, b.y1))) return { axis: 'y', at: near(a.y1, b.y0) ? a.y1 : a.y0, from: x0, to: x1 };
  return null;
}
// part 조각을 본체 쪽으로 조금 겹치게 늘린다(두 면 사이에 가는 틈이 비치지 않게)
function overlapInto(b, main) {
  const e = main && sharedEdge(b, main);
  if (!e) return b;
  const side = `${e.axis}${b[`${e.axis}0`] === e.at ? 0 : 1}`;
  return { ...b, [side]: e.at + (side.endsWith('0') ? -0.15 : 0.15) };
}

// plan: data.js 의 plan, shops: [{ id, name, category, mark }](mark 는 그림에 쓰는 번호),
// colors: { 분류: [윗면, 왼쪽 면, 오른쪽 면] }, wingNames: { west: '西館', … }(맨 아래층 앞에 쓴다), 링크: shopHref(id), vacantHref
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
  // more 는 좁은 화면에서 CSS 가 숨기는 뒷글
  const text = (cls, x, y, z, s, more = '') => { const [sx, sy] = p(x, y, z); return `<text x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" class="${cls}">${esc(s)}${more && `<tspan class="b-long">${esc(more)}</tspan>`}</text>`; };
  // 윗면 한가운데를 지나는 가로줄에 들어가는 폭(px). 평행사변형이라 짧은 변의 2배 × cos 다
  const room = (b) => 2 * Math.min(b.x1 - b.x0, b.y1 - b.y0) * COS * unit * 0.9;

  const shopOf = Object.fromEntries(shops.map((s) => [s.id, s]));
  const floors = [...new Set(plan.units.map((u) => u.floor))].sort((a, b) => a - b);
  const rectOf = (u) => { const [x, y, w, d] = u.rect; const ox = plan.wings[u.wing].offsetX; return { x0: ox + x, y0: y, x1: ox + x + w, y1: y + d }; };
  const wingRect = (id) => { const g = plan.wings[id]; return { x0: g.offsetX, y0: 0, x1: g.offsetX + g.w, y1: g.d }; };

  // 위층을 아래층의 가장 높은 점보다 위에 띄운다(위층이 아래층 칸과 번호를 가리지 않게)
  const span = (f) => {
    const items = plan.units.filter((u) => u.floor === f).map((u) => ({ ...rectOf(u), h: HEIGHT[u.kind] ?? 0 }));
    if (f !== floors[0]) items.push(...Object.keys(plan.wings).map((id) => ({ ...wingRect(id), h: 0 })));
    return { low: Math.max(...items.map((b) => (b.x1 + b.y1) / 2)), high: Math.min(...items.map((b) => (b.x0 + b.y0) / 2 - b.h)) };
  };
  // 위층의 가장 낮은 점(low - z)이 아래층의 가장 높은 점(high - z)보다 3m 위에 오게 하는 z
  const base = {};
  floors.forEach((f, k) => { base[f] = k ? base[floors[k - 1]] + span(f).low - span(floors[k - 1]).high + 3 : 0; });

  let body = '';
  floors.forEach((f, k) => {
    const z = base[f];
    const first = k === 0;
    // 1층은 건물 바닥판을 깔고, 위층은 건물 윤곽선만 그린다(중정 위에 바닥이 있는 것처럼 보이지 않게)
    for (const id of Object.keys(plan.wings)) {
      const g = wingRect(id);
      if (first) body += box(g, z - SLAB, z, FLOOR_TONE);
      else body += `<polygon class="b-outline" points="${[[g.x0, g.y0], [g.x1, g.y0], [g.x1, g.y1], [g.x0, g.y1]].map(([x, y]) => xy(p(x, y, z))).join(' ')}"/>`;
    }
    // main: part 조각이 붙는 본체(바로 앞의 part 가 아닌 칸)
    let main = null;
    const items = plan.units.filter((u) => u.floor === f).map((u) => { const b = { ...rectOf(u), u }; if (!u.part) main = b; return { ...b, main }; });
    let labels = '';
    let group = null; // 이어 그리는 본체와 part 조각을 한 g 로 묶는다(마우스를 올리면 함께 밝아지게)
    for (const item of paintOrder(items)) {
      const { u } = item;
      const b = u.part ? overlapInto(item, item.main) : item;
      if (group !== item.main) body += `${group ? '</g>' : ''}<g class="b-unit">`;
      group = item.main;
      const h = HEIGHT[u.kind] ?? 0;
      const [cx, cy] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      if (u.kind === 'shop') {
        const s = shopOf[u.shop];
        const name = s?.name ?? u.shop;
        body += `<a href="${esc(shopHref(u.shop))}" tabindex="-1"><title>${esc(name)}</title>${box(b, z, z + h, colors[s?.category] ?? FALLBACK)}</a>`;
        if (s?.mark && !u.part) labels += text('b-no', cx, cy, z + h, s.mark);
      } else if (u.kind === 'vacant') {
        const label = [u.label, '空き区画'].filter(Boolean).join(' ');
        body += `<a href="${esc(vacantHref)}" tabindex="-1"><title>${esc(label)}</title>${box(b, z, z + h, TONE.vacant)}</a>`;
        // 12px 글자 기준으로 자리가 있을 때만 '空き区画' 까지 쓴다
        if (!u.part) labels += text('b-vacant', cx, cy, z + h, u.label ?? '空き', room(b) >= label.length * 12 ? ' 空き区画' : '');
      } else {
        body += box(b, z, z + h, TONE[u.kind] ?? TONE.staff);
        const label = u.label ?? '';
        // 중정·테라스는 낮은 바닥이라 옆 칸의 벽이 글자를 가린다. 가운데보다 남서쪽에 쓴다. 계단은 앞 칸에 닿지 않게 조금 위에 쓴다
        const [lx, ly] = u.kind === 'court' ? [b.x0 + (b.x1 - b.x0) * 0.25, b.y0 + (b.y1 - b.y0) * 0.6] : u.kind === 'stairs' ? [cx - 0.3, cy - 0.4] : [cx, cy];
        if (label && room(b) >= label.length * 11) labels += text('b-label', lx, ly, z + h, label);
      }
    }
    if (group) body += '</g>';
    // 나란한 빈 구획은 색이 같아 하나로 보인다. 서로 다른 구획 사이에만 윗면과 바깥 벽에 경계선을 긋는다
    const vacant = items.filter((b) => b.u.kind === 'vacant');
    vacant.forEach((a, i) => vacant.slice(i + 1).forEach((b) => {
      const e = a.main.u !== b.main.u && sharedEdge(a, b);
      if (!e) return;
      const at = (along, h) => xy(p(...(e.axis === 'x' ? [e.at, along] : [along, e.at]), h));
      const top = z + HEIGHT.vacant;
      body += `<polyline fill="none" stroke="#a59d8a" points="${at(e.from, top)} ${at(e.to, top)} ${at(e.to, z)}"/>`;
    }));
    body += labels;
    // 층 표시는 西館 바닥의 남서쪽 모서리 왼쪽에 둔다
    const west = wingRect(Object.keys(plan.wings)[0]);
    const [tx, ty] = p(west.x0, west.y1, z);
    body += `<text x="${(tx - 14).toFixed(1)}" y="${(ty + 6).toFixed(1)}" class="b-floor">${f}F</text>`;
  });
  // 건물 이름은 맨 아래층 바닥의 남쪽 가장자리 앞에 쓴다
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
