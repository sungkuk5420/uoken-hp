import { facility, tenant } from '../../data.js';
import { esc, wingName } from '../../shared.js';
import { $, chrome, floorBadge, now } from './ui.js';
import { planSvg } from './plan.js';

chrome();

$('#lead').textContent = tenant.lead;
$('#pending').textContent = tenant.pending;
$('#points').innerHTML = tenant.points.map((p) => `<li><b>${esc(p.title)}</b><p>${esc(p.text)}</p></li>`).join('');

// 스마트폰에서는 줄마다 카드로 바뀐다(CSS). 표의 뜻은 role 로 지킨다
// 면적·용도는 아직 값이 없다(null). 값이 하나라도 생기면 그 열을 보인다
const hasArea = tenant.spaces.some((s) => s.area);
const hasUse = tenant.spaces.some((s) => s.use);
$('#spaces').innerHTML = `<caption class="sr">募集区画の一覧</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">場所</th><th scope="col" role="columnheader">区画</th>${hasArea ? '<th scope="col" role="columnheader">面積</th>' : ''}${hasUse ? '<th scope="col" role="columnheader">用途</th>' : ''}<th scope="col" role="columnheader">状況</th></tr></thead>
  <tbody role="rowgroup">${tenant.spaces.map((s) => `<tr role="row">
    <td class="c-fl" role="cell"><span class="pl"><span class="pl-w">${esc(wingName(s.wing))}</span>${floorBadge(s.floor, 's')}</span></td>
    <th class="c-name" scope="row" role="rowheader">${esc(s.name)}</th>
    ${hasArea ? `<td class="c-area num" role="cell" data-label="面積">${esc(s.area ?? '確認中')}</td>` : ''}
    ${hasUse ? `<td class="c-use" role="cell" data-label="用途">${esc(s.use ?? '確認中')}</td>` : ''}
    <td class="c-st" role="cell">${esc(s.status)}</td></tr>`).join('')}</tbody>`;

// 빈 구획이 있는 층을, 그 건물만 그린다
const plans = [...new Set(tenant.spaces.map((s) => s.floor))].map((f) => [f, [...new Set(tenant.spaces.filter((s) => s.floor === f).map((s) => s.wing))]]);
$('#sp-plan').innerHTML = plans.map(() => '<div class="plan is-still"></div>').join('');
const drawPlans = () => [...$('#sp-plan').children].forEach((el, i) => { el.innerHTML = planSvg(plans[i][0], now(), el.clientWidth, { only: plans[i][1], still: true }).svg; });
drawPlans();
addEventListener('resize', drawPlans);

const tel = $('#cta-tel');
tel.href = `tel:${facility.tel.replaceAll('-', '')}`;
tel.textContent = `電話 ${facility.tel}`;
$('#cta-hours').textContent = `電話受付 ${facility.telHours}`;

// 자료에 없는 동안은 비어 있다. 내용이 생기면 그 절이 나타난다
$('#support-sec').hidden = !tenant.support.length;
$('#flow-sec').hidden = !tenant.steps.length;
$('#support').innerHTML = tenant.support.map((s) => `<li><b>${esc(s.title)}</b><p>${esc(s.text)}</p></li>`).join('');
$('#flow').innerHTML = tenant.steps.map((s) => `<li><div><b>${esc(s.title)}</b><p>${esc(s.text)}</p></div></li>`).join('');
