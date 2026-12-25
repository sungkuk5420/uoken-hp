import { facility, shops, tenant } from '../../data.js';
import { esc, live, closedText, hoursText, placeText, param, findShop, wingName } from '../../shared.js';
import { onDemoChange } from '../../demo-state.js';
import { $, chrome, now, floorsUp, floorBadge, statusHtml, shopRow, setupTabs, markTabs, setupSheet, openSheet, shopsOnFloor, floorsOf, pic } from './ui.js';
import { planSvg } from './plan.js';

chrome();

const FLOORS = floorsUp();
const sel = findShop(param('shop') ?? '');
const pf = Number(param('f'));
// 점포가 지정되면 그 점포의 층을 연다(주소의 층과 어긋나도 점포가 우선)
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

// 평면도만 그린다(화면 폭이 바뀌면 다시 부른다)
let planW = 0;
function drawPlan(d) {
  planW = $('#plan').clientWidth;
  const { svg, keys } = planSvg(cur, d, planW, { selId });
  $('#plan').innerHTML = svg;
  $('#plan-key').hidden = !keys.length;
  $('#plan-key').innerHTML = keys.map((s, i) => `<li><button type="button" data-id="${esc(s.id)}"><span class="k">${i + 1}</span>${esc(s.name)}${s.paused ? '(休業中)' : ''}</button></li>`).join('');
}

function render() {
  const d = now();
  markTabs(tabs, FLOORS.indexOf(cur));
  $('#fpanel').setAttribute('aria-labelledby', `tab-${cur}`);
  const fi = info(cur);
  const selShop = shopsOnFloor(cur).find((s) => s.id === selId);
  const vac = vacants(cur);
  const lists = facility.wings.map((w) => {
    const list = shopsOnFloor(cur, w.id);
    const wv = vac.filter((v) => v.wing === w.id);
    if (!list.length && !wv.length) return '';
    return `<section class="fwing" aria-labelledby="fw-${w.id}">
      <h3 id="fw-${w.id}">${esc(w.name)}<small>${cur}階</small></h3>
      ${list.length ? `<ul class="slist">${list.map((s) => shopRow(s, d, { sel: s.id === selId })).join('')}</ul>` : ''}
      ${wv.length ? `<p class="vac-note"><b>${esc(wv.map((v) => v.name).join('・'))}</b> は空き区画です。出店者を募集しています。<a href="tenant.html">出店のご案内</a></p>` : ''}
    </section>`;
  }).join('');
  $('#fpanel').innerHTML = `<div class="floor-layout">
    <div class="fpanel-hd" style="grid-area:intro">${floorBadge(cur, 'l')}<div><h2>${esc(fi?.name ?? `${cur}階`)}</h2>${fi ? `<p>${esc(fi.text)}</p>` : ''}</div></div>
    <div class="plan-col">
      ${selShop ? `<p class="found"><b>${esc(selShop.name)}</b> の位置を表示しています(${esc(placeText(selShop))})</p>` : ''}
      <div class="plan" id="plan"></div>
      <ol class="plan-key" id="plan-key"></ol>
      <p class="plan-note"><span><i class="k-dot" aria-hidden="true"></i>いま営業中</span>${vac.length ? '<span><i class="k-vac" aria-hidden="true"></i>空き区画</span>' : ''}<span><i class="k-staff" aria-hidden="true"></i>関係者のみ・共用部</span></p>
      <p class="note">配置図をもとにした目安です。区画の大きさ・形は実際と異なる場合があります。</p>
    </div>
    <div style="grid-area:list">${lists}</div>
  </div>`;
  drawPlan(d);
}

const dlg = $('#unit-sheet');
setupSheet(dlg);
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
  openSheet(dlg, g);
}
$('#fpanel').addEventListener('click', (e) => { const g = e.target.closest('.unit, .plan-key button'); if (g) openUnit(g); });
$('#fpanel').addEventListener('keydown', (e) => {
  const g = e.target.closest('.unit');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openUnit(g); }
});

render();
addEventListener('resize', () => { if (!dlg.open && $('#plan').clientWidth !== planW) drawPlan(now()); });
// 다시 그리면 포커스가 사라지므로, 창이 열려 있지 않을 때만 다시 그린다
onDemoChange(() => { if (!dlg.open) render(); });
