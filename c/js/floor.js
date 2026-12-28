import { facility, shops, tenant } from '../../data.js';
import { esc, live, closedText, hoursText, placeText, param, findShop, wingName } from '../../shared.js';
import { $, chrome, now, floorsUp, floorBadge, statusHtml, shopRow, setupTabs, markTabs, setupSheet, openSheet, shopsOnFloor, floorsOf, byFloor, nameHtml, pic, onLive, keepFocus } from './ui.js';
import { planSvg } from './plan.js';
import { setupModel } from './model.js';
import { VIEWS } from './views.js';

chrome();

const FLOORS = floorsUp();
const sel = findShop(param('shop') ?? '');
const pf = Number(param('f'));
let cur = sel ? floorsOf(sel)[0] : FLOORS.includes(pf) ? pf : FLOORS[0];
let selId = sel?.id ?? '';

const info = (f) => facility.floors.find((x) => x.floor === f);
const vacants = (f) => tenant.spaces.filter((v) => v.floor === f);
const tabSub = (f) => {
  const list = shopsOnFloor(f);
  const n = list.length;
  const off = list.filter((s) => s.paused).length;
  const v = vacants(f).length;
  return [n ? `${n}店舗${off ? `(うち休業中${off})` : ''}` : '', v ? `空き区画${v}` : ''].filter(Boolean).join('・');
};

$('#ftabs').innerHTML = FLOORS.map((f) => `<button type="button" class="ftab" role="tab" id="tab-${f}" aria-controls="fpanel"><b>${f}F</b><span>${esc(tabSub(f))}</span></button>`).join('');
const tabs = setupTabs($('#ftabs'), (i) => {
  cur = FLOORS[i];
  selId = '';
  const p = new URLSearchParams(location.search);
  p.set('f', cur);
  p.delete('shop');
  history.replaceState(null, '', `?${p}`);
  render();
});

const ORDER = byFloor(shops);
const no = (s) => String(ORDER.findIndex((x) => x.id === s.id) + 1);
const numbered = () => shopsOnFloor(cur).length > 2;

let isFlat = false;
let planW = 0;
function drawPlan(d) {
  if (!isFlat) return;
  planW = $('#plan').clientWidth;
  const { svg, keys } = planSvg(cur, d, planW, { selId });
  $('#plan').innerHTML = svg;
  $('#plan-key').hidden = !keys.length;
  $('#plan-key').innerHTML = keys.map((s, i) => `<li><button type="button" data-id="${esc(s.id)}"><span class="k">${i + 1}</span>${esc(s.name)}${s.paused ? '(休業中)' : ''}</button></li>`).join('');
}
function drawLegend() {
  const vac = vacants(cur).length;
  $('#legend').innerHTML = isFlat
    ? `<p class="plan-note"><span><i class="k-dot" aria-hidden="true"></i>いま営業中</span>${vac ? '<span><i class="k-vac" aria-hidden="true"></i>空き区画</span>' : ''}<span><i class="k-staff" aria-hidden="true"></i>関係者のみ・共用部</span></p>
      <p class="note">配置図をもとにした目安です。区画の大きさ・形は実際と異なる場合があります。</p>`
    : `<p class="note">左右にドラッグすると向きが変わります。はじめの向きでは奥が北側です。<br>建物は現地の映像と配置図をもとに描いた目安です。区画の大きさ・形・色は実際と異なる場合があります。</p>`;
}

function render() {
  const d = now();
  markTabs(tabs, FLOORS.indexOf(cur));
  $('#fpanel').setAttribute('aria-labelledby', `tab-${cur}`);
  const fi = info(cur);
  const selShop = shopsOnFloor(cur).find((s) => s.id === selId);
  const wings = facility.wings.map((w) => ({ w, list: shopsOnFloor(cur, w.id), vac: vacants(cur).filter((v) => v.wing === w.id) })).filter((x) => x.list.length || x.vac.length);
  $('#fhd').innerHTML = `<div class="fpanel-hd">${floorBadge(cur, 'l')}<div><h2>${esc(fi?.name ?? `${cur}階`)}</h2>${fi ? `<p>${esc(fi.text)}</p>` : ''}</div></div>
    ${selShop ? `<p class="found"><b>${esc(selShop.name)}</b> の位置を表示しています(${esc(placeText(selShop))})</p>` : ''}`;
  $('#idx').innerHTML = wings.map(({ w, list, vac }) => `<div><p class="idx-w">${esc(w.name)}</p><ul>${
    list.map((s) => `<li><button type="button" class="idx-b" data-id="${esc(s.id)}">${numbered() ? `<span class="k">${no(s)}</span>` : ''}<span class="idx-n">${nameHtml(s.name)}</span>${statusHtml(s, d)}</button></li>`).join('')}${
    vac.map((v) => `<li><button type="button" class="idx-b" data-vac="${esc(v.name)}" data-wing="${esc(v.wing)}"><span class="idx-n">${esc(v.name)}</span><span class="st st-off"><span>${esc(v.status)}</span></span></button></li>`).join('')}</ul></div>`).join('');
  $('#lists').innerHTML = wings.map(({ w, list, vac }) => `<section class="fwing" aria-labelledby="fw-${w.id}">
      <h3 id="fw-${w.id}">${esc(w.name)}<small>${cur}階</small></h3>
      ${list.length ? `<ul class="slist">${list.map((s) => shopRow(s, d, { sel: s.id === selId })).join('')}</ul>` : ''}
      ${vac.length ? `<p class="vac-note"><b>${esc(vac.map((v) => v.name).join('・'))}</b> は空き区画です。出店者を募集しています。<a href="tenant.html">出店のご案内</a></p>` : ''}
    </section>`).join('');
  drawLegend();
  drawPlan(d);
  $('#model').classList.toggle('no-chip', !numbered());
  if (viewsOf !== cur) drawViews();
  model.setFloor(cur);
  model.relight();
  mark(selId);
}

const keyOf = (b) => b.dataset.id ?? `${b.dataset.wing}/${b.dataset.vac}`;
const idxOf = (id) => [...$('#idx').querySelectorAll('.idx-b')].find((b) => keyOf(b) === id);
let shownId = '';
function mark(id) {
  shownId = id;
  model.select(id);
  hover(null);
}
function hover(id) { $('#idx').querySelectorAll('.idx-b').forEach((b) => { const k = keyOf(b); b.classList.toggle('is-on', k === id || k === shownId); }); }

const model = setupModel($('#model'), {
  floor: cur, views: true, onView: (id) => look(id), numberOf: (s) => (numbered() ? no(s) : s.name),
  onPick: (u) => { const b = idxOf(u.id); if (b) openUnit(b); },
  onHover: (u) => hover(u?.id),
  onLabels: (m) => $('#idx').classList.toggle('by-no', m === 'number'),
}, (flat) => {
  isFlat = flat;
  $('.stage').classList.toggle('is-flat', flat);
  $('#model').hidden = flat;
  $('#plan').hidden = !flat;
  $('#plan-key').hidden = !flat;
  $('#views-t').textContent = flat ? '押すと、その場所から見える様子の図が開きます。' : '記号は図の中の場所です。押すと、その場所に立った目線に変わります。';
  viewId = null;
  paintView();
  drawLegend();
  drawPlan(now());
});

let viewId = null, viewsOf = 0;
const art = (v) => `img/view-${v.id.toLowerCase()}.webp`;
function drawViews() {
  viewsOf = cur;
  viewId = null;
  $('#views-list').innerHTML = VIEWS.filter((v) => v.floor === cur).map((v) => `<li><button type="button" class="view-b" data-view="${v.id}" aria-pressed="false"><span class="view-p"><img src="${art(v)}" alt="" width="720" height="450" loading="lazy" decoding="async"><b>${v.id}</b></span><span class="view-n">${esc(v.name)}</span><span class="view-t">${esc(v.text)}</span></button></li>`).join('');
  paintView();
}
function paintView() {
  const v = VIEWS.find((x) => x.id === viewId);
  $('#here').hidden = !v;
  $('#here-t').innerHTML = v ? `<b>${v.id}</b><span>${esc(v.name)}</span>` : '';
  for (const b of $('#views-list').querySelectorAll('.view-b')) b.setAttribute('aria-pressed', String(b.dataset.view === viewId));
}
function look(id, from) {
  const next = id === viewId ? null : id;
  if (isFlat || !model.look(next)) { if (id) openView(id, from); return; }
  viewId = next;
  paintView();
  if (next) $('#model').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
$('#views-list').addEventListener('click', (e) => { const b = e.target.closest('.view-b'); if (b) look(b.dataset.view, b); });
const goUp = () => { const b = $('#views-list').querySelector('[aria-pressed="true"]'), back = $('#here').contains(document.activeElement); look(null); if (back) b?.focus({ preventScroll: true }); };
$('#here-x').addEventListener('click', goUp);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && viewId && !dlg.open) goUp(); });
function openView(id, from) {
  const v = VIEWS.find((x) => x.id === id);
  $('#unit-title').textContent = `${v.id} ${v.name}`;
  $('#unit-body').innerHTML = `<img class="view-big" src="${art(v)}" alt="${esc(v.name)}の図" width="720" height="450"><p class="sheet-lead">${esc(v.text)}</p><p class="note">現地の映像と配置図をもとに描いた図です。寸法・色は目安です。</p>`;
  openSheet(dlg, from ?? $('#fpanel'));
}

const pointed = (e) => { const b = e.target.closest?.('.idx-b'); if (b) return keyOf(b); const a = e.target.closest?.('.srow'); return a ? new URL(a.href).searchParams.get('id') : null; };
$('#fpanel').addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && !e.target.closest('#model')) model.highlight(pointed(e)); });
$('#fpanel').addEventListener('pointerleave', () => model.highlight(null));
$('#fpanel').addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) model.highlight(pointed(e)); });
$('#fpanel').addEventListener('focusout', () => model.highlight(null));

const dlg = $('#unit-sheet');
setupSheet(dlg);
dlg.addEventListener('close', () => mark(selId));
function openUnit(g) {
  const d = now();
  const s = shops.find((x) => x.id === g.dataset.id);
  const v = tenant.spaces.find((x) => x.name === g.dataset.vac && x.wing === g.dataset.wing && x.floor === cur);
  if (s) {
    $('#unit-title').textContent = s.name;
    const rows = [
      ['場所', esc(placeText(s))],
      ['営業時間', `<span class="num">${esc(hoursText(s))}</span>`],
      s.paused ? null : ['定休日', esc(closedText(s))],
      s.tel ? ['電話', `<a href="tel:${esc(s.tel.replaceAll('-', ''))}">${esc(s.tel)}</a>`] : null,
    ].filter(Boolean);
    $('#unit-body').innerHTML = `<div class="sheet-shop">${pic(s, 'sheet-ph', { w: 192, h: 144, lazy: false })}
      <div><p class="shop-meta"><span>${esc(s.category)}</span></p><p style="margin-top:6px">${statusHtml(s, d)}</p></div></div>
      <p class="sheet-lead">${esc(s.lead)}</p>
      <dl class="dl-rows">${rows.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
      <a class="btn btn-p btn-wide" href="shop.html?id=${encodeURIComponent(s.id)}">店舗の詳細を見る</a>`;
  } else if (v) {
    $('#unit-title').textContent = `${wingName(v.wing)} ${v.name}(${v.status})`;
    $('#unit-body').innerHTML = `<p class="sheet-lead" style="margin-top:0">この区画は出店者を募集しています。</p>
      <dl class="dl-rows"><div><dt>場所</dt><dd>${esc(wingName(v.wing))} ${esc(v.floor)}階 ${esc(v.name)}</dd></div></dl>
      <p class="note">${esc(tenant.pending)}</p>
      <a class="btn btn-p btn-wide" href="tenant.html">出店のご案内を見る</a>`;
  } else return;
  mark(keyOf(g));
  openSheet(dlg, { focus() { g.focus({ preventScroll: true }); if (document.activeElement !== g) $('#fpanel').focus({ preventScroll: true }); } });
}
$('#fpanel').addEventListener('click', (e) => { const g = e.target.closest('.unit, .plan-key button, .idx-b'); if (g) openUnit(g); });
$('#fpanel').addEventListener('keydown', (e) => {
  const g = e.target.closest('.unit');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openUnit(g); }
});

render();
addEventListener('resize', () => { if (isFlat && !dlg.open && $('#plan').clientWidth !== planW) drawPlan(now()); });
let late = false;
onLive(() => { if (dlg.open) late = true; else render(); });
dlg.addEventListener('close', () => { if (late) { late = false; setTimeout(() => keepFocus(render)); } });
