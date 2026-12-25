import { facility, shops, tenant } from '../data.js';
import { esc, photo, wingName } from '../shared.js';
import { mountChrome, reveal, floorLabel, placeShort, planHtml, siteRatio, telHref } from './site.js';

mountChrome();
const $ = (id) => document.getElementById(id);
$('t-img').src = photo('sea');
$('t-lead').textContent = tenant.lead;
$('t-pending').textContent = tenant.pending;
$('points').innerHTML = tenant.points.map((p, i) => `
  <li class="rv"><span class="n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('');

// 빈 구획이 있는 층의 평면도. 빈 구획만 밝게 칠한다
const floors = [...new Set(tenant.spaces.map((s) => s.floor))].sort();
$('sp-note').textContent = `${[...new Set(tenant.spaces.map((s) => `${wingName(s.wing)}の${s.floor}階`))].join('、')}に、${tenant.spaces.length}つの空き区画があります。`;
$('sp-map').innerHTML = floors.map((f) => `<figure class="loc loc-vacant">
  <div class="loc-map plan" style="--ratio:${siteRatio}" role="img" aria-label="${floorLabel(f)}の平面図。空き区画は${esc(tenant.spaces.filter((s) => s.floor === f).map((s) => `${wingName(s.wing)} ${s.name}`).join('、'))}">${planHtml(f)}</div>
  <figcaption><span class="serif">${floorLabel(f)}</span>おおよその配置です。</figcaption></figure>`).join('');

// 면적·업종은 아직 정해지지 않아 비어 있다. 값이 하나도 없는 열은 그리지 않는다
const cols = [['area', '面積'], ['use', '業種']].filter(([k]) => tenant.spaces.some((s) => s[k]));
$('spaces').innerHTML = `
  <caption class="vh">空き区画の一覧</caption>
  <thead><tr><th scope="col">階</th><th scope="col">建物・区画</th>${cols.map(([, l]) => `<th scope="col">${l}</th>`).join('')}<th scope="col">状況</th></tr></thead>
  <tbody>${tenant.spaces.map((s) => `
    <tr><td class="f">${floorLabel(s.floor)}</td><th scope="row">${esc(wingName(s.wing))} ${esc(s.name)}</th>
    ${cols.map(([k]) => `<td class="${k}">${esc(s[k] ?? '調整中')}</td>`).join('')}<td class="ok open">${esc(s.status)}</td></tr>`).join('')}</tbody>`;

$('tenants').innerHTML = shops.map((s) => `
  <li><p class="nm"><a href="shop.html?id=${encodeURIComponent(s.id)}">${esc(s.name)}</a><small>${esc(placeShort(s))}${s.paused ? '・休業中' : ''}</small></p><p class="ct">${esc(s.category)}</p></li>`).join('');

// 입점 점포에 제공할 것과 출점 절차. 데이터가 비어 있는 동안은 절(제목 포함)을 만들지 않는다
const more = (kicker, title, list) => `<section class="section"><div class="wrap two">
  <div class="rv"><span class="kicker">${kicker}</span><h2 class="h2">${title}</h2></div>${list}</div></section>`;
$('more').innerHTML = [
  tenant.support.length && more('Support', '出店者へのご案内', `<ul class="support rv">${tenant.support.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ul>`),
  tenant.steps.length && more('Steps', '開店までの流れ', `<ol class="steps rv">${tenant.steps.map((s, i) => `
    <li><span class="n" aria-hidden="true">${i + 1}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>`),
].filter(Boolean).join('');
$('t-tel').innerHTML = `<a href="${telHref(facility.tel)}">${esc(facility.tel)}</a><small>受付 ${esc(facility.telHours)}</small>`;
reveal();
