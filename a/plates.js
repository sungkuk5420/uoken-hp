import { colorOf, colors, west, westEst } from '../real/facts.js';
import { plan, shops } from '../data.js';
import { esc } from '../shared.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 734px)');
const finger = matchMedia('(hover: none)');
const S = 40;
const OFF = plan.wings.main.offsetX;
const no = (id) => String(shops.findIndex((s) => s.id === id) + 1).padStart(2, '0');
const nameOf = (id) => shops.find((s) => s.id === id).name;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const PAPER = '#f8f7f3';
export const wash = (hex) => {
  const c = rgb(hex), p = rgb(PAPER), dark = 1 - (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, k = 0.5 + 0.3 * dark;
  return `#${c.map((v, i) => Math.round(p[i] + (v - p[i]) * k).toString(16).padStart(2, '0')).join('')}`;
};
document.head.insertAdjacentHTML('beforeend', `<style>.plate{${Object.keys(colors).map((n) => `--re-${n}:${wash(colorOf(n))}`).join(';')}}</style>`);

const files = new Map();
const load = async (name) => { const r = await fetch(new URL(`../real/${name}.svg`, import.meta.url)); if (!r.ok) throw new Error(`${name}.svg ${r.status}`); return r.text(); };
const file = (name) => {
  if (!files.has(name)) files.set(name, load(name).catch(() => new Promise((r) => { setTimeout(r, 600); }).then(() => load(name))));
  return files.get(name);
};
async function draw(name, { box, line = false } = {}) {
  const t = document.createElement('template');
  t.innerHTML = await file(name);
  const svg = t.content.querySelector('svg');
  svg.querySelector('title')?.remove();
  for (const t of svg.querySelectorAll('.re-dims text')) if (t.textContent.startsWith('±0')) t.setAttribute('y', Number(t.getAttribute('y')) + 10);
  if (box) svg.setAttribute('viewBox', box.join(' '));
  if (line) svg.classList.add('re-line');
  const strokes = svg.querySelectorAll('path, ellipse');
  strokes.forEach((p, i) => { if (!p.matches('.re-dash, [data-join]')) p.setAttribute('pathLength', '1'); p.style.setProperty('--i', (i / strokes.length).toFixed(3)); });
  return svg;
}

const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target);
  e.target.classList.replace('wait-ink', 'inking');
  setTimeout(() => e.target.classList.remove('inking'), 3200);
}), { threshold: 0.2 });
const ink = (el) => { if (calm.matches) return; el.classList.add('wait-ink'); seen.observe(el); };

const LEGIBLE = 0.62;
const fit = new ResizeObserver((es) => es.forEach(({ target: svg }) => {
  const k = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
  if (!k) return;
  svg.style.setProperty('--k', Math.min(1.7, Math.max(1, 1.05 / k)).toFixed(2));
  svg.classList.toggle('nodim', k < LEGIBLE);
}));

const px = (x) => 40 + (x + 5) * S, py = (y) => 80 + y * S;
const PLAN_BOX = { all: [px(-4.6), py(-2.2), 56.1 * S, 24.9 * S], west: [px(-3.2), py(-2.2), 28.4 * S, 24.9 * S], main: [px(25), py(-2.2), 26.2 * S, 24.9 * S] };
const unitsOf = (floor) => plan.units.filter((u) => u.floor === floor);
const idOf = (u) => u.shop ?? (u.kind === 'vacant' ? `${u.wing}/${u.label}` : null);
const hrefOf = (id) => (id.includes('/') ? 'tenant.html' : `shop.html?id=${encodeURIComponent(id)}`);

function hits(svg, floor, links) {
  const by = new Map();
  for (const u of unitsOf(floor)) { const id = idOf(u); if (!id) continue; const [x, y, w, d] = u.rect, X = px(plan.wings[u.wing].offsetX + x); by.set(id, `${by.get(id) ?? ''}M${X} ${py(y)}h${w * S}v${d * S}h${-w * S}z`); }
  const rooms = svg.querySelector('[data-part="rooms"]');
  rooms.insertAdjacentHTML('afterend', [...by].map(([id, d]) => { const p = `<path class="hit" data-id="${esc(id)}" d="${d}"/>`; return links ? `<a href="${esc(hrefOf(id))}" tabindex="-1" aria-hidden="true">${p}</a>` : p; }).join(''));
}
function planTags(floor, box) {
  const tags = [];
  for (const u of unitsOf(floor)) {
    if (u.part || u.kind === 'stairs' || (u.floor === 2 && u.kind === 'staff')) continue;
    const [x, y, w, d] = u.rect, id = idOf(u), text = u.shop ? nameOf(u.shop) : u.kind === 'vacant' ? `${u.label} 空き区画` : u.label;
    if (!text) continue;
    tags.push({ x: px(plan.wings[u.wing].offsetX + x + w / 2), y: py(y + d / 2), w: w * S, h: d * S, id, no: u.shop ? no(u.shop) : '', text, short: u.kind === 'vacant' ? u.label : '', cls: id ? 'room' : 'minor' });
  }
  const street = (x, text) => ({ x: px(x), y: py(11), w: 80, h: 500, text, cls: 'street' });
  tags.push({ x: px(12.3), y: py(-1.2), text: '西館', cls: 'wing' }, { x: px(OFF + 9.1), y: py(-1.2), text: '本館', cls: 'wing' }, { x: px(OFF - 2), y: 36, text: '北', cls: 'north' }, street(-2, '道路'), street(OFF + 18.3 + 2.2, '歩行者の通り'));
  return tags.filter((t) => t.x > box[0] && t.x < box[0] + box[2]);
}
function putTags(host, tags, [bx, by, bw, bh]) {
  host.innerHTML = tags.map((t, i) => `<${t.href ? `a href="${esc(t.href)}" tabindex="-1"` : 'span'} class="tag ${t.cls ?? ''}" data-i="${i}"${t.id ? ` data-id="${esc(t.id)}"` : ''} style="left:${((t.x - bx) / bw * 100).toFixed(2)}%;top:${((t.y - by) / bh * 100).toFixed(2)}%">${t.no ? `<i>${t.no}</i>` : ''}${t.text ? `<b>${esc(t.text)}</b>` : ''}</${t.href ? 'a' : 'span'}>`).join('');
  const lay = () => {
    const k = host.clientWidth / bw;
    if (k) for (const el of host.children) {
      const t = tags[el.dataset.i], b = el.querySelector('b');
      if (!b || !t.w || t.cls === 'street') continue;
      const W = t.w * k - 6, H = t.h * k, room = W - (t.no ? 24 : 0);
      if (t.short) b.textContent = room >= t.text.length * 11.5 ? t.text : t.short;
      b.hidden = !(H >= 17 && room >= b.textContent.length * 12.4) && !(t.no && H >= 46 && W >= t.text.length * 12.4);
      el.classList.toggle('two', !b.hidden && Boolean(t.no) && room < b.textContent.length * 12.4);
    }
  };
  new ResizeObserver(lay).observe(host);
}
async function planSheet(floor, wing = 'all', { links = true, on } = {}) {
  const box = PLAN_BOX[wing], svg = await draw(`site-plan-${floor}f`, { box }), el = document.createElement('div');
  svg.setAttribute('aria-label', `潮さい市場 配置図 ${floor}階${wing === 'all' ? '' : `(${wing === 'west' ? '西館' : '本館'})`}`);
  hits(svg, floor, links);
  el.className = 'sheet plan';
  el.innerHTML = '<div class="tags" aria-hidden="true"></div>';
  el.prepend(svg);
  putTags(el.lastElementChild, planTags(floor, box), box);
  if (on) mark(el, on);
  return el;
}
const mark = (root, id) => root.querySelectorAll('[data-id]').forEach((el) => el.classList.toggle('on', el.dataset.id === id));

const SIDE = {
  'west-elevation': { box: [16, 28, 1085, 510], bare: [28, 28, 922, 416], shops: { pudding: [34, 256, 370, 442], zin: [452, 266, 632, 424], umigohan: [702, 54, 940, 442] } },
  'main-elevation': { box: [16, 48, 1010, 510], bare: [16, 48, 856, 426], shops: { fuwafuwa: [388, 64, 862, 472], tsuboimo: [150, 346, 232, 472] } },
  'west-section-north': { box: [30, 54, 1360, 516], bare: [30, 54, 1180, 430], shops: { crepe: [642, 366, 806, 446] } },
  'west-section-south': { box: [30, 54, 1360, 516], bare: [30, 54, 1180, 430], shops: {} },
};
export const sideOf = (id) => Object.keys(SIDE).find((k) => SIDE[k].shops[id]);

const figure = (html, cap, cls = '') => { const f = document.createElement('figure'); f.className = `plate ${cls}`; f.append(...html); if (cap) f.insertAdjacentHTML('beforeend', `<figcaption>${cap}</figcaption>`); return f; };
const NOTE = '現地の映像をもとにした見取り図です。寸法は目安です。';
const orNull = (p) => p.catch((e) => { console.warn(e); return null; });
const cap = (title, text) => `<b>${title}</b>${text}`;

export async function side(host, name, title, text) {
  const { box, bare } = SIDE[name], svg = await draw(name, { box }), pan = document.createElement('div');
  pan.className = 'pan'; pan.append(svg);
  svg.style.setProperty('--w', `${Math.round(box[2] * 0.75)}px`);
  const pannable = () => { const on = pan.scrollWidth > pan.clientWidth + 1; pan.toggleAttribute('tabindex', on); if (on) { pan.tabIndex = 0; pan.setAttribute('role', 'region'); pan.setAttribute('aria-label', `${title}(横に動かせます)`); } else { pan.removeAttribute('role'); pan.removeAttribute('aria-label'); } };
  new ResizeObserver(pannable).observe(pan);
  fit.observe(svg);
  const f = figure([pan], cap(title, `${text}${NOTE}`)), zoom = document.createElement('button');
  zoom.type = 'button'; zoom.className = 'zoom';
  let big = false;
  const set = () => {
    const small = f.clientWidth < box[2] * LEGIBLE;
    pan.classList.toggle('small', small); pan.classList.toggle('big', small && big);
    svg.setAttribute('viewBox', (small && !big ? bare : box).join(' '));
    zoom.hidden = !small; zoom.textContent = big ? '全体を見る' : '拡大する';
  };
  zoom.addEventListener('click', () => { big = !big; set(); if (big) pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) * 0.3; });
  new ResizeObserver(set).observe(f);
  pan.after(zoom);
  host.append(f); ink(f);
}

export async function floorPlan(host, floor, { links = true, text = '上が北です。', list } = {}) {
  const f = figure([], cap(`配置図 ${floor}階`, `${text}現地の映像と店舗配置図をもとにした見取り図です。寸法は目安です。`), 'plan-plate');
  const fill = async () => { const parts = await Promise.all((phone.matches ? ['west', 'main'] : ['all']).map((w) => planSheet(floor, w, { links }))); f.querySelectorAll('.sheet').forEach((el) => el.remove()); f.prepend(...parts); };
  await fill();
  phone.addEventListener('change', fill);
  host.append(f); ink(f);
  const over = (e) => { const el = e.target.closest?.('[data-id]'); mark(f, el?.dataset.id ?? null); if (list) mark(list, el?.dataset.id ?? null); };
  for (const el of [f, list]) { el?.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') over(e); }); el?.addEventListener('pointerleave', () => { mark(f, null); if (list) mark(list, null); }); }
  list?.addEventListener('focusin', over); list?.addEventListener('focusout', () => { mark(f, null); mark(list, null); });
}

export async function sitePlan(host) {
  const el = await planSheet(1, 'all', { links: false });
  const f = figure([el], cap('配置図', `上が北です。西館の正面は西側の道路に、本館の正面は東側の歩行者の通りに向いています。現地の映像と店舗配置図をもとにした見取り図で、寸法は目安です。`), 'plan-plate site');
  host.append(f); ink(f);
}

export async function where(host, s) {
  const name = sideOf(s.id), out = [];
  const pair = name && await orNull(Promise.all([0, 1].map(() => draw(name, { box: SIDE[name].bare }))));
  if (pair) {
    const { bare: crop, shops: { [s.id]: r } } = SIDE[name], el = document.createElement('div'), [under, over] = pair;
    el.className = 'sheet spot';
    const at = (v, i) => ((v - crop[i]) / crop[i + 2] * 100).toFixed(2);
    over.style.clipPath = `inset(${at(r[1], 1)}% ${(100 - at(r[2], 0)).toFixed(2)}% ${(100 - at(r[3], 1)).toFixed(2)}% ${at(r[0], 0)}%)`;
    over.setAttribute('aria-hidden', 'true');
    el.append(under, over);
    el.insertAdjacentHTML('beforeend', `<i class="bracket" style="left:${at(r[0], 0)}%;width:${((r[2] - r[0]) / crop[2] * 100).toFixed(2)}%"></i>`);
    out.push(figure([el], cap({ 'west-elevation': '西館 西側立面図', 'main-elevation': '本館 東側立面図', 'west-section-north': '西館 断面図' }[name], '色のついたところがこの店舗です。'), 'where-side'));
  }
  const floors = [...new Set(plan.units.filter((u) => u.shop === s.id).map((u) => u.floor))];
  for (const f of floors) { const sheet = await orNull(planSheet(f, s.wing, { on: s.id })); if (sheet) out.push(figure([sheet], cap(`${s.wing === 'west' ? '西館' : '本館'} ${f}階`, '上が北です。濃い区画がこの店舗です。'), 'plan-plate where-plan')); }
  if (!out.length) throw new Error(`図面なし: ${s.id}`);
  host.classList.toggle('duo', floors.length > 1);
  host.append(...out);
  host.insertAdjacentHTML('beforeend', '<p class="note">現地の映像と店舗配置図をもとにした見取り図です。寸法は目安です。</p>');
  out.forEach(ink);
}

export async function blueprint(host, names) {
  const BOX = { 'west-elevation': [28, 40, 930, 402], 'main-elevation': [52, 60, 812, 412] };
  for (const n of names) { const svg = await draw(n, { box: BOX[n], line: true }); svg.removeAttribute('role'); svg.setAttribute('aria-hidden', 'true'); svg.style.setProperty('--w', BOX[n][2]); host.append(svg); }
}

const ALL = [
  { key: '正面', svg: 'west-elevation', title: '西館 西側立面図', text: '道路から見た正面です。', az: 180, el: 0, at: (cx, cy) => [12, (440 - cy) / S, (cx - 50) / S], cut: { z: 30, h: 14, x: 24.8 } },
  { key: '断面', svg: 'west-section-north', title: '西館 断面図', text: '中庭から木の階段で2階へ上がります。', az: 90, el: 0, at: (cx, cy) => [(cx - 50) / S - 4, (460 - cy) / S, 12], cut: { z: 15.45, h: 14, x: 24.8 } },
  { key: '立体', title: 'アクソメ図', text: '手前が西館、奥が本館です。', az: 158, el: 33, cut: { z: 30, h: 14, x: 60 } },
  { key: '2階', floor: 2, title: '配置図 2階', text: '上が北です。', az: 90, el: 90, cut: { z: 30, h: 5.3, x: 60 } },
  { key: '1階', floor: 1, title: '配置図 1階', text: '上が北です。', az: 90, el: 90, cut: { z: 30, h: 2.9, x: 60 } },
];
const mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const rad = (d) => (d * Math.PI) / 180;
const axes = (az, el) => { const [a, e] = [rad(az), rad(el)], c = Math.cos, s = Math.sin; return { d: [c(e) * c(a), s(e), c(e) * s(a)], u: [-s(e) * c(a), c(e), -s(e) * s(a)], r: [s(a), 0, -c(a)] }; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export async function stage(host) {
  host.innerHTML = `<div class="pin plate">
    <div class="view"><canvas aria-hidden="true"></canvas></div>
    <div class="stage-bar"><div class="tabs" role="group" aria-label="図面をえらぶ">${ALL.map((v) => `<button type="button" data-key="${v.key}"${v.svg || v.floor ? '' : ' disabled'}>${v.key}</button>`).join('')}</div>
    <p class="stage-cap" aria-live="polite"></p></div></div>`;
  const pin = host.firstElementChild, view = pin.querySelector('.view'), canvas = view.firstElementChild, bar = pin.querySelector('.tabs'), capEl = pin.querySelector('.stage-cap');
  for (const v of ALL) if (v.svg) v.box = SIDE[v.svg][phone.matches ? 'bare' : 'box']; else if (v.floor) { v.box = PLAN_BOX.all; v.at = (cx, cy) => [(cx - 40) / S - 5, 0, (cy - 80) / S]; }
  const drawn = await Promise.all(ALL.map((v) => orNull((async () => {
    if (v.floor) return planSheet(v.floor);
    const el = document.createElement('div');
    el.className = 'sheet';
    if (v.svg) {
      const svg = await draw(v.svg, { box: v.box }), tags = document.createElement('div');
      fit.observe(svg);
      tags.className = 'tags'; tags.setAttribute('aria-hidden', 'true');
      putTags(tags, Object.entries(SIDE[v.svg].shops).map(([id, r]) => ({ x: mid(r)[0], y: id === 'umigohan' ? 330 : mid(r)[1] + (id === 'pudding' ? 60 : 0), id, no: no(id), href: hrefOf(id), cls: 'dot' })), v.box);
      el.append(svg, tags);
    } else { el.classList.add('axo'); el.innerHTML = '<div class="tags" aria-hidden="true"><span class="tag wing">西館</span><span class="tag wing">本館</span></div>'; }
    return el;
  })())));
  view.append(...drawn.filter(Boolean));
  const AXO = ALL.findIndex((v) => !v.svg && !v.floor), got = ALL.map((v, i) => i).filter((i) => drawn[i] && i !== AXO), VIEWS = got.map((i) => ALL[i]), sheets = got.map((i) => drawn[i]), axoAt = got.filter((i) => i < AXO).length;
  const button = (v) => bar.querySelector(`[data-key="${v.key}"]`);
  if (VIEWS.length < 2) throw new Error('図面が足りない');
  ALL.forEach((v, i) => { if (!drawn[i]) button(v).remove(); });
  drawn[AXO].style.visibility = 'hidden';
  ink(pin);

  let W = 0, H = 0, model = null, shown = -1, state = null, raf = 0;
  const roomy = matchMedia('(min-width: 735px) and (min-height: 640px)'), pinned = () => !calm.matches && roomy.matches;
  const place = () => {
    W = view.clientWidth; H = view.clientHeight;
    VIEWS.forEach((v, i) => {
      if (v.box) {
        const k = Math.min(W / v.box[2], H / v.box[3]), w = v.box[2] * k, h = v.box[3] * k;
        Object.assign(sheets[i].style, { width: `${w}px`, height: `${h}px`, left: `${(W - w) / 2}px`, top: `${(H - h) / 2}px` });
        v.scale = k * S; v.target = v.at(v.box[0] + v.box[2] / 2, v.box[1] + v.box[3] / 2);
      } else {
        const { r, u } = axes(v.az, v.el), lim = [[1e9, -1e9], [1e9, -1e9]], pts = [[-7, 0, -2], [-7, 0, 24]];
        for (const x of [-1, 49]) for (const y of [0, 9.8]) for (const z of [-0.5, 22.5]) pts.push([x, y, z]);
        for (const p of pts) [r, u].forEach((a, j) => { const q = dot(p, a); lim[j] = [Math.min(lim[j][0], q), Math.max(lim[j][1], q)]; });
        v.scale = Math.min(W / (lim[0][1] - lim[0][0]), H / (lim[1][1] - lim[1][0])) * 0.96;
        const [a, b] = lim.map(([lo, hi]) => (lo + hi) / 2), d = axes(v.az, v.el).d;
        v.target = [0, 1, 2].map((j) => r[j] * a + u[j] * b + d[j] * 10);
        [...sheets[i].querySelectorAll('.tag')].forEach((el, j) => { const p = [[4, 9.6, 0], [OFF, 10.2, 0]][j]; el.style.left = `${Math.max(62, W / 2 + (dot(p, r) - a) * v.scale)}px`; el.style.top = `${H / 2 - (dot(p, u) - b) * v.scale}px`; });
      }
    });
    model?.resize(W, H);
  };
  const stateOf = (v) => [v.az, v.el, Math.log(v.scale), ...v.target, v.cut.z, v.cut.h, v.cut.x];
  const framed = (s, w) => {
    if (w <= 0) return s;
    const [az, el, zoom, tx, ty, tz, cz, ch, cx] = s, { r, u } = axes(az, el), lim = [[1e9, -1e9], [1e9, -1e9]];
    for (const x of [-7, Math.min(cx, 53)]) for (const y of [0, Math.min(ch, 10.5)]) for (const z of [-2, Math.min(cz, 24)]) [r, u].forEach((a, j) => { const q = dot([x, y, z], a); lim[j] = [Math.min(lim[j][0], q), Math.max(lim[j][1], q)]; });
    const most = Math.log(Math.min(W / (lim[0][1] - lim[0][0]), H / (lim[1][1] - lim[1][0])) * 0.96), t = [tx, ty, tz], [a, b] = [r, u].map((v, j) => (lim[j][0] + lim[j][1]) / 2 - dot(t, v));
    return [az, el, zoom + (Math.min(zoom, most) - zoom) * w, ...t.map((v, j) => v + (r[j] * a + u[j] * b) * w), cz, ch, cx];
  };
  const between = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const name = (i) => {
    if (i === shown) return;
    shown = i; mark(view, null);
    [...bar.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === VIEWS[i].key)));
    capEl.innerHTML = cap(VIEWS[i].title, VIEWS[i].text);
  };
  const paint = (from, to, k, start) => {
    const fade = model ? 0.1 : 0.5, sheet = k <= fade ? from : k >= 1 - fade ? to : -1, a = k <= fade ? 1 - k / fade : k >= 1 - fade ? 1 - (1 - k) / fade : 0;
    sheets.forEach((el, i) => { const o = i === sheet ? a : 0; el.style.opacity = o; el.style.visibility = o > 0 ? 'visible' : 'hidden'; el.classList.toggle('live', o > 0.9); });
    canvas.style.opacity = 1 - Math.max(0, a * 2 - 1) * (sheet >= 0 && VIEWS[sheet].box ? 1 : 0);
    name(k < 0.5 && from >= 0 ? from : to);
    const m = Math.max(0, Math.min(1, (k - 0.06) / 0.88));
    state = between(start ?? stateOf(VIEWS[from]), stateOf(VIEWS[to]), ease(m));
    model?.draw(framed(state, Math.min(1, Math.sin(Math.PI * ease(m)) * 1.8)));
  };
  let now = 0, held = false, goal = -1;
  const scroll = () => {
    raf = 0;
    const span = host.offsetHeight - pin.offsetHeight, p = Math.max(0, Math.min(1, (parseFloat(getComputedStyle(pin).top) - host.getBoundingClientRect().top) / span)), t = p * (VIEWS.length - 1), i = Math.min(VIEWS.length - 2, Math.floor(t));
    now = Math.round(t); held = p > 0 && host.getBoundingClientRect().bottom > innerHeight * 0.6;
    paint(i, i + 1, Math.max(0, Math.min(1, (t - i - 0.22) / 0.56)));
  };
  const onScroll = () => { if (pinned() && !raf) raf = requestAnimationFrame(scroll); };
  const seek = (i, behavior) => scrollTo({ top: scrollY + host.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top) + ((host.offsetHeight - pin.offsetHeight) * i) / (VIEWS.length - 1), behavior });
  const go = (i) => {
    if (pinned()) { goal = i; seek(i, 'smooth'); return; }
    if (i === now) return;
    const from = now, start = state, ms = calm.matches ? 0 : model ? 1400 : 500; now = i;
    cancelAnimationFrame(raf); raf = 0;
    if (!ms) { paint(i, i, 0); return; }
    const t0 = performance.now(), step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); paint(from, i, k, start); raf = k < 1 ? requestAnimationFrame(step) : 0; };
    raf = requestAnimationFrame(step);
  };
  const renew = (i) => { cancelAnimationFrame(raf); raf = 0; shown = -1; now = i; if (pinned() && (held || goal >= 0)) seek(i, 'instant'); goal = -1; reset(); };
  const solid = () => {
    VIEWS.splice(axoAt, 0, ALL[AXO]); sheets.splice(axoAt, 0, drawn[AXO]); button(ALL[AXO]).disabled = false;
    const i = goal >= 0 ? goal : now;
    renew(i >= axoAt ? i + 1 : i);
  };
  const flat = () => {
    canvas.hidden = true; button(ALL[AXO]).remove(); drawn[AXO].remove();
    let i = goal >= 0 ? goal : now;
    if (VIEWS[axoAt] === ALL[AXO]) { VIEWS.splice(axoAt, 1); sheets.splice(axoAt, 1); if (i >= axoAt) i = Math.max(0, i - 1); }
    renew(i);
  };
  const relax = () => {
    if (held && !pinned()) { held = false; scrollTo({ top: scrollY + host.getBoundingClientRect().top - 72, behavior: 'instant' }); }
    reset();
  };
  bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(VIEWS.findIndex((v) => v.key === b.dataset.key)); });
  view.addEventListener('click', (e) => {
    if (!finger.matches) return;
    e.preventDefault();
    const gap = (l, t, r, b) => Math.hypot(Math.max(l - e.clientX, 0, e.clientX - r), Math.max(t - e.clientY, 0, e.clientY - b));
    const far = (el) => {
      if (!el.matches('.hit')) { const r = el.getBoundingClientRect(); return gap(r.left, r.top, r.right, r.bottom); }
      const { a: k, e: ox, f: oy } = el.getScreenCTM();
      return Math.min(...[...el.getAttribute('d').matchAll(/M(\S+) ([^h]+)h([^v]+)v([^h]+)/g)].map((m) => { const [x, y, w, d] = m.slice(1).map(Number); return gap(ox + x * k, oy + y * k, ox + (x + w) * k, oy + (y + d) * k); }));
    };
    const [near] = [...view.querySelectorAll('.live :is(.hit, .dot)')].map((el) => [far(el), el.dataset.id]).filter(([d]) => d <= 24).sort((a, b) => a[0] - b[0]);
    if (!near) { const i = shown; shown = -1; name(i); return; }
    const id = near[1], room = id.includes('/');
    mark(view, id);
    capEl.innerHTML = `<b>${esc(room ? `${id.split('/')[1]} 空き区画` : `${no(id)} ${nameOf(id)}`)}</b><a class="link" href="${esc(hrefOf(id))}">${room ? '出店のご案内へ' : '店舗のページへ'}</a>`;
  });
  const reset = () => { place(); if (pinned()) scroll(); else if (!raf) paint(now, now, 0); };
  new ResizeObserver(reset).observe(view);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('scrollend', () => { goal = -1; });
  calm.addEventListener('change', relax); roomy.addEventListener('change', relax);
  reset();
  try {
    const { lineModel } = await import('./line-model.js');
    model = lineModel(canvas, { onLost: () => { model = null; flat(); } });
  } catch (e) { console.warn(e); }
  if (!model) flat(); else solid();
}
