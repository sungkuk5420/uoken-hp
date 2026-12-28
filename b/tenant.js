import { facility, shops, tenant } from '../data.js';
import { esc, photo, wingName } from '../shared.js';
import { mountChrome, reveal, floorLabel, placeShort, planHtml, siteRatio, telHref } from './site.js';
import { mountModel, canName, ON_BG2 } from './model.js';
import { mountNight } from './night.js';

mountChrome();
const $ = (id) => document.getElementById(id);
$('t-img').src = photo('sea');
mountNight($('t-img').parentElement, 'cape');
$('t-lead').textContent = tenant.lead;
$('t-pending').textContent = tenant.pending;
$('points').innerHTML = tenant.points.map((p, i) => `
  <li class="rv"><span class="n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('');

const floors = [...new Set(tenant.spaces.map((s) => s.floor))].sort();
$('sp-note').textContent = `${[...new Set(tenant.spaces.map((s) => `${wingName(s.wing)}の${s.floor}階`))].join('、')}に、${tenant.spaces.length}つの空き区画があります。`;
$('sp-map').innerHTML = `<div class="model" id="model" aria-hidden="true"></div><p class="model-note">図はおおよその配置です。</p>` + floors.map((f) => `<figure class="loc loc-vacant">
  <div class="loc-map plan" style="--ratio:${siteRatio}" role="img" aria-label="${floorLabel(f)}の平面図。空き区画は${esc(tenant.spaces.filter((s) => s.floor === f).map((s) => `${wingName(s.wing)} ${s.name}`).join('、'))}">${planHtml(f)}</div>
  <figcaption><span class="serif">${floorLabel(f)}</span>おおよその配置です。</figcaption></figure>`).join('');

const cols = [['area', '面積'], ['use', '業種']].filter(([k]) => tenant.spaces.some((s) => s[k]));
$('spaces').innerHTML = `
  <caption class="vh">空き区画の一覧</caption>
  <thead><tr><th scope="col">階</th><th scope="col">建物・区画</th>${cols.map(([, l]) => `<th scope="col">${l}</th>`).join('')}<th scope="col">状況</th></tr></thead>
  <tbody>${tenant.spaces.map((s) => `
    <tr data-unit="${esc(`${s.wing}/${s.name}`)}"><td class="f">${floorLabel(s.floor)}</td><th scope="row"><button type="button" class="sp-pick" aria-pressed="false" disabled>${esc(wingName(s.wing))} ${esc(s.name)}</button></th>
    ${cols.map(([k]) => `<td class="${k}">${esc(s[k] ?? '調整中')}</td>`).join('')}<td class="ok open">${esc(s.status)}</td></tr>`).join('')}</tbody>`;

let model = null, picked = null;
const rows = [...$('spaces').querySelectorAll('[data-unit]')];
const paint = (id) => {
  const on = rows.some((r) => r.dataset.unit === id) ? id : picked;
  rows.forEach((r) => {
    r.classList.toggle('hot', r.dataset.unit === on);
    r.querySelector('button').setAttribute('aria-pressed', r.dataset.unit === picked);
  });
};
const pick = (id) => { picked = picked === id ? null : id; model?.highlight(null); model?.select(picked); paint(); };
const point = (id) => { model?.select(id ? null : picked); model?.highlight(id ?? null); paint(id); };
rows.forEach((r) => {
  const id = r.dataset.unit, btn = r.querySelector('button');
  r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') point(id); });
  r.addEventListener('pointerleave', () => point());
  btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) point(id); });
  btn.addEventListener('blur', () => point());
  btn.addEventListener('click', () => pick(id));
});
const wide = matchMedia('(min-width: 1280px)');
const mount = () => mountModel($('model'), $('sp-map'), {
  vacantOnly: true,
  theme: { ...ON_BG2, quiet: ['#30424e', '#b2c1cb'] },
  labels: () => (wide.matches ? 'name' : 'number'),
  numberOf: () => '',
  onReady: (m) => { model = m; m?.select(picked); rows.forEach((r) => { r.querySelector('button').disabled = !m; }); },
  onHover: (u) => paint(u?.id),
  onPick: (u) => { if (!u.shop) pick(u.id); else if (canName($('model'))) location.href = `shop.html?id=${encodeURIComponent(u.id)}`; },
});
wide.addEventListener('change', () => { if (model) { model.dispose(); model = null; mount(); } });
mount();

$('tenants').innerHTML = shops.map((s) => `
  <li><p class="nm"><a href="shop.html?id=${encodeURIComponent(s.id)}">${esc(s.name)}</a><small>${esc(placeShort(s))}${s.paused ? '・休業中' : ''}</small></p><p class="ct">${esc(s.category)}</p></li>`).join('');

const more = (kicker, title, list) => `<section class="section"><div class="wrap two">
  <div class="rv"><span class="kicker">${kicker}</span><h2 class="h2">${title}</h2></div>${list}</div></section>`;
$('more').innerHTML = [
  tenant.support.length && more('Support', '出店者へのご案内', `<ul class="support rv">${tenant.support.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ul>`),
  tenant.steps.length && more('Steps', '開店までの流れ', `<ol class="steps rv">${tenant.steps.map((s, i) => `
    <li><span class="n" aria-hidden="true">${i + 1}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>`),
].filter(Boolean).join('');
$('t-tel').innerHTML = `<a href="${telHref(facility.tel)}">${esc(facility.tel)}</a><small>受付 ${esc(facility.telHours)}</small>`;
reveal();
