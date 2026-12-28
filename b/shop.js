import { shops, plan } from '../data.js';
import { esc, yen, weekdays, closedText, hoursText, placeText, param, findShop, live, wingName } from '../shared.js';
import { weekHours } from '../hours.js';
import { onDemoChange, readDemo } from '../demo-state.js';
import { mountChrome, reveal, img, statusHtml, everyMinute, vtName, floorLabel, jstMinutes, toMin, jstClock, placeShort, planHtml, siteRatio, telHref, urlLabel, PHOTO_NOTE } from './site.js';
import { rise } from './tide.js';
import { mountModel, canName, ON_BG2 } from './model.js';
import { extHtml, mountExterior } from './exterior.js';

mountChrome();
const main = document.getElementById('main');
const shop = findShop(param('id'));

const DAY_START = 6 * 60;
const DAY_END = 24 * 60;
const pos = (min) => ((min - DAY_START) / (DAY_END - DAY_START)).toFixed(4);

function notFound() {
  document.title = '店舗が見つかりません｜潮さい市場';
  main.innerHTML = `<div class="wrap notfound">
    <span class="kicker">Not found</span>
    <h1 class="h2">お探しの店舗が見つかりません</h1>
    <p class="sub">掲載が終了したか、アドレスが変わった可能性があります。</p>
    <a class="go" href="shops.html">ショップ一覧へ</a>
  </div>`;
}

function dayBand(now) {
  const st = live(shop, now);
  const closed = st.status === 'closed';
  const n = jstMinutes(now);
  const showNow = n >= DAY_START && n <= DAY_END;
  const lo = shop.lastOrder ? `<span class="band-lo" style="--lo:${pos(toMin(shop.lastOrder))}"></span>` : '';
  const hours = [6, 9, 12, 15, 18, 21, 24];
  return `
    <div class="day-head">
      <h3 class="h3">今日の営業</h3>
      <p class="day-now">${jstClock(now).slice(0, 5)}<small>いまの日本時間</small></p>
    </div>
    <div class="band${closed ? ' closed' : ''}" style="--s:${pos(toMin(shop.open))};--e:${pos(toMin(shop.close))}${showNow ? `;--n:${pos(n)}` : ''}"
      role="img" aria-label="${esc(closed ? `今日は休業です(${st.label})` : `今日の営業時間 ${shop.open}から${shop.close}まで${shop.lastOrder ? `、ラストオーダー ${shop.lastOrder}` : ''}`)}">
      <span class="band-open"></span>${closed ? '' : lo}
      ${showNow ? '<span class="band-now"></span>' : ''}
    </div>
    <div class="band-scale" aria-hidden="true">${hours.map((h) => `<span style="left:${pos(h * 60) * 100}%">${h}</span>`).join('')}</div>
    <p class="band-legend" aria-hidden="true">
      <span><i></i>${closed ? '休業' : `営業 ${hoursText(shop)}`}</span>
      ${shop.lastOrder && !closed ? `<span><i class="lo"></i>ラストオーダー後 ${shop.lastOrder}〜</span>` : ''}
      ${showNow ? '<span><i class="now"></i>いま</span>' : ''}
    </p>`;
}

const showWeek = shop && !shop.paused && !shop.closedNote;
function weekList(now) {
  const demoClosed = Boolean(readDemo().closed?.[shop.id]);
  return weekHours(shop, now).map((d, i) => {
    const [, m, day] = d.ymd.split('-');
    const off = d.closed ? (shop.closedDates.includes(d.ymd) ? '臨時休業' : '定休日') : (i === 0 && demoClosed ? '臨時休業' : '');
    return `<li class="${i ? '' : 'today'}">
      <span class="d">${Number(m)}.${Number(day)}</span><span class="w">${weekdays[d.weekday]}</span>
      <span class="h${off ? ' off' : ''}">${off || `${esc(shop.open)} – ${esc(shop.close)}`}</span>
    </li>`;
  }).join('');
}

const telLink = (s) => `<a href="${telHref(s.tel)}">${esc(s.tel)}</a>`;
const siteLink = (s, cls = '') => `<a${cls} href="${esc(s.url)}" target="_blank" rel="noopener">${urlLabel(s.url)}<span class="vh">(新しいタブ)</span></a>`;

const facts = () => [
  ['場所', esc(placeText(shop))],
  ['営業時間', esc(hoursText(shop))],
  ['ラストオーダー', shop.lastOrder && esc(shop.lastOrder)],
  ['定休日', !shop.paused && esc(closedText(shop).replace(/^定休日は/, ''))],
  ['席数', shop.seats && `${shop.seats}席`],
  ['お支払い', shop.pay.map(esc).join('・')],
  ['電話', shop.tel && telLink(shop)],
  [shop.url && urlLabel(shop.url), shop.url && `<a class="url" href="${esc(shop.url)}" target="_blank" rel="noopener">${esc(shop.url.replace(/^https?:\/\/(www\.)?|\/$/g, ''))}<span class="vh">(新しいタブ)</span></a>`],
].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

const floors = shop ? [...new Set(plan.units.filter((u) => u.shop === shop.id).map((u) => u.floor))].sort() : [];
const locMaps = () => floors.map((f) => `<figure class="loc">
  <div class="loc-map plan" style="--ratio:${siteRatio}" role="img" aria-label="${floorLabel(f)}の平面図。${esc(shop.name)}は${esc(wingName(shop.wing))}にあります">${planHtml(f, { seen: true })}</div>
  <figcaption><span class="serif">${floorLabel(f)}</span><i></i>${esc(shop.name)}</figcaption></figure>`).join('');

function render() {
  const now = new Date();
  document.title = `${shop.name}｜潮さい市場`;
  const others = shops.filter((s) => s.id !== shop.id)
    .sort((a, b) => Boolean(a.paused) - Boolean(b.paused) || (b.wing === shop.wing) - (a.wing === shop.wing)).slice(0, 3);
  main.innerHTML = `
  <section class="shop-hero">
    ${shop.photo
      ? `<div class="ph">${img(shop.photo, shop.name, { lazy: false, vt: vtName('shop', shop.id), w: 1200, h: 900, note: shop.category })}<small class="ph-note">${PHOTO_NOTE}</small></div>`
      : `<div class="ph hero-loc" aria-hidden="true" style="view-transition-name:${vtName('shop', shop.id)}"><div class="model" id="model"></div><div class="loc"><div class="loc-map plan" style="--ratio:${siteRatio}">${planHtml(floors[0])}</div><p class="hero-loc-f serif">${floorLabel(floors[0])}</p></div></div>`}
    <div class="wrap shop-hero-in">
      <ol class="crumb" aria-label="現在の位置"><li><a href="index.html">トップ</a></li><li><a href="shops.html">ショップ</a></li><li aria-current="page">${esc(shop.name)}</li></ol>
      <p class="row-meta"><span class="f">${esc(placeShort(shop))}</span><span>${esc(shop.category)}</span></p>
      <h1 class="shop-title">${esc(shop.name)}</h1>
      ${shop.sub ? `<p class="shop-sub">${esc(shop.sub)}</p>` : ''}
      ${shop.paused ? '' : `<p class="shop-lead">${esc(shop.lead)}</p>`}
      ${shop.tags.length ? `<ul class="shop-tags" aria-label="特徴">${shop.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${shop.paused
        ? '<div class="pause-note"><p>ただいま休業中です</p><p>再開の時期は確認中です。</p></div>'
        : `<p class="shop-status"><span data-st="${esc(shop.id)}">${statusHtml(shop, now)}</span><span class="serif">${esc(hoursText(shop))}</span></p>`}
      ${shop.tel || shop.url ? `<p class="shop-act">${shop.tel ? `<a class="btn" href="${telHref(shop.tel)}">電話 ${esc(shop.tel)}</a>` : ''}${shop.url ? siteLink(shop, ' class="btn ghost"') : ''}</p>` : ''}
    </div>
  </section>

  ${shop.paused ? '' : `<section class="section" aria-labelledby="hours-title">
    <div class="wrap shop-body">
      <div class="rv">
        <span class="kicker">Hours</span>
        <h2 class="vh" id="hours-title">営業時間</h2>
        <p class="hours-big">${esc(shop.open)}<span>–</span>${esc(shop.close)}</p>
        <p class="sub">${shop.closedNote ? esc(shop.closedNote) : `定休日 ${esc(closedText(shop))}`}</p>
      </div>
      <div class="rv">
        <div class="day" id="day">${dayBand(now)}</div>
        ${showWeek ? `<h3 class="h3" style="margin-top:56px">これから7日間</h3><ul class="week" id="week" style="margin-top:20px">${weekList(now)}</ul>` : ''}
      </div>
    </div>
  </section>`}

  <section class="section inv" aria-labelledby="about-title">
    <div class="wrap shop-body">
      <div class="rv">
        <span class="kicker">About</span>
        <h2 class="h2" id="about-title" style="margin-top:14px">店舗情報</h2>
        <p class="shop-text" style="margin-top:20px">${esc(shop.text)}</p>
      </div>
      <dl class="facts rv">${facts()}</dl>
    </div>
  </section>

  <section class="section" aria-labelledby="loc-title">
    <div class="wrap shop-body">
      <div class="rv">
        <span class="kicker">Location</span>
        <h2 class="h2" id="loc-title" style="margin-top:14px">館内の場所</h2>
        <p style="margin-top:20px;font-weight:700">${esc(placeText(shop))}</p>
        <p class="sub small" style="margin-top:6px">図はおおよその配置です。三角は入口の目安です。</p>
        <p style="margin-top:24px;display:flex;flex-wrap:wrap;gap:8px 28px"><a class="go" href="floor.html#${floorLabel(shop.floor)}">フロアガイド</a><a class="go" href="access.html">アクセス</a></p>
      </div>
      <div class="loc-list rv">${extHtml(shop.wing)}${locMaps()}</div>
    </div>
  </section>

  ${shop.menu.length ? `<section class="section" aria-labelledby="menu-title" style="padding-top:0">
    <div class="wrap shop-body">
      <div class="rv">
        <span class="kicker">Menu</span>
        <h2 class="h2" id="menu-title">メニュー</h2>
        <p class="sub small" style="margin-top:10px">価格は税込です。内容は変わることがあります。</p>
      </div>
      <table class="menu-tbl rv"><tbody>${shop.menu.map((m) => `<tr><th scope="row">${esc(m.name)}</th><td>${esc(yen(m.price))}</td></tr>`).join('')}</tbody></table>
    </div>
  </section>` : ''}

  <section class="section rail-sec" aria-labelledby="others-title">
    <div class="wrap">
      <div class="sec-head split rv">
        <div><span class="kicker">Other shops</span><h2 class="h2" id="others-title" style="margin-top:14px">ほかのお店</h2></div>
        <a class="go" href="shops.html">ショップ一覧へ</a>
      </div>
      <ul class="grid-cards">${others.map((s) => `<li class="rv"><a class="card" href="shop.html?id=${encodeURIComponent(s.id)}">
        <div class="ph">${img(s.photo, s.name, { vt: vtName('shop', s.id), w: 800, h: 600, note: s.category })}</div>
        <div class="card-meta"><span class="f">${esc(placeShort(s))}</span><span>${esc(s.category)}</span></div>
        <p class="card-name">${esc(s.name)}</p>
        <p class="card-lead">${esc(s.lead)}</p>
        <span data-st="${esc(s.id)}">${statusHtml(s, now)}</span>
      </a></li>`).join('')}</ul>
      <p class="cap">${PHOTO_NOTE}</p>
    </div>
  </section>`;
  main.querySelectorAll(`.loc [data-shop="${CSS.escape(shop.id)}"]`).forEach((el) => el.classList.add('here'));
  if (!shop.photo) mountModel(document.getElementById('model'), main.querySelector('.hero-loc'), {
    theme: { ...ON_BG2, floors: { default: ['#364854', '#c9d3d9'] }, paused: ['#2f404c', '#b2c1cb'], vacant: ['#263946', '#b2c1cb'], hot: ['#f1eee6', '#0b1620'], rim: '#ffffff', mute: 0.3 },
    numberOf: (s) => (s.id === shop.id ? s.name : ''),
    onReady: (m) => m?.select(shop.id),
    onPick: (u) => { if (u.id !== shop.id && (!u.shop || canName(document.getElementById('model')))) location.href = u.shop ? `shop.html?id=${encodeURIComponent(u.id)}` : 'tenant.html'; },
  });
  mountExterior(main.querySelector('.ext'), { shop: shop.id });
  reveal();
  if (shop.photo) requestAnimationFrame(() => rise(main.querySelector('.shop-hero .ph'), { time: 1.5 }));
}

function refresh() {
  const now = new Date();
  if (!shop.paused) document.getElementById('day').innerHTML = dayBand(now);
  if (showWeek) document.getElementById('week').innerHTML = weekList(now);
  document.querySelectorAll('[data-st]').forEach((el) => { el.innerHTML = statusHtml(findShop(el.dataset.st), now); });
}

if (shop) {
  render();
  everyMinute(refresh);
  onDemoChange(refresh);
} else {
  notFound();
}
