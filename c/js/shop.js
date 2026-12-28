import { facility, shops } from '../../data.js';
import { esc, live, yen, closedText, hoursText, placeText, wingName, param, findShop } from '../../shared.js';
import { $, chrome, dayBar, DAY, hm, now, statusHtml, tone, shopRow, favs, toggleFav, copyText, placeBadge, floorsOf, pic, byFloor, nameHtml, icon, onLive } from './ui.js';

chrome();

const s = findShop(param('id') ?? '');
const root = $('#shop');
const site = facility.name;
const urlLabel = (u) => (/instagram\.com/i.test(u) ? 'Instagram' : '公式サイト');

if (!s) {
  document.title = `店舗が見つかりません｜${site}`;
  root.innerHTML = `<div class="ph"><h1>お探しの店舗が見つかりません</h1>
    <p class="ph-lead">店舗が移転・閉店したか、アドレスが変わった可能性があります。</p></div>
    <p><a class="btn btn-p" href="shops.html">ショップ一覧へ</a></p>`;
} else {
  document.title = `${s.name}｜${site}`;
  const info = [
    ['場所', esc(placeText(s))],
    ['営業時間', `<span class="num">${esc(hoursText(s))}</span>${s.lastOrder ? `<small>ラストオーダー ${esc(s.lastOrder)}</small>` : ''}`],
    s.paused ? null : ['定休日', esc(closedText(s))],
    s.tel ? ['電話', `<a href="tel:${esc(s.tel.replaceAll('-', ''))}" class="num">${esc(s.tel)}</a>`] : null,
    s.url ? [urlLabel(s.url), `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(urlLabel(s.url))}を見る<span class="sr">(新しいタブで開きます)</span></a>`] : null,
  ].filter(Boolean);
  const more = [
    s.pay.length ? `<section class="sec" aria-labelledby="p-h"><div class="sec-hd"><h2 id="p-h">お支払い方法</h2></div><ul class="pay" style="margin-top:12px">${s.pay.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>` : '',
    s.seats ? `<section class="sec" aria-labelledby="s-h"><div class="sec-hd"><h2 id="s-h">席数</h2></div><p class="num" style="margin-top:12px">${esc(s.seats)}席</p></section>` : '',
    s.tags.length ? `<section class="sec" aria-labelledby="t-h"><div class="sec-hd"><h2 id="t-h">こだわり</h2></div><p class="tags" style="margin-top:12px">${s.tags.map((t) => `<a class="tag" href="shops.html?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</p></section>` : '',
  ].join('');

  root.innerHTML = `<article class="shop">
    <div class="shop-top">
    <figure class="shop-photo">${pic(s, 'shop-pic', { w: 1200, h: 750, lazy: false, alt: `${s.name}の写真(イメージ)` })}<figcaption>写真はイメージです(実際の店舗・商品の写真ではありません)</figcaption></figure>
    ${s.tel ? `<a class="shop-tel" href="tel:${esc(s.tel.replaceAll('-', ''))}">電話<b class="num">${esc(s.tel)}</b></a>` : ''}
    <div class="shop-head">
      <a class="back" href="shops.html">ショップ一覧</a>
      <h1>${nameHtml(s.name)}</h1>
      ${s.sub ? `<p class="shop-sub">${esc(s.sub)}</p>` : ''}
      <p class="shop-meta">${placeBadge(s)}<span>${esc(s.category)}</span></p>
      <div class="shop-status" id="status"></div>
      <div class="shop-actions">
        <a class="btn btn-p" href="floor.html?f=${encodeURIComponent(floorsOf(s)[0])}&amp;shop=${encodeURIComponent(s.id)}">${icon('floor')}フロア図で見る</a>
        <button type="button" class="btn" id="fav"></button>
        <button type="button" class="btn" id="share">${icon('share')}共有</button>
      </div>
      <p class="msg" id="msg" role="status"></p>
    </div>
    </div>
    <div class="shop-body">
    <div class="shop-hours">
      <section class="sec" aria-labelledby="h-h">
        <div class="sec-hd"><h2 id="h-h">店舗情報</h2></div>
        <dl class="dl-rows">${info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>
      </section>
    </div>
    <section class="shop-intro sec" aria-labelledby="intro-h">
      <h2 class="sr" id="intro-h">お店の紹介</h2>
      <p class="lead">${esc(s.lead)}</p>
      <div class="prose"><p>${esc(s.text)}</p></div>
    </section>
    ${s.menu.length ? `<section class="shop-menu sec" aria-labelledby="m-h">
      <div class="sec-hd"><h2 id="m-h">メニュー</h2><p>価格は税込</p></div>
      <table class="tbl menu-tbl"><caption class="sr">メニューと価格</caption><tbody>
        ${s.menu.map((m) => `<tr><td>${esc(m.name)}</td><td class="r">${esc(yen(m.price))}</td></tr>`).join('')}
      </tbody></table>
    </section>` : ''}
    ${more ? `<div class="shop-more">${more}</div>` : ''}
    </div>
  </article>
  <section class="sec slist-box" aria-labelledby="same-h" id="same-sec">
    <div class="sec-hd"><h2 id="same-h">${esc(wingName(s.wing))}のほかの店舗</h2><a class="more" href="floor.html?f=${encodeURIComponent(floorsOf(s)[0])}">フロアガイド</a></div>
    <ul class="slist slist-wide" id="same"></ul>
  </section>`;

  const renderLive = () => {
    const d = now();
    const t = tone(s, d);
    const box = $('#status');
    box.className = `shop-status${t === 'open' ? ' is-open' : t === 'warn' ? ' is-warn' : ''}`;
    const { status, label } = live(s, d);
    const sub = s.paused ? 'ただいま休業しています。'
      : label === '本日臨時休業' ? `通常の営業時間 ${esc(hoursText(s))}`
        : status === 'closed' ? `定休日 ${esc(closedText(s))}`
          : `営業時間 ${esc(hoursText(s))}${s.lastOrder ? `(L.O. ${esc(s.lastOrder)})` : ''}`;
    box.innerHTML = `${statusHtml(s, d)}${s.paused ? '' : `${dayBar(s, d)}<div class="day-ends" aria-hidden="true"><span>${hm(DAY[0])}</span><span>${hm(DAY[1])}</span></div>`}<div class="shop-line"><small>${sub}</small>${s.tel ? `<a href="tel:${esc(s.tel.replaceAll('-', ''))}">電話 <span class="num">${esc(s.tel)}</span></a>` : ''}</div>`;

    const same = byFloor(shops.filter((x) => x.wing === s.wing && x.id !== s.id));
    $('#same-sec').hidden = !same.length;
    $('#same').innerHTML = same.map((x) => shopRow(x, d, { lead: true })).join('');
  };

  const favBtn = $('#fav');
  const renderFav = () => {
    const on = favs().includes(s.id);
    favBtn.innerHTML = `${icon('mark')}${on ? '行きたい店から外す' : '行きたい店に追加'}`;
    favBtn.classList.toggle('is-on', on);
  };
  const say = (html) => { $('#msg').innerHTML = html; };
  favBtn.addEventListener('click', () => {
    const saved = toggleFav(s.id);
    renderFav();
    const on = favs().includes(s.id);
    if (!saved) say('この端末では保存できないため、ページを離れると元に戻ります。');
    else say(on ? '行きたい店に追加しました。<a href="shops.html?fav=1">一覧で見る</a>' : '行きたい店から外しました。');
  });

  $('#share').addEventListener('click', async () => {
    const url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    say(await copyText(url) ? 'コピーしました' : 'コピーできませんでした。アドレスバーのURLをお使いください。');
  });

  renderFav();
  renderLive();
  onLive(() => { renderLive(); renderFav(); });
}
