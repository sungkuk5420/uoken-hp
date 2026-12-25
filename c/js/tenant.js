import { facility, tenant } from '../../data.js';
import { esc, wingName } from '../../shared.js';
import { $, chrome, floorBadge, now } from './ui.js';
import { planSvg } from './plan.js';
import { setupModel } from './model.js';

chrome();

$('#lead').textContent = tenant.lead;
$('#pending').textContent = tenant.pending;
$('#points').innerHTML = tenant.points.map((p) => `<li><b>${esc(p.title)}</b><p>${esc(p.text)}</p></li>`).join('');

const hasArea = tenant.spaces.some((s) => s.area);
const hasUse = tenant.spaces.some((s) => s.use);
$('#spaces').innerHTML = `<caption class="sr">募集区画の一覧</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">場所</th><th scope="col" role="columnheader">区画</th>${hasArea ? '<th scope="col" role="columnheader">面積</th>' : ''}${hasUse ? '<th scope="col" role="columnheader">用途</th>' : ''}<th scope="col" role="columnheader">状況</th></tr></thead>
  <tbody role="rowgroup">${tenant.spaces.map((s) => `<tr role="row" data-key="${esc(`${s.wing}/${s.name}`)}">
    <td class="c-fl" role="cell"><span class="pl"><span class="pl-w">${esc(wingName(s.wing))}</span>${floorBadge(s.floor, 's')}</span></td>
    <th class="c-name" scope="row" role="rowheader">${esc(s.name)}</th>
    ${hasArea ? `<td class="c-area num" role="cell" data-label="面積">${esc(s.area ?? '確認中')}</td>` : ''}
    ${hasUse ? `<td class="c-use" role="cell" data-label="用途">${esc(s.use ?? '確認中')}</td>` : ''}
    <td class="c-st" role="cell">${esc(s.status)}</td></tr>`).join('')}</tbody>`;

const plans = [...new Set(tenant.spaces.map((s) => s.floor))].map((f) => [f, [...new Set(tenant.spaces.filter((s) => s.floor === f).map((s) => s.wing))]]);
$('#sp-plan').innerHTML = plans.map(() => '<div class="plan is-still"></div>').join('');
const drawPlans = () => [...$('#sp-plan').children].forEach((el, i) => { el.innerHTML = planSvg(plans[i][0], now(), el.clientWidth, { only: plans[i][1], still: true }).svg; });
addEventListener('resize', () => { if (!$('#sp-plan').hidden) drawPlans(); });

const rows = [...$('#spaces').querySelectorAll('tr[data-key]')];
let picked = null; // 누른 구획. 다시 누르면 풀린다
const mark = (id) => rows.forEach((r) => r.classList.toggle('is-on', r.dataset.key === (id ?? picked)));
if (plans.length) {
  const model = setupModel($('#model'), { floor: plans[0][0], vacantOnly: true, numberOf: (s) => s.name, onHover: (u) => mark(u?.id), onPick: (u) => { if (u.kind === 'vacant') pick(u.id); } }, (flat) => {
    $('#model').hidden = flat;
    $('#sp-plan').hidden = !flat;
    $('#sp-mark').textContent = flat ? '点線の区画が空き区画です。' : '色のついた区画が空き区画です。';
    if (flat) drawPlans();
  });
  const pick = (id) => { picked = picked === id ? null : id; model.select(picked); mark(); };
  rows.forEach((r) => {
    r.addEventListener('click', () => pick(r.dataset.key));
    r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') model.highlight(r.dataset.key); });
    r.addEventListener('pointerleave', () => model.highlight(null));
  });
}

const tel = $('#cta-tel');
tel.href = `tel:${facility.tel.replaceAll('-', '')}`;
tel.textContent = `電話 ${facility.tel}`;
$('#cta-hours').textContent = `電話受付 ${facility.telHours}`;

$('#support-sec').hidden = !tenant.support.length;
$('#flow-sec').hidden = !tenant.steps.length;
$('#support').innerHTML = tenant.support.map((s) => `<li><b>${esc(s.title)}</b><p>${esc(s.text)}</p></li>`).join('');
$('#flow').innerHTML = tenant.steps.map((s) => `<li><div><b>${esc(s.title)}</b><p>${esc(s.text)}</p></div></li>`).join('');
