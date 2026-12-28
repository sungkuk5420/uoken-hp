import { facility } from '../../data.js';
import { esc } from '../../shared.js';
import { $, chrome, keepHtml, copyText } from './ui.js';

chrome();

$('#area').textContent = `${facility.area}。${facility.wings.map((w) => w.name).join('と')}の2つの建物があります。`;
$('#addr-name').textContent = facility.name;
$('#addr-note').textContent = `〒${facility.zip} ${facility.address}`;
$('#parking').textContent = facility.parking;
$('#map-link').href = facility.mapUrl;
const map = $('#map');
map.title = `${facility.name}の地図(Googleマップ)`;
map.src = `https://www.google.com/maps?q=${encodeURIComponent(facility.address)}&z=17&hl=ja&output=embed`;

$('#copy').addEventListener('click', async () => {
  const text = `〒${facility.zip} ${facility.address} ${facility.name}`;
  $('#copy-msg').textContent = await copyText(text) ? `コピーしました: ${text}` : 'コピーできませんでした。お手数ですが、文字を長押ししてコピーしてください。';
});

const minOf = (t) => Number(t.match(/約(\d+)分/)?.[1] ?? 0);
$('#by').innerHTML = facility.access.map((a) => { const n = minOf(a.text); return `<div><dt>${esc(a.by)}</dt><dd>${n ? `<p class="by-min" aria-hidden="true">約<b class="num">${n}</b>分</p>` : ''}<b>${keepHtml(a.text)}</b>${a.note ? `<small>${esc(a.note)}</small>` : ''}</dd></div>`; }).join('');
