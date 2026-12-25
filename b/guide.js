import { facility, faq, shops } from '../data.js';
import { esc, closedText, hoursText } from '../shared.js';
import { mountChrome, reveal, img, placeShort, telHref } from './site.js';

mountChrome();
const $ = (id) => document.getElementById(id);
$('about-title').textContent = facility.copy;
$('about').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
$('about-photo').innerHTML = img('market', '沼津港の通り');
$('wings').innerHTML = facility.wings.map((w) => `<li><h3>${esc(w.name)}</h3><p>${esc(w.text)}</p></li>`).join('');

$('hours-note').textContent = facility.hoursNote;
// 정기 휴일을 아는 점포가 하나도 없으면 같은 안내문만 반복되므로 그 칸을 뺀다(위의 안내문이 대신한다)
const showClosed = shops.some((s) => !s.paused && !s.closedNote);
$('hours').innerHTML = `<table class="hours-tbl">
  <caption class="vh">店舗ごとの営業時間と電話番号</caption>
  <thead><tr><th scope="col">店舗</th><th scope="col">営業時間</th>${showClosed ? '<th scope="col">定休日</th>' : ''}<th scope="col">電話</th></tr></thead>
  <tbody>${facility.wings.flatMap((w) => shops.filter((s) => s.wing === w.id)).map((s) => `
    <tr><th scope="row"><a href="shop.html?id=${encodeURIComponent(s.id)}">${esc(s.name)}</a><span class="sub small">${esc(placeShort(s))}・${esc(s.category)}</span></th>
    <td class="${s.paused ? 'off' : 't'}">${esc(hoursText(s))}</td>${showClosed ? `<td>${esc(closedText(s))}</td>` : ''}
    <td class="tel">${s.tel ? `<a href="${telHref(s.tel)}">${esc(s.tel)}</a>` : '<span class="sub small">確認中</span>'}</td></tr>`).join('')}
  </tbody></table>`;

$('svc').innerHTML = facility.services.map((s) => `<div><dt>${esc(s.name)}</dt><dd>${esc(s.text)}</dd></div>`).join('');
$('faq').innerHTML = faq.map((f) => `
  <details><summary><span class="q">Q</span><span>${esc(f.q)}</span></summary>
  <div class="a"><span class="serif" aria-hidden="true">A</span><p>${esc(f.a)}</p></div></details>`).join('');
reveal();
