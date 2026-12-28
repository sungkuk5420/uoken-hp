import { facility, plan, shops, tenant } from '../../data.js';
import { live } from '../../shared.js';
import { now } from './ui.js';
import { THREE, CUT, calm, createStage } from './real.js';
import { VIEWS } from './views.js';

const W = plan.wings, X1 = W.main.offsetX + W.main.w;
const OVER = { az: -17, el: 57, fov: 16, hub: [X1 / 2, 2, W.west.d / 2] };
const C = { off: '#29475e', paused: '#20394d', staff: '#3d4c58', vacant: '#35566d', open: '#ffbf55', edge: '#f1e6d6', hot: '#ffffff', blank: '#8d837c' };
const OUT = { crepe: 0, tsuboimo: -1.8, gotetsu: -2 };
const raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);

const FACE = {
  vertexShader: 'varying vec3 vAt; varying float vUp; void main() { vAt = position; vUp = normal.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uColor, uHotColor; uniform vec4 uRect; uniform float uLit, uHot, uHatch; varying vec3 vAt; varying float vUp;
void main() {
  vec2 c = (uRect.xy + uRect.zw) * 0.5, h = (uRect.zw - uRect.xy) * 0.5;
  float r = length((vAt.xz - c) / (h + 1.0));
  vec3 k = mix(uColor, mix(vec3(1.0, 0.87, 0.62), uColor, smoothstep(0.0, 1.05, r)), uLit);
  float d = (vAt.x + vAt.z) / 0.9, w = fwidth(d);
  k = mix(k, k * 0.86, uHatch * (1.0 - smoothstep(0.1, 0.1 + w * 1.5, abs(fract(d) - 0.5))));
  k = mix(k, uHotColor, uHot);
  gl_FragColor = vec4(vUp > 0.5 ? k : k * 0.62, 1.0);
}`,
};
const slab = ([x0, z0, x1, z1], y0, y1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

const UNITS = [];
for (const u of plan.units) {
  const [x, y, w, d] = u.rect, o = W[u.wing].offsetX, r = [o + x, y, o + x + w, y + d];
  if (u.part) UNITS.at(-1).rects.push(r); else UNITS.push({ ...u, rects: [r], id: u.shop ?? `${u.wing}/${u.label}` });
}

export function setupModel(host, opts, flat) {
  let stage = null, dead = false;
  const state = { floor: opts.floor, sel: null, point: null, view: null, mode: '' };
  const caps = [];
  const layer = document.createElement('div');
  layer.className = 'm-names';
  layer.setAttribute('aria-hidden', 'true');
  const statusOf = (id) => { const s = shops.find((x) => x.id === id); return s ? live(s, now()).status : ''; };

  function paint() {
    if (!stage) return;
    const hot = state.point ?? state.sel;
    for (const c of caps) {
      const { u } = c, open = u.kind === 'shop' && statusOf(u.id) === 'open', s = shops.find((x) => x.id === u.id), offer = opts.vacantOnly && u.kind === 'vacant';
      const on = offer || (open && !opts.vacantOnly);
      c.uniforms.uLit.value = on ? 1 : 0;
      c.uniforms.uColor.value = raw(on ? C.open : u.kind === 'staff' ? C.staff : u.kind === 'blank' ? C.blank : u.kind === 'vacant' ? C.vacant : s?.paused ? C.paused : C.off);
      c.on = on;
      c.to = hot && hot === u.id && c.u.kind !== 'staff' ? 1 : 0;
      c.el?.classList.toggle('is-lit', on);
      c.el?.classList.toggle('is-hot', !!c.to);
    }
    for (const s of shops) stage.light(s.id, !opts.vacantOnly && statusOf(s.id) === 'open');
    stage.heat(hot);
    stage.redraw();
  }

  function build() {
    for (const u of UNITS) {
      if (!['shop', 'vacant', 'staff'].includes(u.kind)) continue;
      const y = u.shop === 'crepe' ? 2.24 : CUT[u.floor];
      add(u, y);
    }
    add({ kind: 'blank', floor: 2, rects: [[4.6, 16.5, 24.6, 19.5]], id: '' }, CUT[2]);
    for (const u of UNITS) if (u.kind === 'court' && u.label) label(u, 0.45, 'is-area').el.textContent = u.label;
    for (const [id, w] of Object.entries(W)) {
      const t = label({ kind: 'wing', rects: [[w.offsetX, 0, w.offsetX + w.w, w.d]], floor: 0 }, 0, 'is-wing', [w.offsetX + w.w * 0.36, 0, w.d + 1.7]);
      t.el.textContent = facility.wings.find((v) => v.id === id)?.name ?? '';
    }
    if (opts.views) for (const v of VIEWS) {
      const t = label({ kind: 'view', floor: v.floor, rects: [], id: v.id }, 0, 'is-view', [Math.min(v.eye[0], X1 + 4), v.floor === 1 ? 0.1 : 4.4, v.eye[2]]);
      t.el.textContent = v.id;
      const a = Math.atan2(v.look[2] - v.eye[2], v.look[0] - v.eye[0]), g = new THREE.CircleGeometry(4.2, 14, -a - 0.45, 0.9).rotateX(-Math.PI / 2).translate(Math.min(v.eye[0], X1 + 4), v.floor === 1 ? 0.5 : 4.45, v.eye[2]);
      t.fan = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false }));
      stage.scene.add(t.fan);
    }
  }
  const tags = [];
  function label(u, y, cls, at) {
    const el = document.createElement('span'), r = u.rects[0];
    el.className = cls;
    layer.append(el);
    const t = { u, el, at: at ?? [(r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2] };
    tags.push(t);
    return t;
  }
  function add(u, y) {
    const uniforms = { uColor: { value: raw(C.off) }, uHotColor: { value: raw(C.hot) }, uRect: { value: new THREE.Vector4(...u.rects[0]) }, uLit: { value: 0 }, uHot: { value: 0 }, uHatch: { value: u.kind === 'vacant' ? 1 : 0 } };
    const mat = new THREE.ShaderMaterial({ ...FACE, uniforms }), g = new THREE.Group();
    const meshes = u.rects.map((r) => { const m = new THREE.Mesh(slab([r[0] + 0.02, r[1] + 0.02, r[2] - 0.02, r[3] - 0.02], y - 0.2, y + 0.1), mat); m.userData = { unit: u }; g.add(m); return m; });
    const T = 0.13, edge = new THREE.MeshBasicMaterial({ color: C.edge, toneMapped: false });
    for (const [x0, z0, x1, z1] of u.rects) for (const [q, hides] of [[[x0 - T, z0 - T, x1 + T, z0 + T], (o) => o[3] === z0], [[x0 - T, z1 - T, x1 + T, z1 + T], (o) => o[1] === z1], [[x0 - T, z0 - T, x0 + T, z1 + T], () => false], [[x1 - T, z0 - T, x1 + T, z1 + T], () => false]]) {
      let parts = [[q[0], q[2]]];
      for (const o of u.rects) if (hides(o)) parts = parts.flatMap(([a, b]) => [[a, Math.min(b, o[0] + T)], [Math.max(a, o[2] - T), b]].filter(([a2, b2]) => b2 - a2 > 0.3));
      for (const [a, b] of parts) g.add(new THREE.Mesh(slab([a, q[1], b, q[3]], y, y + 0.18), edge));
    }
    g.visible = false;
    stage.scene.add(g);
    const c = { u, y, group: g, meshes, uniforms, to: 0 };
    if (u.kind === 'shop' || u.kind === 'vacant' || (u.kind === 'staff' && u.label)) Object.assign(c, label(u, y + 0.1, u.kind === 'staff' ? 'is-staff' : 'is-unit'));
    if (c.el) tags.find((t) => t.el === c.el).cap = c;
    caps.push(c);
  }

  const tight = () => { const [w, h] = stage.size(); return w < 520 || h < 330; };
  function dress() {
    const narrow = tight(), mode = narrow ? 'number' : 'name';
    if (mode !== state.mode) { state.mode = mode; opts.onLabels?.(mode); }
    layer.classList.toggle('is-narrow', narrow);
    for (const t of tags) {
      const { u, el } = t;
      if (!t.cap) continue;
      if (u.kind === 'staff') { el.textContent = u.label; continue; }
      const s = shops.find((x) => x.id === u.id), name = s?.name ?? u.label, sub = u.kind === 'vacant' ? tenant.spaces.find((v) => v.wing === u.wing && v.name === u.label)?.status ?? '' : s?.paused ? '休業中' : u.label ?? '';
      const no = narrow && s ? String(opts.numberOf(s)) : null;
      t.out = !narrow && u.id in OUT;
      const r = u.rects[0];
      t.at[0] = (r[0] + r[2]) / 2 + (t.out ? OUT[u.id] : 0);
      el.classList.toggle('is-out', t.out);
      el.classList.toggle('is-no', !!no && no !== name);
      el.replaceChildren(no ?? name, ...(sub && !no && !narrow && (!t.out || s?.paused) ? [Object.assign(document.createElement('small'), { textContent: sub })] : []));
    }
  }

  function onFrame(go) {
    const over = !state.view && !stage.moving, settled = Math.abs(stage.cutAt - CUT[state.floor]) < 1.2;
    state.show = go(state.show ?? 0, over && settled ? 1 : 0, over ? 7 : 18);
    layer.style.opacity = state.show.toFixed(3);
    layer.style.pointerEvents = 'none';
    for (const c of caps) {
      stage.layers.props.visible = !settled || !!state.view;
      c.group.visible = !state.view && c.u.floor === state.floor && settled;
      c.uniforms.uHot.value = go(c.uniforms.uHot.value, c.to, 12);
    }
    const [w] = stage.size();
    for (const t of tags) {
      const on = t.u.floor === state.floor || t.u.kind === 'wing', p = on && stage.project(...t.at);
      t.el.hidden = !p;
      if (t.fan) t.fan.visible = !state.view && on && settled;
      if (!p) continue;
      t.px = p;
      const lift = t.out ? (w < 700 ? 28 : 36) : 0;
      t.el.style.setProperty('--stem', `${lift}px`);
      t.el.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] - lift).toFixed(1)}px) translate(-50%,${t.out ? '-100%' : '-50%'})`;
    }
  }

  const pose = () => {
    const y = CUT[state.floor], [w] = stage.size(), edge = w < 520 ? 0.02 : 0.03;
    return { ...OVER, pad: [edge, edge, w < 520 ? 0.06 : 0.05, edge], fit: [[-5.6, 0, 0], [-5.6, 0, 22], [0, 0, 23.6], [X1, 0, 23], [X1 + 5, 0, 12], [4, y, 0], [X1, y, 0], [24, y, 0]] };
  };

  async function start() {
    stage = await createStage(host, { onFrame, onLost: fail });
    if (!stage || dead) return stage?.dispose() ?? fail();
    host.append(layer);
    build();
    dress();
    let small = tight();
    new ResizeObserver(() => { if (!stage || !host.clientWidth) return; const n = host.clientWidth < 520 || host.clientHeight < 330; if (n === small) return; small = n; requestAnimationFrame(() => { if (stage) { dress(); stage.redraw(); } }); if (!state.view) stage.go(pose()); }).observe(host);
    stage.cut(11, true);
    stage.go({ ...pose(), az: -52, el: 30 });
    stage.go(pose(), 1.5);
    setTimeout(() => stage && stage.cut(state.view ? 40 : CUT[state.floor]), calm.matches ? 0 : 500);
    paint();
    wire();
    clearTimeout(slow);
    host.classList.add('is-ready');
    return stage;
  }

  function wire() {
    let drag = null;
    const local = (e) => { const b = host.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const at = (e) => {
      const [x, y] = local(e);
      const v = tags.filter((t) => t.u.kind === 'view' && !t.el.hidden).map((t) => [Math.hypot(t.px[0] - x, t.px[1] - y), t.u.id]).sort((a, b) => a[0] - b[0])[0];
      const near = Math.min(...tags.filter((t) => t.cap && !t.el.hidden && t.u.kind !== 'staff').map((t) => Math.hypot(t.px[0] - x, t.px[1] - y)));
      if (v && v[0] < (e.pointerType === 'mouse' ? 15 : 22) && v[0] <= near) return { view: v[1] };
      const flag = tags.find((t) => t.out && !t.el.hidden && Math.abs(t.px[0] - x) < t.el.offsetWidth / 2 + 4 && y < t.px[1] && y > t.px[1] - 40 - t.el.offsetHeight);
      if (flag) return { u: flag.u };
      const h = stage.hit(x, y, caps.filter((c) => c.group.visible).flatMap((c) => c.meshes)), u = h?.object.userData.unit ?? (h && UNITS.find((q) => q.floor === state.floor && q.rects.some((r) => h.point.x > r[0] - 0.4 && h.point.x < r[2] + 0.4 && h.point.z > r[1] - 0.4 && h.point.z < r[3] + 0.4)));
      return u && (u.kind === 'shop' || u.kind === 'vacant') ? { u } : null;
    };
    host.addEventListener('pointermove', (e) => {
      if (drag) {
        drag.far ||= Math.abs(e.clientX - drag.x) > 6;
        const lim = state.view ? 0.7 : 1.9, k = state.view ? 0.0035 : 0.006;
        stage.tilt(Math.max(-lim, Math.min(lim, drag.az - (e.clientX - drag.x) * k * (state.view ? -1 : 1))));
        return;
      }
      if (e.pointerType !== 'mouse' || stage.moving || state.view) return;
      const hit = at(e);
      host.style.cursor = hit ? 'pointer' : 'grab';
      opts.onHover?.(hit?.u ? { id: hit.u.id, kind: hit.u.kind } : null);
      state.point = hit?.u?.id ?? null;
      paint();
    });
    host.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button, a') || stage.moving) return; drag = { x: e.clientX, az: stage.want.az, far: false }; });
    let tap = null;
    host.addEventListener('pointerup', (e) => { tap = drag && !drag.far && !state.view ? e : null; drag = null; });
    host.addEventListener('click', () => {
      const e = tap;
      tap = null;
      if (!e) return;
      const hit = at(e);
      if (hit?.view) opts.onView?.(hit.view); else if (hit?.u) opts.onPick?.({ id: hit.u.id, kind: hit.u.kind });
    });
    host.addEventListener('pointercancel', () => { drag = null; });
    host.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !drag) { opts.onHover?.(null); state.point = null; paint(); } });
    addEventListener('pointerup', () => { drag = null; });
  }

  const slow = setTimeout(() => flat(true), 5000);
  function fail() { clearTimeout(slow); dead = true; stage = null; layer.remove(); flat(true); }
  start().then((s) => { if (s) flat(false); }).catch((e) => { console.warn(e); fail(); });

  return {
    relight: paint,
    setFloor(f) {
      if (f === state.floor) return;
      state.floor = f;
      if (!stage) return;
      const was = state.view;
      state.view = null;
      host.classList.remove('is-in');
      dress();
      stage.cut(CUT[f]);
      stage.go(pose(), was ? 1.4 : 0.9);
    },
    select(id) { state.sel = id || null; state.point = null; paint(); },
    highlight(id) { state.point = id || null; paint(); },
    look(id) {
      if (!stage) return false;
      const v = VIEWS.find((x) => x.id === id) ?? null, was = state.view;
      if (!v && !was) return true;
      state.view = v;
      host.classList.toggle('is-in', !!v);
      state.point = null;
      stage.cut(v ? 40 : CUT[state.floor]);
      stage.go(v ?? pose(), was && v ? 1.5 : 1.9, { lift: was && v ? 0.35 : 0 });
      paint();
      return true;
    },
  };
}
