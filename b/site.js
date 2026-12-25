// 시안 B 의 모든 페이지가 함께 쓰는 머리말·꼬리말·메뉴·등장 효과·작은 그리기 도구.
import { facility, plan, shops } from '../data.js';
import { esc, live, photo, wingName } from '../shared.js';

// 다국어 안내 페이지(공용). lang·hreflang 으로 그 언어임을 알린다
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

// 상세 페이지는 목록 메뉴를 현재 위치로 본다
const PARENT = { 'shop.html': 'shops.html', 'article.html': 'news.html' };

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const navItems = (current) =>
  NAV.map(([href, label], i) =>
    `<li style="--i:${i}"><a href="${href}"${href === current ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');

export function mountChrome() {
  const file = location.pathname.split('/').pop() || 'index.html';
  const current = PARENT[file] ?? file;

  document.body.insertAdjacentHTML('afterbegin', `
<a class="skip" href="#main">本文へ移動</a>
<p class="ribbon">デザイン案　写真はイメージです(実際の店舗・商品の写真ではありません)</p>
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
  <div class="wrap ft-in">
    <div class="ft-brand">
      <p class="ft-name">${esc(facility.name)}</p>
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
    <p>デザイン案です。写真はイメージで、実際の店舗・商品の写真ではありません。</p>
    <p class="ft-links"><a href="../credits.html">写真について</a><a href="../">デザイン案の一覧</a></p>
  </div>
</footer>`);

  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  // showModal 이 뒤 화면을 inert 로 만들어 포커스가 메뉴 안에 머물고, Esc 로도 닫힌다
  btn.addEventListener('click', () => { menu.showModal(); btn.setAttribute('aria-expanded', 'true'); });
  menu.querySelector('.menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => { btn.setAttribute('aria-expanded', 'false'); btn.focus(); });
  // 메뉴가 열린 채 PC 폭으로 넓어지면 메뉴 버튼이 사라지므로 닫는다
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches && menu.open) menu.close(); });
}

// 구역이 화면에 들어올 때 한 번만 나타나게 한다. 숨김은 이 함수가 돈 뒤에만 걸리므로 스크립트가 실패하면 그대로 보인다.
let io;
export function reveal(root = document) {
  const els = [...root.querySelectorAll('.rv:not(.in)')];
  if (!('IntersectionObserver' in window) || reduced.matches) { els.forEach((el) => el.classList.add('in')); return; }
  io ??= new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.documentElement.classList.add('rv-on');
  els.forEach((el) => io.observe(el));
}

// 사진. 파일이 없거나 늦어도 자리와 배경색이 먼저 잡힌다.
// 사진이 없는 점포(photo: null)나 파일을 못 읽은 경우에는 이름·분류를 쓴 면(.noimg)이 보인다.
// note 는 그 면에 쓰는 작은 글(분류 등). 부르는 쪽의 .ph 가 position: relative 다.
export function img(name, alt, { lazy = true, cls = '', vt = '', w = 1200, h = 800, note = '' } = {}) {
  const style = vt ? ` style="view-transition-name:${vt}"` : '';
  const face = (aria) => `<span class="noimg"${aria}><b>${esc(alt)}</b>${note ? `<small>${esc(note)}</small>` : ''}</span>`;
  const src = photo(name);
  if (!src) return face(` role="img" aria-label="${esc(alt)}"${style}`);
  // 사진이 덮고 있다가, 못 읽으면 사진을 숨겨 아래의 면이 드러난다
  return `${face(' aria-hidden="true"')}<img class="${cls}" src="${src}" alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''} decoding="async" onerror="this.hidden=true"${style}>`;
}

export { telHref };
// 고객 자료의 사진이 아니라는 표시
export const PHOTO_NOTE = '写真はイメージです';
// 카드·줄에 쓰는 짧은 자리. 예 "西館 1F", "本館 1F・2F"
export const placeShort = (s) => `${wingName(s.wing)} ${s.floorNote ? s.floorNote.replace(/階/g, 'F') : floorLabel(s.floor)}`;
// 공식 사이트 링크의 글. Instagram 주소면 그렇게 쓴다
export const urlLabel = (url) => (/instagram\.com/i.test(url) ? 'Instagram' : '公式サイト');

// view-transition-name 은 CSS 식별자여야 한다. 점포 id 는 영문·숫자·하이픈만 남긴다.
export const vtName = (prefix, id) => `${prefix}-${String(id).replace(/[^a-z0-9-]/gi, '')}`;

export function statusHtml(shop, now = new Date()) {
  const { status, label } = live(shop, now);
  return `<span class="st st-${status}"><span class="st-dot" aria-hidden="true"></span>${esc(label)}</span>`;
}

const fmtTime = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
export const jstClock = (now = new Date()) => fmtTime.format(now);
// 일본 시간의 하루 중 분(0〜1439)
export function jstMinutes(now = new Date()) {
  const [h, m] = fmtTime.format(now).split(':').map(Number);
  return h * 60 + m;
}
export const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

// 분이 바뀔 때마다 부른다(영업 상태의 문구가 분 단위로 바뀐다)
export function everyMinute(fn) {
  const tick = () => { fn(); setTimeout(tick, 60000 - (Date.now() % 60000) + 50); };
  setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
}

// 거르기처럼 같은 페이지 안에서 바뀌는 화면을 부드럽게 바꾼다. 지원하지 않으면 그냥 바뀐다.
// 다시 그리기가 끝나면 풀리는 Promise 를 돌려준다(전환 중에는 다시 그리기가 늦게 돈다)
export function swap(fn) {
  if (!document.startViewTransition || reduced.matches) { fn(); return Promise.resolve(); }
  return document.startViewTransition(fn).updateCallbackDone;
}

export const floorLabel = (n) => `${n}F`;

// ===== 평면 배치(plan) 그리기 =====
// 두 건물을 실제 치수 비율대로 나란히(西館이 서쪽) 놓고, 한 층의 칸을 그린다.
// 칸 위치는 모두 % 라서 감싸는 상자의 크기만 정하면 어디서든 같은 모양이 된다.
const SITE_W = Math.max(...Object.values(plan.wings).map((g) => g.offsetX + g.w));
const SITE_D = Math.max(...Object.values(plan.wings).map((g) => g.d));
export const siteRatio = SITE_W / SITE_D;
const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

// 그림의 번호. 좁은 칸에는 이름이 들어가지 않아, 그림과 점포 목록을 같은 번호로 잇는다
export const shopNo = (id) => shops.findIndex((s) => s.id === id) + 1;

// 배치도의 칸. part 조각은 바로 앞 칸의 rects 에 모아, ㄱ자 구획도 한 칸(이름·번호·링크 하나)으로 다룬다
export const units = plan.units.reduce((list, u) => {
  if (u.part) list.at(-1).rects.push(u.rect);
  else list.push({ ...u, rects: [u.rect] });
  return list;
}, []);
const r2 = (v) => Math.round(v * 100) / 100;
// 칸을 감싸는 네모 [x, y, w, d]
export function bounds({ rects }) {
  const x = Math.min(...rects.map((r) => r[0]));
  const y = Math.min(...rects.map((r) => r[1]));
  return [x, y, r2(Math.max(...rects.map((r) => r[0] + r[2])) - x), r2(Math.max(...rects.map((r) => r[1] + r[3])) - y)];
}
// 칸의 바깥 선(꼭짓점, m, 시계 방향). 조각 사이의 선은 들어가지 않는다
// shortcut: 조각이 위아래(남북)로 붙은 모양만 그린다. 옆(동서)으로 붙은 조각이 생기면 고친다
export function outline({ rects }) {
  const rs = [...rects].sort((a, b) => a[1] - b[1]);
  const pts = [
    ...rs.flatMap(([x, y, w, d]) => [[x + w, y], [x + w, y + d]]),
    ...rs.reverse().flatMap(([x, y, , d]) => [[x, y + d], [x, y]]),
  ].map((p) => p.map(r2));
  const uniq = pts.filter((p, i) => String(p) !== String(pts.at(i - 1)));
  // 곧은 선 위에 놓인 점은 뺀다
  return uniq.filter((p, i) => [0, 1].every((k) => !(uniq.at(i - 1)[k] === p[k] && p[k] === uniq[(i + 1) % uniq.length][k])));
}
// 바깥 선에서 m 만큼 안쪽으로 들인 선
const inset = (pts, m) => pts.map((p, i) => {
  const a = pts.at(i - 1);
  const b = pts[(i + 1) % pts.length];
  const n = [[a, p], [p, b]].map(([s, e]) => [-Math.sign(e[1] - s[1]), Math.sign(e[0] - s[0])]);
  return [p[0] + (n[0][0] + n[1][0]) * m, p[1] + (n[0][1] + n[1][1]) * m];
});
// ㄱ자 칸을 네모 상자에서 오려 내는 값(누르는 범위도 함께 오려진다)
export const clip = (u) => {
  const [x, y, w, d] = bounds(u);
  return `clip-path:polygon(${outline(u).map((p) => `${pct(p[0] - x, w)} ${pct(p[1] - y, d)}`).join(',')})`;
};
// 칸의 선. edge: ㄱ자 칸의 테두리(네모 칸은 CSS border), dash: 빈 구획의 안쪽 점선
export function edgeSvg(u, { edge = u.rects.length > 1, dash = false } = {}) {
  const [x, y, w, d] = bounds(u);
  const poly = (cls, pts) => `<polygon class="${cls}" points="${pts.map((p) => `${r2(p[0] - x)},${r2(p[1] - y)}`).join(' ')}"/>`;
  return `<svg class="edge" viewBox="0 0 ${w} ${d}" preserveAspectRatio="none" aria-hidden="true">${edge ? poly('e', outline(u)) : ''}${dash ? poly('d', inset(outline(u), .35)) : ''}</svg>`;
}

// 칸의 글: 점포는 점포 이름, 빈 구획은 "201号 空き区画", 관계자 구역은 하나로 묶어 쓴다
export function unitText(u) {
  if (u.kind === 'shop') return shops.find((s) => s.id === u.shop)?.name ?? '';
  if (u.kind === 'vacant') return `${u.label} 空き区画`;
  if (u.kind === 'staff') return '関係者専用';
  return u.label ?? '';
}

// 평면도. floor: 그릴 층. focus: 밝게 보일 건물 id(없으면 둘 다). links: 점포·빈 구획 칸을 링크로 만든다
// 같은 곳으로 가는 목록이 옆에 있으므로 칸 링크는 마우스·손가락용이다(탭 순서에서 뺀다)
export function planHtml(floor, { focus = null, links = false } = {}) {
  return Object.entries(plan.wings).map(([id, g]) => {
    const cells = units.filter((u) => u.wing === id && u.floor === floor).map((u) => {
      const [, , w, d] = u.rect; // 이름은 첫 조각의 가운데에 쓴다
      const [bx, by, bw, bd] = bounds(u);
      const ell = u.rects.length > 1;
      const shop = u.kind === 'shop' ? shops.find((s) => s.id === u.shop) : null;
      // 7m × 3m 보다 작은 점포 칸은 번호만 쓴다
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
    return `<div class="wing${focus && focus !== id ? ' dim' : ''}" data-wing="${id}" style="--l:${pct(g.offsetX, SITE_W)};--w:${pct(g.w, SITE_W)};--h:${pct(g.d, SITE_D)};--r:${g.w / g.d}">
      <span class="wing-name">${esc(wingName(id))}</span>${cells}</div>`;
  }).join('');
}
