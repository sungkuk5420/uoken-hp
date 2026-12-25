import { shops, plan } from '../data.js';
import { esc, yen, weekdays, closedText, hoursText, placeText, param, findShop, live, wingName } from '../shared.js';
import { weekHours } from '../hours.js';
import { onDemoChange, readDemo } from '../demo-state.js';
import { mountChrome, reveal, img, statusHtml, everyMinute, vtName, floorLabel, jstMinutes, toMin, jstClock, placeShort, planHtml, siteRatio, telHref, urlLabel, PHOTO_NOTE } from './site.js';

mountChrome();
const main = document.getElementById('main');
const shop = findShop(param('id'));

// 하루 띠가 그리는 시간 범위(6時〜24時). 이 범위 밖의 영업시간이 생기면 넓힌다.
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

// 정기 휴일을 모르는 점포(closedNote)에서 7일 표를 그리면 매일 영업하는 것처럼 보이므로 그리지 않는다
const showWeek = shop && !shop.paused && !shop.closedNote;
function weekList(now) {
  // 관리 앱 데모의 임시 휴업은 오늘 하루에만 걸린다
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

// 값이 없는 줄은 그리지 않는다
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

// 이 점포가 있는 층마다 평면도를 한 장씩. 이 점포의 칸만 밝게 칠한다(pages.css 의 .here)
const floors = shop ? [...new Set(plan.units.filter((u) => u.shop === shop.id).map((u) => u.floor))].sort() : [];
const locMaps = () => floors.map((f) => `<figure class="loc">
  <div class="loc-map plan" style="--ratio:${siteRatio}" role="img" aria-label="${floorLabel(f)}の平面図。${esc(shop.name)}は${esc(wingName(shop.wing))}にあります">${planHtml(f)}</div>
  <figcaption><span class="serif">${floorLabel(f)}</span><i></i>${esc(shop.name)}</figcaption></figure>`).join('');

function render() {
  const now = new Date();
  document.title = `${shop.name}｜潮さい市場`;
  // 같은 건물의 점포를 먼저, 휴업 중인 점포는 뒤로
  const others = shops.filter((s) => s.id !== shop.id)
    .sort((a, b) => Boolean(a.paused) - Boolean(b.paused) || (b.wing === shop.wing) - (a.wing === shop.wing)).slice(0, 3);
  main.innerHTML = `
  <section class="shop-hero">
    <div class="ph">${img(shop.photo, shop.name, { lazy: false, vt: vtName('shop', shop.id), w: 1200, h: 900, note: shop.category })}${shop.photo ? `<small class="ph-note">${PHOTO_NOTE}</small>` : ''}</div>
    <div class="wrap shop-hero-in">
      <ol class="crumb" aria-label="現在の位置"><li><a href="index.html">トップ</a></li><li><a href="shops.html">ショップ</a></li><li aria-current="page">${esc(shop.name)}</li></ol>
      <p class="row-meta"><span class="f">${esc(placeShort(shop))}</span><span>${esc(shop.category)}</span></p>
      <h1 class="shop-title">${esc(shop.name)}</h1>
      ${shop.sub ? `<p class="shop-sub">${esc(shop.sub)}</p>` : ''}
      ${shop.paused ? '' : `<p class="shop-lead">${esc(shop.lead)}</p>`}
      ${shop.tags.length ? `<ul class="shop-tags" aria-label="特徴">${shop.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${shop.paused
        ? '<div class="pause-note"><p>ただいま休業中です</p><p>再開の時期は確認中です。</p></div>'
        : `<p class="shop-status" data-st="${esc(shop.id)}">${statusHtml(shop, now)}</p>`}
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
        <p class="sub small" style="margin-top:6px">図はおおよその配置です。</p>
        <p style="margin-top:24px;display:flex;flex-wrap:wrap;gap:8px 28px"><a class="go" href="floor.html#${floorLabel(shop.floor)}">フロアガイド</a><a class="go" href="access.html">アクセス</a></p>
      </div>
      <div class="loc-list rv">${locMaps()}</div>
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
  reveal();
}

// 시각이 바뀌면 띠와 상태만 다시 그린다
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
