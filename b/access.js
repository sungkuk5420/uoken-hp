import { facility } from '../data.js';
import { esc } from '../shared.js';
import { extHtml, mountExterior } from './exterior.js';
import { mountChrome, reveal, img, telHref } from './site.js';

mountChrome();
const $ = (id) => document.getElementById(id);
$('area').textContent = facility.area;
$('addr').innerHTML = `
  <p class="addr-name">${esc(facility.name)}</p>
  <p>〒${esc(facility.zip)}<br>${esc(facility.address)}</p>`;
$('map-link').innerHTML = `<a class="btn" href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Google マップで開く<span class="vh">(新しいタブ)</span></a>`;
$('map-link').insertAdjacentHTML('afterend', `<address class="addr-tel"><p>電話 <a href="${telHref(facility.tel)}">${esc(facility.tel)}</a><br><span class="sub small">受付 ${esc(facility.telHours)}</span></p></address>`);
$('map').innerHTML = `<iframe src="https://www.google.com/maps?q=${encodeURIComponent(facility.address)}&hl=ja&output=embed" title="${esc(facility.name)}の周辺地図" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`;
$('ways').innerHTML = facility.access.map((a) => `
  <div class="way"><p class="by">${esc(a.by)}</p><p class="tx">${esc(a.text).replace(/約\d+分(\(目安\))?/, '<span>$&</span>')}</p>${a.note ? `<p class="nt">${esc(a.note)}</p>` : ''}</div>`).join('');
$('parking').textContent = facility.parking;
$('port-photo').innerHTML = img('port', '沼津港の風景');
$('ext').innerHTML = facility.wings.map((w) => extHtml(w.id)).join('');
document.querySelectorAll('.ext').forEach((el) => mountExterior(el));
reveal();
