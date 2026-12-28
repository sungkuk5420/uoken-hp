import { facility, plan, shops } from '../data.js';
import { esc, live, photo, wingName } from '../shared.js';
import { mountNight } from './night.js';
import { mirror, rise, ripples, wet } from './tide.js';

const LANGS = [['../en/', 'en', 'English'], ['../ko/', 'ko', '한국어'], ['../zh/', 'zh', '中文']];
const langLinks = () => LANGS.map(([href, code, label]) => `<a href="${href}" lang="${code}" hreflang="${code}">${label}</a>`).join('');
const telHref = (t) => `tel:${t.replace(/[^0-9+]/g, '')}`;

export const NAV = [
  ['shops.html', 'ショップ'],
  ['floor.html', 'フロアガイド'],
  ['news.html', 'お知らせ'],
  ['access.html', 'アクセス'],
  ['guide.html', '施設案内'],
  ['tenant.html', '出店のご案内'],
  ['contact.html', 'お問い合わせ'],
];

const PARENT = { 'shop.html': 'shops.html', 'article.html': 'news.html' };

const HEADS = { 'shops.html': ['quay', 'hero'], 'floor.html': ['yard', 'real/court-night.webp'], 'news.html': ['port', 'port'], 'access.html': ['roof', 'real/roof.webp'], 'guide.html': ['court', 'real/court-night.webp'], 'contact.html': ['fuji', 'fuji'] };
const NOTES = {
  'floor.html': ['見出しは現地をもとにした模型の絵、明かりは演出。写真はイメージです', '見出しの絵は現地の映像をもとにした模型で、夜の明かりは演出です。写真はイメージで、実際の店舗・商品の写真ではありません。'],
  'guide.html': ['見出しは現地をもとにした模型の絵。本館入口の写真は昼の現地写真を加工', '見出しの絵は現地の映像をもとにした模型で、夜の明かりは演出です。本館入口の写真は、昼に撮った現地の映像を夜景に加工し、文字や絵の一部を消したものです。'],
  'access.html': ['見出しの写真は昼の現地写真を夜景に加工。ほかの写真はイメージです', '見出しの写真は、昼に撮った現地の映像を夜景に加工し、看板の文字を消したものです。ほかの写真はイメージです。'],
};

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const navItems = (current) =>
  NAV.map(([href, label], i) =>
    `<li style="--i:${i}"><a href="${href}"${href === current ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');

export function mountChrome() {
  const file = location.pathname.split('/').pop() || 'index.html';
  const current = PARENT[file] ?? file;
  const [ribbon, foot] = NOTES[file] ?? ['写真はイメージです(実際の店舗・商品の写真ではありません)', '写真はイメージで、実際の店舗・商品の写真ではありません。'];

  document.body.insertAdjacentHTML('afterbegin', `
<a class="skip" href="#main">本文へ移動</a>
<p class="ribbon">デザイン案　${ribbon}</p>
<header class="hd">
  <div class="hd-in">
    <a class="logo" href="index.html"${file === 'index.html' ? ' aria-current="page"' : ''}>
      <span class="logo-ja">${esc(facility.name)}</span><span class="logo-en">${esc(facility.nameEn)}</span>
    </a>
    <nav class="hd-nav" aria-label="メインメニュー"><ul>${navItems(current)}</ul></nav>
    <nav class="hd-lang" aria-label="Language">${langLinks()}</nav>
    <button class="menu-btn" type="button" aria-haspopup="dialog" aria-controls="menu" aria-expanded="false">
      <span class="menu-lines" aria-hidden="true"></span><span class="menu-word">メニュー</span>
    </button>
  </div>
</header>
<dialog class="menu" id="menu" aria-label="メニュー">
  <div class="menu-top">
    <a class="logo" href="index.html"><span class="logo-ja">${esc(facility.name)}</span><span class="logo-en">${esc(facility.nameEn)}</span></a>
    <button class="menu-close" type="button">閉じる</button>
  </div>
  <nav aria-label="メニュー"><ol class="menu-list">${navItems(current)}</ol></nav>
  <div class="menu-foot" style="--i:7">
    <a href="../demo/tour/">3D館内ツアー</a>
    <a href="../demo/tour/#walk">館内を歩く</a>
  </div>
  <nav class="menu-lang" style="--i:8" aria-label="Language">${langLinks()}</nav>
</dialog>`);

  document.body.insertAdjacentHTML('beforeend', `
<footer class="ft">
  <div class="wrap"><p class="ft-name"><span>${esc(facility.name)}</span></p></div>
  <div class="wrap ft-in">
    <div class="ft-brand">
      <p class="ft-en">${esc(facility.nameEn)}</p>
      <address class="ft-addr">〒${esc(facility.zip)} ${esc(facility.address)}<br>
        <a href="${telHref(facility.tel)}">TEL ${esc(facility.tel)}</a>(受付 ${esc(facility.telHours)})<br>
        <a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a></address>
      <p class="ft-op">運営　${esc(facility.operator.name)}</p>
      <nav class="ft-lang" aria-label="Language">${langLinks()}</nav>
    </div>
    <nav class="ft-nav" aria-label="フッターメニュー">
      <ul>${NAV.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul>
      <ul>
        <li><a href="../demo/tour/">3D館内ツアー</a></li>
        <li><a href="../demo/tour/#walk">館内を歩く</a></li>
        <li><a href="../demo/admin/">テナント管理アプリ(デモ)</a></li>
      </ul>
    </nav>
  </div>
  <div class="wrap ft-bottom">
    <p>デザイン案です。${foot}</p>
    <p class="ft-links"><a href="../credits.html">写真について</a><a href="../">デザイン案の一覧</a></p>
  </div>
</footer>`);

  if (wet()) document.documentElement.classList.add('gl');
  const head = document.querySelector('.page-head');
  if (HEADS[file] && head) {
    const [scene, name] = HEADS[file];
    document.body.classList.add('has-scene'); head.dataset.scene = scene;
    head.insertAdjacentHTML('afterbegin', `<div class="hero-media head-media" aria-hidden="true"><img class="hero-img" src="${name.startsWith('real/') ? name : photo(name)}" alt="" decoding="async" fetchpriority="high"></div>`);
    if (name.endsWith('-night.webp')) head.firstElementChild.classList.add('is-model'); else mountNight(head.firstElementChild, scene);
  }
  mirror(document.querySelector('.ft-name span'));
  ripples(document, '.card .ph, .shop-hero .ph, .about-photo.ph, .about-photo .ph, .tour-media .ph, .fl-shops .ph');

  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  btn.addEventListener('click', () => { menu.showModal(); btn.setAttribute('aria-expanded', 'true'); });
  menu.querySelector('.menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => { btn.setAttribute('aria-expanded', 'false'); btn.focus(); });
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches && menu.open) menu.close(); });
}

let io;
addEventListener('pagereveal', (e) => {
  if (e.viewTransition) document.querySelectorAll('.rv:not(.in)').forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); });
});
export function reveal(root = document) {
  const els = [...root.querySelectorAll('.rv:not(.in)')];
  if (!('IntersectionObserver' in window) || reduced.matches) { els.forEach((el) => el.classList.add('in')); return; }
  io ??= new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.add('in'); io.unobserve(e.target); if (wet()) (e.target.matches('.ph') ? [e.target] : e.target.querySelectorAll('.ph')).forEach((ph) => rise(ph)); });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.documentElement.classList.add('rv-on');
  els.forEach((el) => io.observe(el));
}

export function img(name, alt, { lazy = true, cls = '', vt = '', w = 1200, h = 800, note = '' } = {}) {
  const style = vt ? ` style="view-transition-name:${vt}"` : '';
  const face = (aria) => `<span class="noimg"${aria}><b>${esc(alt)}</b>${note ? `<small>${esc(note)}</small>` : ''}</span>`;
  const src = photo(name);
  if (!src) return face(` role="img" aria-label="${esc(alt)}"${style}`);
  return `${face(' aria-hidden="true"')}<img class="${cls}" src="${src}" alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''} decoding="async" onerror="this.hidden=true"${style}>`;
}

export { telHref };
export const PHOTO_NOTE = '写真はイメージです';
export const placeShort = (s) => `${wingName(s.wing)} ${s.floorNote ? s.floorNote.replace(/階/g, 'F') : floorLabel(s.floor)}`;
export const urlLabel = (url) => (/instagram\.com/i.test(url) ? 'Instagram' : '公式サイト');

export const vtName = (prefix, id) => `${prefix}-${String(id).replace(/[^a-z0-9-]/gi, '')}`;

export function statusHtml(shop, now = new Date()) {
  const { status, label } = live(shop, now);
  return `<span class="st st-${status}"><span class="st-dot" aria-hidden="true"></span>${esc(label)}</span>`;
}

const fmtTime = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
export const jstClock = (now = new Date()) => fmtTime.format(now);
export function jstMinutes(now = new Date()) {
  const [h, m] = fmtTime.format(now).split(':').map(Number);
  return h * 60 + m;
}
export const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

export function everyMinute(fn) {
  const tick = () => { fn(); setTimeout(tick, 60000 - (Date.now() % 60000) + 50); };
  setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
}

export function swap(fn) {
  if (!document.startViewTransition || reduced.matches) { fn(); return Promise.resolve(); }
  return document.startViewTransition(fn).updateCallbackDone;
}

export const floorLabel = (n) => `${n}F`;

const SITE_W = Math.max(...Object.values(plan.wings).map((g) => g.offsetX + g.w));
const SITE_D = Math.max(...Object.values(plan.wings).map((g) => g.d));
export const siteRatio = SITE_W / SITE_D;
const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

export const shopNo = (id) => shops.findIndex((s) => s.id === id) + 1;

export const units = plan.units.reduce((list, u) => {
  if (u.part) list.at(-1).rects.push(u.rect);
  else list.push({ ...u, rects: [u.rect] });
  return list;
}, []);
const r2 = (v) => Math.round(v * 100) / 100;
export function bounds({ rects }) {
  const x = Math.min(...rects.map((r) => r[0]));
  const y = Math.min(...rects.map((r) => r[1]));
  return [x, y, r2(Math.max(...rects.map((r) => r[0] + r[2])) - x), r2(Math.max(...rects.map((r) => r[1] + r[3])) - y)];
}
export function outline({ rects }) {
  const rs = [...rects].sort((a, b) => a[1] - b[1]);
  const pts = [
    ...rs.flatMap(([x, y, w, d]) => [[x + w, y], [x + w, y + d]]),
    ...rs.reverse().flatMap(([x, y, , d]) => [[x, y + d], [x, y]]),
  ].map((p) => p.map(r2));
  const uniq = pts.filter((p, i) => String(p) !== String(pts.at(i - 1)));
  return uniq.filter((p, i) => [0, 1].every((k) => !(uniq.at(i - 1)[k] === p[k] && p[k] === uniq[(i + 1) % uniq.length][k])));
}
const inset = (pts, m) => pts.map((p, i) => {
  const a = pts.at(i - 1);
  const b = pts[(i + 1) % pts.length];
  const n = [[a, p], [p, b]].map(([s, e]) => [-Math.sign(e[1] - s[1]), Math.sign(e[0] - s[0])]);
  return [p[0] + (n[0][0] + n[1][0]) * m, p[1] + (n[0][1] + n[1][1]) * m];
});
export const clip = (u) => {
  const [x, y, w, d] = bounds(u);
  return `clip-path:polygon(${outline(u).map((p) => `${pct(p[0] - x, w)} ${pct(p[1] - y, d)}`).join(',')})`;
};
export function edgeSvg(u, { edge = u.rects.length > 1, dash = false } = {}) {
  const [x, y, w, d] = bounds(u);
  const poly = (cls, pts) => `<polygon class="${cls}" points="${pts.map((p) => `${r2(p[0] - x)},${r2(p[1] - y)}`).join(' ')}"/>`;
  return `<svg class="edge" viewBox="0 0 ${w} ${d}" preserveAspectRatio="none" aria-hidden="true">${edge ? poly('e', outline(u)) : ''}${dash ? poly('d', inset(outline(u), .35)) : ''}</svg>`;
}

export function unitText(u) {
  if (u.kind === 'shop') return shops.find((s) => s.id === u.shop)?.name ?? '';
  if (u.kind === 'vacant') return `${u.label} 空き区画`;
  if (u.kind === 'staff') return '関係者専用';
  return u.label ?? '';
}

const SEEN = {
  'west/1': { lines: ['M4 10.6V16.5M4.45 10.6V16.5M4.9 10.6V16.5', 'M0 7.7H4.9V10.4H0Z', 'M.8 9.05H4.1M3.6 8.7L4.1 9.05L3.6 9.4', 'M1.5 0V7.6H4', 'M1.5 3.3H.9V5.9H1.5'], dash: ['M1.7 .1V7.6', 'M4.6 16.7H2V22H4.6'], doors: [[4, 5.4, 'e'], [6.7, 7.7, 'n'], [16.55, 11.2, 'e'], [4.6, 18.3, 'e'], [12.8, 14.05, 's']] },
  'west/2': { lines: ['M4.1 7.8V10.1H14.6V14.4'], dash: [], doors: [] },
  'main/1': { lines: ['M17.5 0H18.3V.95H17.5ZM17.5 5.7H18.3V6.5H17.5ZM17.5 11.6H18.3V12.3H17.5ZM17.5 17.4H18.3V18.3H17.5Z'], dash: ['M18.6 8.6H21V13.1H18.6Z', 'M17.95 12.35V17.4'], doors: [[18.3, 7.6, 'w'], [9.8, 16.1, 's'], [18.35, 17.1, 'w']] },
  'main/2': { lines: [], dash: [], doors: [[7, 12.2, 'n']] },
};
const seenSvg = (wing, g, floor) => {
  const s = SEEN[`${wing}/${floor}`]; const turn = { e: 0, s: 90, w: 180, n: 270 };
  return `<svg class="seen" viewBox="0 0 ${g.w} ${g.d}" aria-hidden="true"><path class="s-l" d="${s.lines.join('')}"/><path class="s-d" d="${s.dash.join('')}"/>${s.doors.map(([x, y, to]) => `<path class="s-in" transform="translate(${x} ${y}) rotate(${turn[to]})" d="M-.75 -.62L.35 0L-.75 .62Z"/>`).join('')}</svg>`;
};

export function planHtml(floor, { focus = null, links = false, seen = false } = {}) {
  return Object.entries(plan.wings).map(([id, g]) => {
    const cells = units.filter((u) => u.wing === id && u.floor === floor).map((u) => {
      const [, , w, d] = u.rect;
      const [bx, by, bw, bd] = bounds(u);
      const ell = u.rects.length > 1;
      const shop = u.kind === 'shop' ? shops.find((s) => s.id === u.shop) : null;
      const cls = `cell k-${u.kind}${shop?.paused ? ' paused' : ''}${shop && (w < 7 || d < 3) ? ' tiny' : ''}${(shop || u.kind === 'vacant') && w >= 7 && d < 4 ? ' flat' : ''}${w < 5 && d > w * 2 ? ' tall' : ''}${ell ? ' ell' : ''}`;
      const style = `left:${pct(bx, g.w)};top:${pct(by, g.d)};width:${pct(bw, g.w)};height:${pct(bd, g.d)}${ell ? `;${clip(u)}` : ''}`;
      const t = `${unitText(u)}${shop?.paused ? '(休業中)' : ''}`;
      const name = `${shop ? `<b class="c-n">${shopNo(shop.id)}</b>` : ''}<span class="c-t">${u.kind === 'vacant' ? `${esc(u.label)}<span class="c-v"> 空き区画</span>` : esc(t)}</span>`;
      const inner = `${ell || u.kind === 'vacant' ? edgeSvg(u, { dash: u.kind === 'vacant' }) : ''}${ell
        ? `<span class="c-in" style="left:${pct(u.rect[0] - bx, bw)};top:${pct(u.rect[1] - by, bd)};width:${pct(w, bw)};height:${pct(d, bd)}">${name}</span>` : name}`;
      if (links && shop) return `<a class="${cls}" style="${style}" tabindex="-1" href="shop.html?id=${encodeURIComponent(shop.id)}" data-shop="${esc(shop.id)}" title="${esc(t)}">${inner}</a>`;
      if (links && u.kind === 'vacant') return `<a class="${cls}" style="${style}" tabindex="-1" href="tenant.html" title="${esc(t)}(出店のご案内)">${inner}</a>`;
      return `<span class="${cls}" style="${style}"${shop ? ` data-shop="${esc(shop.id)}"` : ''}>${inner}</span>`;
    }).join('');
    return `<div class="wing${seen ? ' has-seen' : ''}${focus && focus !== id ? ' dim' : ''}" data-wing="${id}" style="--l:${pct(g.offsetX, SITE_W)};--w:${pct(g.w, SITE_W)};--h:${pct(g.d, SITE_D)};--r:${g.w / g.d}">
      <span class="wing-name">${esc(wingName(id))}</span>${cells}${seen ? seenSvg(id, g, floor) : ''}</div>`;
  }).join('');
}
