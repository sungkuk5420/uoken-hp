import { facility } from '../data.js';
import { esc } from '../shared.js';

const NAV = [
  ['shops.html', 'ショップ'], ['floor.html', 'フロアガイド'], ['news.html', 'お知らせ'], ['access.html', 'アクセス'],
  ['guide.html', '施設案内'], ['tenant.html', '出店のご案内'], ['contact.html', 'お問い合わせ'],
];
const LANGS = [['../en/', 'en', 'English'], ['../ko/', 'ko', '한국어'], ['../zh/', 'zh', '中文']];
const file = location.pathname.split('/').pop() || 'index.html';
const here = { 'shop.html': 'shops.html', 'article.html': 'news.html' }[file] ?? file;
const link = ([href, label]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${label}</a>`;
const langs = (cls) => `<nav class="${cls}" aria-label="Language">${LANGS.map(([href, lang, label]) => `<a href="${href}" lang="${lang}" hreflang="${lang}">${label}</a>`).join('')}</nav>`;
const tel = facility.tel.replaceAll('-', '');

document.getElementById('top').innerHTML = `
  <a class="logo" href="index.html">${esc(facility.name)}<small>沼津港</small></a>
  <nav aria-label="メインメニュー">${NAV.map(link).join('')}</nav>
  ${langs('langs')}
  <button class="menu-btn" type="button" aria-haspopup="dialog">メニュー</button>`;

document.getElementById('foot').innerHTML = `
  <p class="foot-name" role="img" aria-label="${esc(facility.name)}">${[...facility.name].map((ch) => `<span aria-hidden="true"><i>${esc(ch)}</i></span>`).join('')}</p>
  <div class="foot-main"><div>
  <p>〒${esc(facility.zip)}　${esc(facility.address)}</p>
  <p>お問い合わせ　<a href="tel:${esc(tel)}">${esc(facility.tel)}</a>(受付 ${esc(facility.telHours)})　<a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a></p>
  <p>運営　${esc(facility.operator.name)}</p>
  </div><p class="foot-links">${NAV.map(link).join('')}</p></div>
  <div class="foot-end">
  ${langs('foot-links minor foot-langs')}
  <p class="foot-links minor"><a href="../credits.html">写真について</a><a href="../demo/">デジタル構想のデモ</a><a href="../">デザイン案の一覧</a></p>
  <p class="copy">© ${esc(facility.name)}</p></div>`;

document.body.insertAdjacentHTML('beforeend', `
  <nav class="tabbar" aria-label="クイックメニュー">${[NAV[0], ['floor.html', 'フロア'], NAV[2], NAV[3]].map(link).join('')}</nav>
  <dialog class="menu" aria-label="メニュー">
    <form method="dialog"><button>閉じる</button></form>
    <ul>${[['index.html', 'トップ'], ...NAV].map((n) => `<li>${link(n)}</li>`).join('')}</ul>
    ${langs('langs')}
    <a class="more" href="../demo/tour/">3D で館内を見る</a>
  </dialog>`);
const menu = document.querySelector('dialog.menu');
document.querySelector('.menu-btn').addEventListener('click', () => menu.showModal());
