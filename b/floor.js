import { facility, plan, shops } from '../data.js';
import { esc, placeText, wingName } from '../shared.js';
import { onDemoChange } from '../demo-state.js';
import { mountChrome, img, statusHtml, everyMinute, vtName, floorLabel, reduced, planHtml, siteRatio, shopNo, unitText, units, bounds, outline, clip, edgeSvg, PHOTO_NOTE } from './site.js';
import { mountModel } from './model.js';
import { extHtml, mountExterior } from './exterior.js';

mountChrome();
const $ = (id) => document.getElementById(id);
const floors = [...facility.floors].sort((a, b) => a.floor - b.floor);
const nums = floors.map((f) => f.floor);
const unitsOn = (floor) => units.filter((u) => u.floor === floor);
const shopsOn = (floor) => shops.filter((s) => unitsOn(floor).some((u) => u.shop === s.id));
const vacantOn = (floor) => unitsOn(floor).filter((u) => u.kind === 'vacant');

const fromHash = () => {
  const n = Number(location.hash.replace(/^#/, '').replace(/F$/i, ''));
  return nums.includes(n) ? n : nums[0];
};
let sel = fromHash();
let model = null;

const heightOf = (u) => (u.kind === 'stairs' && u.floor > nums[0] ? HEIGHT.passage : HEIGHT[u.kind]);
const HEIGHT = { shop: 2.6, vacant: 2.6, staff: 2.6, stairs: 1.2, court: 0.1, passage: 0.1 };
const block = (u) => {
  const [x, y, w, d] = bounds(u);
  const pts = outline(u);
  const walls = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length];
    if (b[0] < a[0]) return `<i class="front" style="--fx:${b[0] - x};--fy:${a[1] - y};--len:${a[0] - b[0]}"></i>`;
    if (b[1] < a[1]) return `<i class="side" style="--fx:${a[0] - x};--fy:${b[1] - y};--len:${a[1] - b[1]}"></i>`;
    return '';
  }).join('');
  const top = u.rects.length > 1 ? `<i class="top ell" style="${clip(u)}">${edgeSvg(u)}</i>` : '<i class="top"></i>';
  const pin = `--px:${u.rect[0] - x + u.rect[2] / 2};--py:${u.rect[1] - y + u.rect[3] / 2}`;
  const s = u.kind === 'shop' ? shops.find((v) => v.id === u.shop) : null;
  return `<div class="blk k-${u.kind}${s?.paused ? ' paused' : ''}"${s ? ` data-shop="${esc(s.id)}"` : ''} style="--x:${x};--y:${y};--w:${w};--d:${d};--h:${heightOf(u)}">
    ${top}${walls}${s ? `<b class="pin" style="${pin}">${shopNo(s.id)}</b>` : u.kind === 'vacant' ? `<b class="pin vac" style="${pin}">${esc(u.label.replace(/号$/, ''))}</b>` : ''}</div>`;
};
$('tower').innerHTML = floors.map((f, z) => `
  <div class="slab" data-f="${f.floor}" style="--z:${z}">
    ${Object.entries(plan.wings).map(([id, g]) => `<div class="lot" style="--x:${g.offsetX};--w:${g.w};--d:${g.d}">
      <i class="ground"></i>${unitsOn(f.floor).filter((u) => u.wing === id).map(block).join('')}
      ${z ? '' : `<span class="lot-name">${esc(wingName(id))}</span>`}</div>`).join('')}
    <span class="slab-tag">${floorLabel(f.floor)}</span>
  </div>`).join('');
$('tower').style.setProperty('--site-w', Math.max(...Object.values(plan.wings).map((g) => g.offsetX + g.w)));
$('tower').style.setProperty('--site-d', Math.max(...Object.values(plan.wings).map((g) => g.d)));

const countText = (n) => [`${shopsOn(n).length}店舗`, vacantOn(n).length ? `空き区画${vacantOn(n).length}` : ''].filter(Boolean).join('・');
$('tabs').innerHTML = floors.map((f) => `
  <button type="button" role="tab" class="fl-tab" id="tab-${f.floor}" aria-controls="panel" data-f="${f.floor}">
    <span class="serif">${floorLabel(f.floor)}</span><span class="nm">${countText(f.floor)}</span>
  </button>`).join('');

const shopRow = (s, now) => `<li data-shop="${esc(s.id)}"><a href="shop.html?id=${encodeURIComponent(s.id)}">
      <span class="no serif">${shopNo(s.id)}</span>
      <div class="ph">${img(s.photo, s.name, { vt: vtName('shop', s.id), w: 600, h: 450, note: s.category })}</div>
      <div><p class="ct">${esc(placeText(s))}　${esc(s.category)}</p><p class="nm">${esc(s.name)}</p><span data-st="${esc(s.id)}">${statusHtml(s, now)}</span></div>
    </a></li>`;
const vacantRow = (u) => `<li class="vacant" data-unit="${esc(`${u.wing}/${u.label}`)}"><a href="tenant.html">
      <div><p class="ct">${esc(wingName(u.wing))} ${u.floor}階</p><p class="nm">${esc(unitText(u))}</p></div><span class="go">出店のご案内</span>
    </a></li>`;

function panelHtml(f) {
  const now = new Date();
  const wings = facility.wings.map((w) => ({
    name: w.name,
    rows: shopsOn(f.floor).filter((s) => s.wing === w.id).map((s) => shopRow(s, now)).join('') +
      vacantOn(f.floor).filter((u) => u.wing === w.id).map(vacantRow).join(''),
  })).filter((w) => w.rows);
  return `
    <h2 class="fl-num"><span aria-hidden="true">${floorLabel(f.floor)}</span><span class="vh">${esc(f.name)}</span></h2>
    <p class="fl-text">${esc(f.text)}</p>
    <div class="fl-plan plan" style="--ratio:${siteRatio}" aria-hidden="true">${planHtml(f.floor, { links: true, seen: true })}</div>
    ${wings.map((w) => `<section class="fl-wing"><h3 class="h3">${esc(w.name)}</h3><ul class="fl-shops">${w.rows}</ul></section>`).join('')}
    <p class="sub small fl-photo-note">${PHOTO_NOTE}。図はおおよその配置です。</p>
    <div class="fl-tour">
      <p class="h3">館内を立体で見る</p>
      <p class="sub small">3D館内ツアーでは、階の中を見わたしたり、歩いて回ったりできます。</p>
      <p class="links"><a class="go" href="../demo/tour/">3D館内ツアー</a><a class="go" href="../demo/tour/#walk">館内を歩く</a></p>
    </div>`;
}

function select(n, { focus = false, animate = true } = {}) {
  sel = n;
  document.querySelectorAll('.slab').forEach((el) => el.classList.toggle('sel', Number(el.dataset.f) === n));
  $('tower').dataset.sel = n;
  model?.highlight(null);
  model?.setFloor(n);
  document.querySelectorAll('.fl-tab').forEach((t) => {
    const on = Number(t.dataset.f) === n;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
  const panel = $('panel');
  panel.setAttribute('aria-labelledby', `tab-${n}`);
  panel.innerHTML = panelHtml(floors.find((f) => f.floor === n));
  panel.classList.remove('swap');
  if (animate && !reduced.matches) { void panel.offsetWidth; panel.classList.add('swap'); }
  history.replaceState(null, '', `#${floorLabel(n)}`);
}

$('tabs').addEventListener('click', (e) => {
  const t = e.target.closest('.fl-tab');
  if (t) select(Number(t.dataset.f));
});
$('tabs').addEventListener('keydown', (e) => {
  const k = nums.indexOf(sel);
  const next = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: nums.length - 1 }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  select(nums[(next + nums.length) % nums.length], { focus: true });
});
$('tower').addEventListener('click', (e) => {
  const slab = e.target.closest('.slab');
  if (!slab) return;
  if (Number(slab.dataset.f) !== sel) { select(Number(slab.dataset.f)); return; }
  const id = e.target.closest('[data-shop]')?.dataset.shop;
  if (id) location.href = `shop.html?id=${encodeURIComponent(id)}`;
  else if (e.target.closest('.k-vacant')) location.href = 'tenant.html';
});
const idOf = (el) => el?.dataset.shop ?? el?.dataset.unit;
const mark = (id) => document.querySelectorAll('.fl :is([data-shop], [data-unit])').forEach((el) => el.classList.toggle('hot', idOf(el) === id));
const hot = (id) => { mark(id); model?.highlight(id ?? null); };
const scene = document.querySelector('.fl');
const over = (e) => { if (!e.target.closest('#model')) hot(idOf(e.target.closest('[data-shop], [data-unit]'))); };
scene.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') over(e); });
scene.addEventListener('pointerleave', () => hot());
scene.addEventListener('focusin', over);
$('model').addEventListener('pointerenter', () => hot());
mountModel($('model'), scene, {
  floor: sel,
  onReady: (m) => { model = m; m?.setFloor(sel); },
  onLabels: (m) => { scene.dataset.labels = m; },
  onHover: (u) => mark(u?.id),
  onFloor: (f) => select(f),
  onPick: (u) => { location.href = u.shop ? `shop.html?id=${encodeURIComponent(u.id)}` : 'tenant.html'; },
});
addEventListener('hashchange', () => select(fromHash()));

const refresh = () => {
  const now = new Date();
  document.querySelectorAll('#panel [data-st]').forEach((el) => {
    el.innerHTML = statusHtml(shops.find((s) => s.id === el.dataset.st), now);
  });
};

select(sel, { animate: false });
$('ext').innerHTML = facility.wings.map((w) => extHtml(w.id)).join('');
document.querySelectorAll('.ext').forEach((el) => mountExterior(el));
everyMinute(refresh);
onDemoChange(refresh);
