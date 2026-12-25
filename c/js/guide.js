import { facility, faq, shops } from '../../data.js';
import { esc, hoursText, photo } from '../../shared.js';
import { $, chrome, icon, serviceIcon, byFloor, placeBadge, nameHtml } from './ui.js';

chrome();

$('#about').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
$('#about-photo').innerHTML = `<img src="${esc(photo('port'))}" alt="沼津港の風景(イメージ)" width="800" height="600" loading="lazy" decoding="async">`;

$('#svc').innerHTML = facility.services.map((s) => `<li>${icon(serviceIcon(s.name))}<div><b>${esc(s.name)}</b><p>${esc(s.text)}</p></div></li>`).join('');

$('#hours-note').textContent = facility.hoursNote;
// 정기 휴일은 아직 모두 「店舗にご確認ください」라 열을 두지 않고 표 위의 안내 글로 대신한다
$('#hours').innerHTML = `<caption class="sr">店舗ごとの営業時間</caption>
  <thead><tr><th scope="col">場所</th><th scope="col">店舗</th><th scope="col" class="r">営業時間</th></tr></thead>
  <tbody>${byFloor(shops).map((s) => `<tr${s.paused ? ' class="is-paused"' : ''}><td>${placeBadge(s)}</td><th scope="row" style="color:var(--ink)"><a href="shop.html?id=${encodeURIComponent(s.id)}">${nameHtml(s.name)}</a></th><td class="r num" style="white-space:nowrap">${esc(hoursText(s))}</td></tr>`).join('')}</tbody>`;

$('#faq').innerHTML = faq.map((f) => `<details><summary>${esc(f.q)}</summary><p class="ans">${esc(f.a)}</p></details>`).join('');
