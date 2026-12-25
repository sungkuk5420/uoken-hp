// 시안 C 공통: 머리말·아래 메뉴·꼬리말, 아이콘, 점포 줄, 작은 도구
import { facility, plan, shops } from '../../data.js';
import { esc, live, photo, wingName } from '../../shared.js';

export const $ = (sel, root = document) => root.querySelector(sel);

// 데모 확인용: ?at=2026-12-22T06:30 이면 그 일본 시각으로 그린다(이른 아침·밤 화면을 보여 주기 위해)
export function now() {
  const at = new URLSearchParams(location.search).get('at');
  if (at && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)) {
    const d = new Date(`${at}:00+09:00`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}
export const fixedTime = () => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(new URLSearchParams(location.search).get('at') ?? '');
export const jstMinutes = (d) => { const j = new Date(d.getTime() + 9 * 3600e3); return j.getUTCHours() * 60 + j.getUTCMinutes(); };
export const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const hm = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
export const floorsUp = () => facility.floors.map((f) => f.floor).sort((a, b) => a - b);
// 건물 순서(西館 → 本館) 다음 data.js 의 순서
const WING_ORDER = facility.wings.map((w) => w.id);
export const byFloor = (list) => [...list].sort((a, b) => WING_ORDER.indexOf(a.wing) - WING_ORDER.indexOf(b.wing) || a.floor - b.floor || shops.indexOf(a) - shops.indexOf(b));
// 점포가 걸친 층. 두 층에 걸친 점포(ふわふわ)가 있어 평면 배치에서 읽는다
export const floorsOf = (s) => {
  const fs = [...new Set(plan.units.filter((u) => u.shop === s.id).map((u) => u.floor))].sort((a, b) => a - b);
  return fs.length ? fs : [s.floor];
};
// 그 층에 자리가 있는 점포
export const shopsOnFloor = (f, wing) => byFloor(shops.filter((s) => floorsOf(s).includes(f) && (!wing || s.wing === wing)));

// 낱말로 나눈다. 한 글자짜리 조각(「壺/い/も/と」)은 앞에 붙인다. 못 나누는 브라우저에서는 글자로
const seg = Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
export const words = (t) => (seg ? [...seg.segment(t)].reduce((out, { segment: w }) => {
  if (out.length && /^\p{L}$/u.test(w)) out[out.length - 1] += w; else out.push(w);
  return out;
}, []) : [...t]);
// 점포 이름: 좁은 칸에서 「工/房」처럼 낱말 가운데가 갈라지지 않게 한다. 빈칸이 있는 이름은 빈칸에서만 나눈다
export const nameHtml = (t) => `<span class="nm">${t.includes(' ') ? esc(t) : words(t).map(esc).join('<wbr>')}</span>`;
// 「約15分(目安)」「M-NEXT」가 두 줄로 갈라지지 않게 묶는다
export const keepHtml = (t) => esc(t).replace(/約\d+分(?:\(目安\))?|[A-Z]+-[A-Z]+/g, (m) => `<span class="keep">${m}</span>`);

const P = {
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>',
  shop: '<path d="M4 4.5h16l1 4.5H3z"/><path d="M5 9v11h14V9"/><path d="M9.5 20v-6h5v6"/>',
  floor: '<path d="m12 3.5 8.5 4.25L12 12 3.5 7.75z"/><path d="m3.5 12 8.5 4.25L20.5 12"/><path d="m3.5 16.25 8.5 4.25 8.5-4.25"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.25"/>',
  menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  toilet: '<circle cx="7" cy="4.75" r="1.5"/><path d="M5 8.5h4v6H8V20H6v-5.5H5z"/><circle cx="17" cy="4.75" r="1.5"/><path d="M17 8.5 14.5 15h5zM16 15v5M18 15v5"/><path d="M12 3v18"/>',
  elevator: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="m9 9.5 3-3 3 3M9 14.5l3 3 3-3"/>',
  wheelchair: '<circle cx="10" cy="4.5" r="1.5"/><path d="M10 7.5v6h5.5l2.5 5.5"/><path d="M10 10.5h5"/><path d="M7.5 11.2A5 5 0 1 0 14 18.4"/>',
  baby: '<circle cx="12" cy="13" r="7"/><path d="M12 6c0-1.6 1.2-2.5 2.5-2"/><path d="M9.5 15.5c1.4 1.2 3.6 1.2 5 0"/><path d="M9.5 11.5h.01M14.5 11.5h.01"/>',
  smoking: '<path d="M3 14h14v3.5H3zM19 14v3.5M21 14v3.5"/><path d="M19 11c0-2 2-2 2-4"/><path d="m4 4 16 16"/>',
  pet: '<circle cx="6.5" cy="10.5" r="1.75"/><circle cx="10" cy="6.5" r="1.75"/><circle cx="14" cy="6.5" r="1.75"/><circle cx="17.5" cy="10.5" r="1.75"/><path d="M12 12c-2.8 0-5 3.6-5 5.6 0 1.6 1.4 2.4 2.8 2.1 1-.2 1.4-.6 2.2-.6s1.2.4 2.2.6c1.4.3 2.8-.5 2.8-2.1 0-2-2.2-5.6-5-5.6z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
};
export const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name] ?? P.info}</svg>`;
// 설비 이름 → 아이콘. 모르는 이름은 안내 아이콘
export const serviceIcon = (name) => ({ トイレ: 'toilet', エレベーター: 'elevator', 車いす対応: 'wheelchair', おむつ交換台: 'baby', 喫煙場所: 'smoking', ペット同伴: 'pet' }[name] ?? 'info');

export const floorBadge = (n, size = '') => `<span class="fl${size ? ` fl-${size}` : ''}">${esc(n)}F</span>`;
// 건물 이름 + 층 표지. 예 「西館 1F」, 두 층이면 「本館 1F 2F」
export const placeBadge = (s, size = 's') => `<span class="pl"><span class="pl-w">${esc(wingName(s.wing))}</span>${floorsOf(s).map((f) => floorBadge(f, size)).join('')}</span>`;

// 점포 사진. 사진이 없거나 못 불러오면 점포 이름·분류를 쓴 면이 보인다(사진은 이미지 사진이다)
export function pic(s, cls = '', { w = 400, h = 300, lazy = true, alt = '' } = {}) {
  const src = photo(s.photo);
  return `<span class="pic${cls ? ` ${cls}` : ''}" data-cat="${esc(s.category)}"><span class="pic-nm" aria-hidden="true">${esc(s.name)}</span>${src ? `<img src="${esc(src)}" alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">` : ''}</span>`;
}

// 임시 휴업만 주의 색. 정기 휴일·영업 전후는 회색
export function tone(s, d) {
  const { status, label } = live(s, d);
  return status === 'open' ? 'open' : label === '本日臨時休業' ? 'warn' : 'off';
}
export function statusHtml(s, d) {
  const { label } = live(s, d);
  return `<span class="st st-${tone(s, d)}"><span class="st-dot" aria-hidden="true"></span><span>${esc(label)}</span></span>`;
}

// 行きたい店: 저장이 막힌 브라우저에서도 이 페이지 안에서는 동작하도록 메모리에 같이 둔다
const FAV = 'uoken-c-fav';
// 평소에는 매번 저장소에서 읽는다(다른 페이지에서 바꾼 뒤 뒤로 가기로 돌아와도 맞게)
let favMem = [];
let memOnly = false;
export function favs() {
  if (memOnly) return favMem;
  try {
    const v = JSON.parse(localStorage.getItem(FAV));
    favMem = Array.isArray(v) ? v.filter((id) => shops.some((s) => s.id === id)) : [];
  } catch { memOnly = true; }
  return favMem;
}
export function toggleFav(id) {
  const cur = favs();
  favMem = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  try { localStorage.setItem(FAV, JSON.stringify(favMem)); return true; } catch { memOnly = true; return false; }
}

// 검색: 전각·반각과 가타카나·히라가나 차이를 무시한다
const norm = (v) => String(v).normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
export function matchQuery(s, q) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = norm([s.name, s.sub ?? '', s.category, wingName(s.wing), ...s.tags, ...s.menu.map((m) => m.name)].join(' '));
  return words.every((w) => hay.includes(w));
}

export function shopRow(s, d, { lead = false, sel = false } = {}) {
  const fav = favs().includes(s.id);
  return `<li><a class="srow${sel ? ' is-sel' : ''}" href="shop.html?id=${encodeURIComponent(s.id)}">
    ${pic(s, 'srow-ph', { w: 144, h: 144 })}
    <span class="srow-tt"><span class="srow-name">${nameHtml(s.name)}</span>${fav ? '<span class="srow-fav">行きたい店</span>' : ''}${lead ? `<span class="srow-lead">${esc(s.lead)}</span>` : ''}</span>
    <span class="srow-fl">${placeBadge(s)}</span>
    <span class="srow-cat">${esc(s.category)}</span>
    ${statusHtml(s, d)}
  </a></li>`;
}

// 복사: http 로 열린 스마트폰에서는 clipboard API 가 없어 예전 방식으로 한 번 더 시도한다
export async function copyText(text) {
  // 권한 확인에서 응답 없이 멈추는 브라우저가 있어 1.5초까지만 기다린다
  const wait = new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 1500));
  try { await Promise.race([navigator.clipboard.writeText(text), wait]); return true; } catch { /* 아래로 */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

// 아래에서 올라오는 창(dialog). 닫히면 연 버튼으로 포커스를 돌려준다
export function setupSheet(dlg) {
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) dlg.close(); });
}
export function openSheet(dlg, opener = document.activeElement) {
  if (dlg.open) return;
  dlg.showModal();
  dlg.addEventListener('close', () => opener?.focus?.(), { once: true });
}

// 탭: 좌우 화살표·Home·End 로 옮긴다
export function setupTabs(list, select) {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  list.addEventListener('click', (e) => { const t = e.target.closest('[role="tab"]'); if (t) select(tabs.indexOf(t)); });
  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (i < 0 || k === undefined) return;
    e.preventDefault();
    const n = (k + tabs.length) % tabs.length;
    select(n);
    tabs[n].focus();
  });
  return tabs;
}
export function markTabs(tabs, i) {
  tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
}

const PAGES = [
  ['shops.html', 'ショップ', ['shop.html']],
  ['floor.html', 'フロアガイド'],
  ['news.html', 'お知らせ', ['article.html']],
  ['access.html', 'アクセス'],
  ['guide.html', '施設案内'],
  ['tenant.html', '出店のご案内'],
  ['contact.html', 'お問い合わせ'],
];
const TABS = [['index.html', 'ホーム', 'home'], ['shops.html', 'ショップ', 'shop', ['shop.html']], ['floor.html', 'フロア', 'floor'], ['access.html', 'アクセス', 'pin']];
const here = () => location.pathname.split('/').pop() || 'index.html';
const cur = (file, subs = []) => (here() === file ? ' aria-current="page"' : subs.includes(here()) ? ' aria-current="true"' : '');
const link = ([file, label, subs]) => `<li><a href="${file}"${cur(file, subs)}>${label}</a></li>`;

// 사진을 못 불러오면 깨진 그림 표시 대신, 점포 사진은 자리 표시(.pic)를 드러내고 그 밖은 바탕색만 보이게 한다
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName !== 'IMG' || img.src === BLANK) return;
  if (img.parentElement?.classList.contains('pic')) img.remove(); else img.src = BLANK;
}, true);

// 공용 다국어 안내 페이지
const LANGS = [['../en/', 'en', 'English'], ['../ko/', 'ko', '한국어'], ['../zh/', 'zh', '中文']];
const langLinks = (cls) => `<nav class="${cls}" aria-label="Language"><ul>${LANGS.map(([href, code, label]) => `<li><a href="${href}" lang="${code}" hreflang="${code}">${label}</a></li>`).join('')}</ul></nav>`;

export function chrome() {
  $('#hd').innerHTML = `<div class="wrap hd-in">
    <a class="logo" href="index.html"${cur('index.html')}><b>${esc(facility.name)}</b><small>沼津港</small></a>
    <div class="hd-r">${langLinks('lang')}<nav class="gnav" aria-label="メインメニュー"><ul>${PAGES.map(link).join('')}</ul></nav></div>
  </div>`;

  const inMenu = ['news.html', 'article.html', 'guide.html', 'tenant.html', 'contact.html'].includes(here());
  const bar = document.createElement('nav');
  bar.className = 'tabbar';
  bar.setAttribute('aria-label', 'メニュー');
  bar.innerHTML = `<ul>${TABS.map(([f, l, ic, subs]) => `<li><a href="${f}"${cur(f, subs)}>${icon(ic)}<span>${l}</span></a></li>`).join('')}
    <li><button type="button" id="menu-open" aria-haspopup="dialog" aria-controls="menu-sheet"${inMenu ? ' class="is-here"' : ''}>${icon('menu')}<span>メニュー</span></button></li></ul>`;

  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.id = 'menu-sheet';
  dlg.setAttribute('aria-labelledby', 'menu-title');
  dlg.innerHTML = `<div class="sheet-hd"><h2 id="menu-title">メニュー</h2><button type="button" class="sheet-x" data-close>${icon('close')}<span>閉じる</span></button></div>
    <ul class="menu-list">${PAGES.slice(2).filter(([f]) => f !== 'access.html').map(link).join('')}
      <li><a href="../demo/tour/">3D館内ツアー</a></li></ul>
    ${langLinks('lang lang-menu')}
    <ul class="menu-sub"><li><a href="../credits.html">写真について</a></li><li><a href="../">デザイン案の一覧</a></li></ul>`;

  const ft = $('#ft');
  ft.innerHTML = `<div class="wrap ft-in">
    <div class="ft-id"><p class="ft-name">${esc(facility.name)}</p><p>〒${esc(facility.zip)} ${esc(facility.address)}</p>
      <p>TEL <a href="tel:${esc(facility.tel.replaceAll('-', ''))}">${esc(facility.tel)}</a><span class="keep">(受付 ${esc(facility.telHours)})</span></p>
      <p><a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a></p>
      <p>運営 ${keepHtml(facility.operator.name)}</p>
      ${langLinks('lang lang-ft')}</div>
    <nav aria-label="サイト内のページ"><ul class="ft-links">${PAGES.map(link).join('')}
      <li><a href="../demo/tour/">3D館内ツアー</a></li><li><a href="../demo/admin/">店舗向け管理アプリ(デモ)</a></li></ul></nav>
    <p class="ft-sub"><a href="../credits.html">写真について</a><a href="../">デザイン案の一覧</a></p>
  </div>`;
  ft.after(bar, dlg);

  setupSheet(dlg);
  $('#menu-open').addEventListener('click', (e) => openSheet(dlg, e.currentTarget));
}
