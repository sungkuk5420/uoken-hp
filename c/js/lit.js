import { plan, shops } from '../../data.js';
import { nameHtml } from './ui.js';
import { calm, createStage, shopAt } from './real.js';

const M = plan.wings.main.offsetX;
const box = ([x0, y0, z0], [x1, y1, z1]) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
const SIDES = {
  west: { az: -95, el: 13, fov: 24, hub: [9, 3, 11], fit: [...box([-1.5, 0, -0.3], [4, 9.4, 22.2]), [17, 9.7, 8], [17, 9.7, 16]] },
  main: { az: 82, el: 11, fov: 24, hub: [M + 14, 3, 9], fit: box([M + 18.3, 0, -0.4], [M + 21, 10, 19.9]) },
};
const TAGS = {
  pudding: { side: 'west', at: [-2.2, 0, 3.4], door: [0.6, 0.3, 3.8] },
  zin: { side: 'west', at: [-2.2, 0, 11.4], door: [16.4, 0.5, 11.4] },
  crepe: { side: 'west', at: [-2.2, 0, 15.6], door: [12.6, 0.6, 14.4] },
  umigohan: { side: 'west', at: [-2.2, 0, 20], door: [2.2, 0.1, 19.4] },
  tsuboimo: { side: 'main', at: [M + 23, 0, 16.8], door: [M + 14.8, 0.2, 17] },
  gotetsu: { side: 'main', at: [M + 23, 0, 13.4], door: [M + 7, 0.1, 15.6] },
  fuwafuwa: { side: 'main', at: [M + 23, 0, 5.6], door: [M + 17, 0.2, 6.6] },
};

export async function mountLit(host, { onPick, onPoint, onStart, onLost, onSide, onRow }) {
  const layer = document.createElement('div');
  layer.className = 'lit-names';
  layer.setAttribute('aria-hidden', 'true');
  let side = 'west', hotId = null, turning = 0, shown = 0;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  layer.append(svg);
  const tags = Object.entries(TAGS).map(([id, t]) => {
    const el = document.createElement('span'), line = document.createElementNS(NS, 'path'), s = shops.find((x) => x.id === id);
    el.innerHTML = nameHtml(s?.name ?? '');
    layer.append(el);
    svg.append(line);
    return { id, ...t, small: !!s?.paused, el, line, box: null };
  });

  const stage = await createStage(host, { onLost: () => { layer.remove(); host.style.cursor = ''; onLost?.(); }, onFrame });
  if (!stage) return null;
  host.append(layer);
  new ResizeObserver(() => { for (const t of tags) t.w = 0; stage.redraw(); }).observe(host);

  function onFrame(go) {
    shown = go(shown, stage.moving ? 0 : 1, stage.moving ? 16 : 6);
    layer.style.opacity = shown.toFixed(3);
    const [w, h] = stage.size(), wide = w >= 520, row = [];
    for (const t of tags) {
      const on = t.side === side && (wide || !t.small), a = on && stage.project(...t.at), d = on && stage.project(...t.door);
      t.el.hidden = !a || !d;
      t.line.style.display = a && d ? '' : 'none';
      t.box = null;
      if (!a || !d) continue;
      if (!t.w) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
      row.push({ t, a, d, w: t.w, h: t.h });
      t.el.classList.toggle('is-lit', (stage.rooms.get(t.id)?.lit ?? 0) > 0.5);
      t.el.classList.toggle('is-hot', hotId === t.id);
    }
    row.sort((p, q) => p.a[0] - q.a[0]);
    row.forEach((r, i) => { r.x = Math.max(r.a[0] - r.w / 2, i ? row[i - 1].x + row[i - 1].w + 6 : 8); });
    for (let i = row.length - 1; i >= 0; i--) row[i].x = Math.min(row[i].x, (i < row.length - 1 ? row[i + 1].x - 6 : w - 8) - row[i].w);
    const y = Math.min(h - Math.max(0, ...row.map((r) => r.h)) - 4, Math.max(0, ...row.map((r) => r.a[1])));
    for (const r of row) {
      r.t.el.style.transform = `translate(${r.x.toFixed(1)}px,${y.toFixed(1)}px)`;
      r.t.line.setAttribute('d', `M${(r.x + r.w / 2).toFixed(1)} ${y.toFixed(1)}L${r.d[0].toFixed(1)} ${r.d[1].toFixed(1)}`);
      r.t.line.classList.toggle('is-lit', r.t.el.classList.contains('is-lit'));
      r.t.box = [r.x, y, r.x + r.w, y + r.h];
    }
    if (row.length) onRow?.(y);
  }

  const turn = (to, sec = 1.7) => {
    clearTimeout(turning);
    if (side === to && stage.pose) return;
    side = to;
    stage.go({ ...SIDES[to], pad: [stage.size()[0] < 520 ? 0.2 : 0.08, 0.04, 0.12, 0.04] }, stage.pose ? sec : 0, { lift: 0.62, turn: to === 'west' ? 1 : -1 });
    onSide?.(to);
  };
  const at = (px, py) => {
    const near = tags.find(({ box: b }) => b && px > b[0] - 4 && px < b[2] + 4 && py > b[1] - 8 && py < b[3] + 8);
    if (near) return near.id;
    const h = stage.hit(px, py);
    if (!h || h.object.userData.layer === 'site') return null;
    const { shop } = h.object.userData;
    return shop ? (shop.includes('/') ? null : shop) : shopAt(h.point);
  };

  turn(calm.matches ? 'west' : 'main');
  stage.onSeen(() => onStart?.());

  let drag = null;
  const onUi = (e) => !drag && e.target.closest?.('a, button');
  const point = (id) => { if (id === hotId) return; hotId = id; stage.heat(id); host.style.cursor = id ? 'pointer' : ''; onPoint?.(id); };
  const local = (e) => { const b = host.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b]; };
  host.addEventListener('pointermove', (e) => {
    if (onUi(e) || stage.moving) return;
    const [x, y, b] = local(e);
    if (drag) { drag.far ||= Math.abs(e.clientX - drag.x) > 6; stage.tilt(Math.max(-0.5, Math.min(0.5, drag.az - (e.clientX - drag.x) * 0.005))); return; }
    if (e.pointerType !== 'mouse') return;
    stage.tilt(-(x / b.width - 0.5) * 0.2, (y / b.height - 0.5) * 0.1);
    point(at(x, y));
  });
  host.addEventListener('pointerdown', (e) => { if (e.button || onUi(e)) return; drag = { x: e.clientX, az: stage.want.az, far: false }; });
  let tap = null;
  host.addEventListener('pointerup', (e) => { tap = drag && !drag.far && !stage.moving ? e : null; drag = null; });
  host.addEventListener('click', (ev) => {
    const e = tap;
    tap = null;
    if (!e || ev.target.closest('a, button')) return;
    const [x, y] = local(e), id = at(x, y);
    if (e.pointerType !== 'mouse') point(id);
    if (id) onPick?.(id, e.pointerType);
  });
  host.addEventListener('pointercancel', () => { drag = null; });
  host.addEventListener('pointerleave', (e) => { drag = null; if (e.pointerType !== 'mouse') return; stage.tilt(0, 0); point(null); });

  return {
    set: (id, status) => stage.light(id, status === 'open'),
    turn,
    point(id) { clearTimeout(turning); point(id); const to = TAGS[id]?.side; if (to && to !== side) turning = setTimeout(() => turn(to), 350); },
  };
}
