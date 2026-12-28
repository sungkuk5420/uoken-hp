import { facility, plan, shops } from '../data.js';
import { onDemoChange } from '../demo-state.js';
import { esc, live, photo } from '../shared.js';
import { isPage, onTime, pageOf, setRefresh } from './pages.js';
import { clamp, lerp, locate, mixView, smooth, spotOf, views, walk, yOf } from './world/path.js';

const NAV = [['shops.html', 'ショップ'], ['floor.html', 'フロアガイド'], ['news.html', 'お知らせ'], ['access.html', 'アクセス'], ['guide.html', '施設案内'], ['tenant.html', '出店のご案内'], ['contact.html', 'お問い合わせ']];
const LANGS = [['../en/', 'en', 'English'], ['../ko/', 'ko', '한국어'], ['../zh/', 'zh', '中文']];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stacked = matchMedia('(max-width: 800px) and (max-aspect-ratio: 130/100), (max-aspect-ratio: 4/5)');
const root = document.documentElement, $ = (id) => document.getElementById(id);
const main = $('main'), canvas = $('scene'), sky = $('sky'), labels = $('labels'), header = $('top'), foot = $('foot');
const link = ([href, label]) => `<a href="${href}">${label}</a>`;
const langs = `<nav class="langs" aria-label="Language">${LANGS.map(([href, lang, label]) => `<a href="${href}" lang="${lang}" hreflang="${lang}">${label}</a>`).join('')}</nav>`;

header.innerHTML = `
  <a class="logo" href="./">${esc(facility.name)}</a>
  <nav class="mainnav" aria-label="メインメニュー">${NAV.slice(0, 4).map(link).join('')}</nav>
  <button class="menu-btn" type="button" aria-haspopup="dialog"><span>メニュー</span></button>`;
$('dock').innerHTML = `${[NAV[0], ['floor.html', 'フロア'], NAV[3]].map(link).join('')}<button type="button" aria-haspopup="dialog">メニュー</button>`;
foot.innerHTML = `
  <p class="foot-name">${esc(facility.name)}</p>
  <div class="foot-info"><p>〒${esc(facility.zip)}　${esc(facility.address)}</p>
  <p><a href="tel:${esc(facility.tel.replaceAll('-', ''))}">${esc(facility.tel)}</a>(受付 ${esc(facility.telHours)})<br><a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a></p>
  <p>運営　${esc(facility.operator.name)}</p></div>
  <nav class="foot-nav" aria-label="フッターメニュー">${NAV.map(link).join('')}</nav>
  <p class="foot-note only-gl">建物の形と色は現地の映像をもとにした目安です。海や富士山、水門との位置関係、まわりの建物、船、夜の灯り、店先ののれんはデザイン案の演出です。</p>
  <div class="foot-end">${langs}<p><a href="../credits.html">写真について</a><a href="../demo/">デジタル構想のデモ</a><a href="../">デザイン案の一覧</a></p><p>© ${esc(facility.name)}</p></div>`;
document.body.insertAdjacentHTML('beforeend', `
  <dialog class="menu" aria-label="メニュー"><form method="dialog"><button>閉じる</button></form>
    <ul>${[['./', 'トップ'], ...NAV].map((n) => `<li>${link(n)}</li>`).join('')}</ul>
    <div class="menu-end"><a href="../demo/tour/">3D で館内を見る</a>${langs}</div></dialog>`);
const menu = document.querySelector('dialog.menu');
for (const b of document.querySelectorAll('.menu-btn, #dock button')) b.addEventListener('click', () => { menu.showModal(); menu.scrollTop = 0; });
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.close(); });

let tags = [], baseHot = null;
let world = null, made = null, page = null, V = null, steps = [], copies = [], anchors = [], narrow = false, turn = 0, title = null, sheet = null, dock = 0, level = null, offered = false;
const viewNamed = (name) => { const [, set, i] = /^(noren|front)(\d+)$/.exec(name) ?? []; return set ? V[set][i] : V[name]; };
function noWorld() {
  mark();
  world = null;
  tags = [];
  root.classList.replace('gl', 'nogl') || root.classList.add('nogl');
  canvas.hidden = labels.hidden = true;
  sky.removeAttribute('style');
  settle();
  onScroll();
}
function backWorld() {
  mark();
  world = made;
  root.classList.replace('nogl', 'gl');
  canvas.hidden = labels.hidden = false;
  settle();
  offered = false;
  world.resize(); enter(false); world.floor(level); world.turn(turn);
  onScroll();
}

function measure() {
  narrow = stacked.matches;
  V = views(narrow, shops.map((s) => s.id));
  if (narrow && innerHeight < 700) V.floor.sy -= 0.03;
  const tight = narrow || innerHeight < 480 ? 0 : clamp((1240 - innerWidth) / 216);
  V.open.pos = V.open.pos.map((p, i) => lerp(p, V.open.look[i] + (p - V.open.look[i]) * 1.3, tight)); if (!narrow) V.open.sx = lerp(V.open.sx, 0.235, tight);
  title = $('title'); sheet = main.querySelector('.sheet');
  steps = [...main.querySelectorAll('.step')];
  copies = steps.slice(1).map((el) => { const c = el.firstElementChild; return { el, c, h: c.offsetHeight, x: parseFloat(getComputedStyle(c).bottom) || 0 }; });
  const H = innerHeight; half = H / 2; dock = $('dock').offsetHeight;
  const low = (k) => { const n = Math.min(k, title.children.length - 1); return (steps[0].offsetTop + title.offsetTop + title.children[n].offsetTop + title.children[n].offsetHeight) / canvas.clientHeight; };
  if (title) V.hero.sy = Math.min(0, ...(stacked.matches ? [0.4 - low(2)] : [0.345 - low(1), 0.44 - low(2)]));
  if (title && !narrow) { const far = Math.max(1, 1.6 / (innerWidth / H)); V.hero.pos = V.hero.pos.map((p, i) => V.hero.look[i] + (p - V.hero.look[i]) * (i === 1 ? 1 : far)); }
  if (narrow && H < 620) for (const [set, up] of [[V.noren, 0.08], [V.front, 0.04]]) for (const v of set) { v.fov += 12; v.sy += up; }
  if (!narrow && H < 480) for (const v of Object.values(V).flat()) v.sx *= 1.5;
  anchors = stacked.matches && !root.classList.contains('nogl') ? steps.map((el, i) => {
    if (!i) return [0, H * 0.54];
    const { h, x } = copies[i - 1], from = el.offsetTop + Math.min(h + x * 2, H * 0.56) - H / 2;
    return [from, Math.max(from, el.offsetTop + el.offsetHeight - H / 2)];
  }) : steps.map((el, i) => { const c = el.offsetTop + el.offsetHeight / 2, more = Math.max(el.offsetHeight - H, 0) / 2; return i ? [c - more - H * 0.14, c + more + H * 0.12] : [0, H * 0.54]; });
  let top = 0;
  knots = [0, ...anchors.flat().slice(1), root.scrollHeight - half].map((y) => (top = Math.max(top, y)));
}
let knots = [], spot = null, put = NaN;
function mark() {
  if (!page.home) spot = null;
  else if (innerWidth === lastW && scrollY !== put) { spot = spotOf(scrollY + half, knots); put = scrollY; }
}
function settle() {
  measure();
  if (spot === null) return;
  const y = yOf(spot, knots) - half;
  if (Math.abs(y - scrollY) > 1) scrollTo({ top: y, behavior: 'instant' });
  eased = put = scrollY;
}
let eased = 0, half = 0;
function camera(dt = 0) {
  if (!page.home) return current();
  eased = reduced.matches || Math.abs(scrollY - eased) < 0.5 ? scrollY : eased + (scrollY - eased) * (1 - Math.exp(-dt * 8.5));
  return { ...current(eased), track: true };
}
function current(top = scrollY) {
  if (!page.home) return viewNamed(page.view);
  const y = top + half, { i, f } = locate(y, anchors), stops = [viewNamed(steps[i].dataset.view)].flat();
  if (!f) { const p = clamp((y - anchors[i][0]) / (anchors[i][1] - anchors[i][0] || 1)); return reduced.matches ? stops[Math.round(p * (stops.length - 1))] : walk(stops, p); }
  const a = stops.at(-1), b = [viewNamed(steps[i + 1].dataset.view)].flat()[0];
  if (reduced.matches) return f < 0.5 ? a : b;
  return mixView(a, b, f);
}

function onScroll() {
  mark();
  const H = innerHeight, y = scrollY, head = header.getBoundingClientRect(), line = head.top + head.height / 2;
  const footTop = foot.getBoundingClientRect().top, over = sheet ? sheet.offsetTop - y : footTop;
  world?.cover((sheet ? sheet.getBoundingClientRect().top : footTop) <= 0);
  root.dataset.tone = footTop < line ? 'foot' : over < head.bottom - 14 ? 'sheet' : 'light';
  const shade = !world ? 1 : page.home ? (stacked.matches ? smooth(0.08, 0.36, y / H) : smooth(0.3, 0.75, y / H)) : narrow && !page.floor ? 0.9 : current().shade;
  if (root.dataset.tone === 'light' && shade < 0.2 && current().tod < 1.5) root.dataset.tone = 'ink';
  root.style.setProperty('--shade', shade.toFixed(2));
  root.style.setProperty('--flip', world && page.home && !stacked.matches ? smooth(0.04, 0.14, -current().sx).toFixed(2) : 0);
  const trim = (el, px) => { el.classList.toggle('cut', px > -36); el.style.setProperty('--cut', `${Math.round(px)}px`); };
  const cut = (el) => trim(el, head.bottom - el.getBoundingClientRect().top);
  if (!page.home) {
    main.querySelectorAll('.stage-copy, .floor-bar').forEach(cut);
    if (page.floor) root.style.setProperty('--low', '134%');
    else root.style.setProperty('--low', `${clamp(116 - (main.querySelector('.stage-copy').getBoundingClientRect().top / H) * 100, 62, 116).toFixed(0)}%`);
    return;
  }
  const sink = world && !reduced.matches;
  title.style.transform = sink ? `translate3d(0, ${(Math.min(y, H) * 1.16).toFixed(1)}px, 0)` : '';
  title.style.opacity = sink ? 1 - smooth(0.42, 0.72, y / H) : '';
  title.nextElementSibling.style.setProperty('--foot', sink ? 1 - smooth(0.06, 0.3, y / H) : 1);
  for (const el of [title, ...title.nextElementSibling.children]) if (sink) el.classList.remove('cut'); else cut(el);
  let low = 62, near = null;
  if (world && stacked.matches) {
    low = 50;
    for (const { el, c, h, x } of copies) {
      const r = c.getBoundingClientRect(), pin = H - x;
      const last = el.classList.contains('last'), from = last ? head.bottom : Math.max(head.bottom, pin - h - 36), edge = last ? from : from + (Math.max(from, H * 0.5) - from) * smooth(0, 0.3, (pin - r.bottom) / H);
      c.style.opacity = '';
      trim(c, edge - r.top);
      const on = r.bottom > edge + 12 && r.top < H;
      c.style.pointerEvents = on ? '' : 'none';
      if (on) low = Math.max(low, Math.min(116, 114 - (Math.max(r.top, edge) / H) * 100));
      if (on && r.top < H * 0.8) near = el.dataset.view;
    }
  } else for (const { el, c } of copies) {
    const r = el.getBoundingClientRect(), off = Math.max(0, Math.abs(r.top + r.height / 2 - H / 2) - Math.max(0, r.height - H) / 2);
    const show = world ? 1 - smooth(0.3, 0.56, off / H) : 1;
    if (show > 0.5) { near = el.dataset.view; low = clamp(112 - (c.getBoundingClientRect().top / H) * 100, 62, 112); }
    c.style.opacity = show.toFixed(3);
    c.style.pointerEvents = '';
    cut(c);
  }
  root.style.setProperty('--low', `${low.toFixed(0)}%`);
  if (world && (near === 'tenant') !== offered) { offered = near === 'tenant'; world.highlight(offered ? plan.units.filter((u) => u.kind === 'vacant').map((u) => `${u.wing}/${u.label}`) : null); }
}

const isClosed = (s) => ['paused', 'closed'].includes(live(s).status);
function makeLabels() {
  labels.innerHTML = '';
  labels.style.visibility = 'hidden';
  tags = !world || !main.querySelector('.labels') ? [] : world.units.filter((u) => u.anchor).map((u) => {
    if (!u.hot) { const el = document.createElement('span'); el.textContent = u.label; labels.append(el); return { u, el, plain: true }; }
    const el = document.createElement('a'), name = u.shop ? u.shop.name : u.label;
    el.href = u.shop ? `shop.html?id=${encodeURIComponent(u.shop.id)}` : 'tenant.html';
    el.innerHTML = `${u.shop ? `<b>${shops.indexOf(u.shop) + 1}</b>` : ''}<span>${esc(name)}<small>${!u.shop ? '空き区画' : isClosed(u.shop) ? esc(live(u.shop).label) : ''}</small></span>`;
    el.className = u.shop ? '' : 'vacant';
    el.tabIndex = -1;
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') world?.highlight([u.id]); });
    el.addEventListener('pointerleave', () => world?.highlight(baseHot));
    labels.append(el);
    return { u, el };
  });
}
function placeLabels() {
  if (!tags.length) return;
  const area = main.querySelector('.labels'), r = area.getBoundingClientRect(), H = innerHeight;
  const text = area.firstElementChild.getBoundingClientRect(), top = header.getBoundingClientRect().bottom;
  const near = page.floor ? 1 - smooth(0.1, 0.3, -r.top / H) : stacked.matches ? 1 : 1 - smooth(0.2, 0.42, (Math.abs(r.top + r.height / 2 - H / 2) - Math.max(0, r.height - H * 1.25) / 2) / H);
  const clear = page.floor || !stacked.matches ? 1 : smooth(0.34, 0.46, text.top / H);
  const show = near * clear * smooth(0.8, 0.98, world.view.lift);
  labels.style.opacity = show.toFixed(2);
  labels.style.visibility = show < 0.05 ? 'hidden' : 'visible';
  if (show < 0.05) return;
  const onText = (x, y, w, h) => !page.floor && x + w / 2 > text.left - 8 && x - w / 2 < text.right + 8 && y + h / 2 > text.top - 10 && (stacked.matches || y - h / 2 < text.bottom + 8);
  const placed = [], copy = page.floor && main.querySelector('.stage-copy'), box = copy && copy.getBoundingClientRect();
  const lead = copy && { top: box.top, bottom: box.bottom, right: Math.max(...[...copy.children].map((el) => el.getBoundingClientRect().right)) };
  const floorBar = page.floor && main.querySelector('.floor-bar'), low = floorBar ? floorBar.getBoundingClientRect().top - 4 : Infinity;
  for (const { u, el, at, plain } of tags.map((t) => ({ ...t, at: world.spot(t.u) })).sort((a, b) => (a.plain ? 1 : 0) - (b.plain ? 1 : 0) || (a.at?.[1] ?? 0) - (b.at?.[1] ?? 0))) {
    el.hidden = !at || (level && u.floor !== level);
    if (el.hidden) continue;
    let [x, y] = at;
    const w = (el.w ??= el.offsetWidth), h = (el.h ??= el.offsetHeight);
    x = clamp(x, w / 2 + 6, innerWidth - w / 2 - 6);
    if (lead && x - w / 2 < lead.right && y - h / 2 < lead.bottom + 4 && y > lead.top) y = lead.bottom + 4 + h / 2;
    if (!stacked.matches && !plain && onText(x, y, w, h)) x = Math.min(text.right + 9 + w / 2, innerWidth - w / 2 - 6);
    if (!plain && y - h / 2 < top && y > top - h) y = top + h / 2 + 1;
    if (y - h / 2 < top || onText(x, y, w, h)) { el.hidden = true; continue; }
    const hits = (p) => Math.abs(p.x - x) < (p.w + w) / 2 + 4 && Math.abs(p.y - y) < (p.h + h) / 2 + 2;
    if (plain && placed.some(hits)) { el.hidden = true; continue; }
    for (let p; (p = placed.find(hits));) y = p.y + (p.h + h) / 2 + 2.5;
    if (onText(x, y, w, h) || (plain && y + h / 2 > low)) { el.hidden = true; continue; }
    placed.push({ x, y, w, h });
    el.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px)`;
  }
}

function setupFloor() {
  const bar = main.querySelector('.floor-bar'), turner = $('turner');
  if (!bar) return;
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    bar.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    level = b.dataset.v ? Number(b.dataset.v) : null;
    world?.floor(level);
  });
  let from = null;
  turner.addEventListener('pointerdown', (e) => { from = [e.clientX, turn]; turner.setPointerCapture(e.pointerId); });
  turner.addEventListener('pointermove', (e) => { if (!from) return; turn = clamp(from[1] - (e.clientX - from[0]) * 0.005, -2.4, 2.4); world?.turn(turn); });
  for (const n of ['pointerup', 'pointercancel']) turner.addEventListener(n, () => { from = null; });
}

function enter(fly) {
  if (!world) return;
  eased = scrollY;
  world.follow(camera, fly);
  const shop = page.floor && new URLSearchParams(location.search).get('shop');
  baseHot = shop ? [shop] : page.hot ?? null;
  world.highlight(baseHot);
  syncShops();
}
function syncShops() {
  if (!world) return;
  world.lights((s) => !isClosed(s));
  makeLabels();
}
onDemoChange(syncShops); onTime(syncShops);
let moving = false, shown = '';
const keyOf = (u) => u.pathname + u.search;
const SECTION = { 'shop.html': 'shops.html', 'article.html': 'news.html' };
function show(url, first, at) {
  shown = keyOf(url);
  page = pageOf(url);
  document.title = page.title;
  main.innerHTML = page.html;
  root.classList.toggle('is-home', Boolean(page.home));
  const file = (u) => u.pathname.split('/').pop() || 'index.html', me = SECTION[file(url)] ?? file(url);
  document.querySelectorAll('#top a, #dock a, #foot a, .menu a').forEach((a) => { const u = new URL(a.href); if (isPage(u) && file(u) === me) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  setRefresh(null);
  turn = 0; level = null; offered = false;
  page.ready?.(setRefresh);
  scrollTo({ top: at?.y ?? 0, behavior: 'instant' });
  spot = page.home ? at?.spot ?? null : null; put = spot === null ? NaN : scrollY;
  settle();
  enter(!first);
  setupFloor();
  onScroll();
  if (!first) main.querySelector('h1')?.focus({ preventScroll: true });
}
let trip = 0;
async function go(url, at) {
  const id = ++trip;
  moving = true;
  menu.close();
  if (!reduced.matches) {
    root.classList.add('leaving');
    await new Promise((r) => setTimeout(r, 260));
    if (id !== trip) return;
  }
  show(url, false, at);
  root.classList.add('arriving');
  root.classList.remove('leaving');
  main.getBoundingClientRect();
  root.classList.remove('arriving');
  moving = false;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const url = new URL(a.href);
  if (a.matches('.skip')) { e.preventDefault(); main.tabIndex = -1; main.focus({ preventScroll: true }); main.scrollIntoView({ behavior: 'instant' }); return; }
  if (!isPage(url) || url.hash) return;
  e.preventDefault();
  if (url.pathname + url.search === location.pathname + location.search) { scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' }); return; }
  saveY();
  history.pushState({ y: 0 }, '', url);
  go(url);
});
history.scrollRestoration = 'manual';
addEventListener('popstate', (e) => { const url = new URL(location.href); if (isPage(url) && (moving || keyOf(url) !== shown)) go(url, e.state); });
addEventListener('pagehide', () => saveY());

main.addEventListener('focusin', (e) => {
  const step = e.target.closest('.step:not(.hero)');
  if (!step || !e.target.matches(':focus-visible')) return;
  step.scrollIntoView({ block: stacked.matches ? 'end' : 'center' });
  const r = e.target.getBoundingClientRect();
  if (r.top < header.offsetHeight + 40) e.target.scrollIntoView({ block: 'center' });
  else if (r.bottom > innerHeight - dock - 24) scrollBy(0, r.bottom - innerHeight + dock + 48);
});
main.addEventListener('transitionend', (e) => { if (e.target.matches('.sheet')) onScroll(); });

let ticking = false, saving = 0;
const saveY = () => { if (moving) return; mark(); history.replaceState({ y: scrollY, spot }, ''); };
addEventListener('scroll', () => { world?.wake(); clearTimeout(saving); saving = setTimeout(saveY, 200); if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }, { passive: true });
let lastW = innerWidth, lastH = sky.clientHeight;
addEventListener('resize', () => {
  if (innerWidth === lastW && sky.clientHeight === lastH) return;
  lastW = innerWidth; lastH = sky.clientHeight;
  settle(); world?.resize(); makeLabels(); onScroll();
});

show(new URL(location.href), true, history.state);
document.fonts.ready.then(() => { mark(); settle(); onScroll(); world?.wake(); });
try {
  const { createWorld } = await import('./world/world.js');
  world = made = createWorld({ canvas, sky, plan, shops, photo, onFrame: placeLabels, onLost: noWorld, onBack: backWorld });
} catch (e) { console.warn(e); }
if (world) { root.classList.add('gl'); enter(false); onScroll(); } else noWorld();
window.__world = world;
