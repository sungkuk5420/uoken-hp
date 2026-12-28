import { facility, faq, shops } from '../data.js';
import { esc, closedText, hoursText } from '../shared.js';
import { extHtml, mountExterior } from './exterior.js';
import { mountNight } from './night.js';
import { mountChrome, reveal, placeShort, telHref } from './site.js';

mountChrome();
const $ = (id) => document.getElementById(id);
$('about-title').textContent = facility.copy;
$('about').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
$('about-photo').innerHTML = '<img src="real/arch.webp" alt="本館の入口。丸い看板に潮さい市場とある" width="1100" height="650" decoding="async">';
mountNight($('about-photo'), 'arch');
$('wings').innerHTML = facility.wings.map((w) => `<li><h3>${esc(w.name)}</h3><p>${esc(w.text)}</p>${extHtml(w.id)}</li>`).join('');
$('wings').querySelectorAll('.ext').forEach((el) => mountExterior(el));

$('hours-note').textContent = facility.hoursNote;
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
