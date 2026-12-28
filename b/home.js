import { facility, shops, news, tenant } from '../data.js';
import { esc, live, todayText, dateText, wingName, hoursText, photo } from '../shared.js';
import { onDemoChange } from '../demo-state.js';
import { mountChrome, reveal, img, statusHtml, jstClock, everyMinute, vtName, placeShort, planHtml, units, siteRatio, shopNo, jstMinutes, toMin, PHOTO_NOTE } from './site.js';
import { mountNight } from './night.js';
import { bend, ready, rise, stop, wet } from './tide.js';

mountChrome();
const $ = (id) => document.getElementById(id);
mountNight(document.querySelector('.hero-media'), 'hero', { day: true });

$('hero-title').innerHTML = ['沼津港', facility.name].map((t, i) => `<span class="ln"><span style="--i:${i}">${esc(t)}</span></span>`).join('');
$('hero-lead').textContent = '海鮮丼とプリンは西館へ。壺焼き芋は本館へ。';

const clock = $('clock');
const tickClock = () => { clock.textContent = jstClock(); };
tickClock();
setTimeout(() => { tickClock(); setInterval(tickClock, 1000); }, 1000 - (Date.now() % 1000) + 10);

function renderNow() {
  const now = new Date();
  $('now-date').textContent = todayText(now);
  const n = shops.filter((s) => live(s, now).status === 'open').length;
  const el = $('now-open');
  el.classList.toggle('none', n === 0);
  el.innerHTML = n
    ? `<span class="st-dot" aria-hidden="true"></span>いま <b>${n}</b>店舗が営業中`
    : '<span class="st-dot" aria-hidden="true"></span>ただいま営業中の店舗はありません';
  const go = $('now-go');
  go.href = n ? 'shops.html?open=1' : 'shops.html';
  go.textContent = n ? '営業中の店舗を見る' : 'すべての店舗を見る';
}

const latest = news[0];
$('notice').innerHTML = `<a href="article.html?id=${encodeURIComponent(latest.id)}">
  <span class="notice-label">お知らせ</span>
  <span class="notice-body"><time class="notice-date" datetime="${esc(latest.date)}">${esc(dateText(latest.date))}</time><span class="notice-title">${esc(latest.title)}</span></span>
  <span class="notice-arrow arw" aria-hidden="true"></span></a>`;

$('about-text').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
$('about-photo').innerHTML = img('port', '沼津港の風景');

const wingText = (id) => facility.wings.find((w) => w.id === id).text;
const shopsIn = (wing) => shops.filter((s) => s.wing === wing);
const SCENES = [
  { f: 'w1', wing: 'west', floor: 1, num: '1F', text: wingText('west'), photo: 'don', shops: shopsIn('west') },
  { f: 'm', wing: 'main', floor: 1, num: '1F・2F', text: wingText('main'), photo: 'yakiimo', shops: shopsIn('main') },
  { f: 'w2', wing: 'west', floor: 2, num: '2F', text: `${tenant.lead}${tenant.pending}`, photo: 'sea', shops: [] },
];
$('story-rail').innerHTML = SCENES.map((c, i) =>
  `<span class="${i ? '' : 'on'}" data-f="${c.f}">${esc(wingName(c.wing))}<b class="serif">${c.num}</b></span>`).join('');
const sceneShop = (s) => `<li><a href="shop.html?id=${encodeURIComponent(s.id)}"><b class="serif no">${shopNo(s.id)}</b>${esc(s.name)}${s.paused ? '<span class="cat">休業中</span>' : ''}</a></li>`;
const vacantItems = (c) => units.filter((u) => u.wing === c.wing && u.floor === c.floor && u.kind === 'vacant')
  .map((u) => `<li><span class="vac">${esc(u.label)}<span class="cat">空き区画</span></span></li>`).join('') + '<li><a class="go" href="tenant.html">出店のご案内</a></li>';
$('story-scenes').innerHTML = SCENES.map((c, i) => `
  <article class="story-floor${i ? '' : ' on up'}" data-f="${c.f}" aria-labelledby="sf-${c.f}">
    <div class="ph">${img(c.photo, '', { lazy: i > 0 })}<p class="story-note">${PHOTO_NOTE}</p></div>
    <div class="wrap story-copy">
      <div class="story-head">
        <h3 id="sf-${c.f}"><span class="story-num">${c.num}</span><span class="story-name">${esc(wingName(c.wing))}</span></h3>
        <p class="story-text">${esc(c.text)}</p>
      </div>
      <div class="story-map plan num-only" style="--ratio:${siteRatio}" aria-hidden="true">${planHtml(c.floor, { focus: c.wing })}</div>
      <ul class="story-shops">${c.shops.length ? c.shops.map(sceneShop).join('') : vacantItems(c)}</ul>
    </div>
  </article>`).join('');
$('story-steps').innerHTML = SCENES.map((c) => `<div class="story-step" data-f="${c.f}"></div>`).join('');

const arts = [...document.querySelectorAll('.story-floor')];
const phs = arts.map((el) => el.querySelector('.ph'));
let cur = 0;
let flow = null;
const setUp = () => arts.forEach((el, i) => el.classList.toggle('up', i <= cur));
async function flood(from, to) {
  const lo = Math.min(from, to), hi = Math.max(from, to), dir = to > from ? 1 : -1;
  if (flow && flow.lo === lo && flow.hi === hi) { flow.dir = dir; if (flow.j) flow.j.dir = dir; return; }
  const old = flow; flow = null; stop(old?.j);
  const me = flow = { lo, hi, dir, j: null };
  arts.forEach((el, i) => el.classList.toggle('up', i <= hi));
  const j = await rise(phs[hi], { from: phs[lo], dir, time: 1.7, onEnd: () => { if (flow === me) { flow = null; setUp(); } } });
  if (flow !== me) stop(j); else if (j) { me.j = j; j.dir = me.dir; }
}
const setFloor = (f) => {
  document.querySelectorAll('.story [data-f]').forEach((el) => el.classList.toggle('on', el.dataset.f === f));
  const k = SCENES.findIndex((c) => c.f === f);
  if (k === cur) return;
  const from = cur;
  cur = k;
  if (wet() && $('story-steps').offsetHeight) flood(from, k); else setUp();
};
if ('IntersectionObserver' in window) {
  const stepIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setFloor(e.target.dataset.f); });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('.story-step').forEach((el) => stepIo.observe(el));
  const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); phs.forEach(ready); } }, { rootMargin: '800px 0px' });
  near.observe(document.querySelector('.story'));
}
$('story-scenes').addEventListener('focusin', (e) => {
  const art = e.target.closest('.story-floor');
  if (!art || art.classList.contains('on')) return;
  setFloor(art.dataset.f);
  requestAnimationFrame(() => document.querySelector(`.story-step[data-f="${art.dataset.f}"]`).scrollIntoView({ block: 'center', behavior: 'instant' }));
});

const timed = shops.filter((s) => !s.paused);
const H0 = Math.floor(Math.min(...timed.map((s) => toMin(s.open))) / 60) - 1;
const H1 = Math.ceil(Math.max(...timed.map((s) => toMin(s.close))) / 60) + 1;
const at = (min) => (min / 60 - H0) / (H1 - H0);
function renderHours() {
  const now = new Date();
  const n = at(jstMinutes(now));
  $('hours').innerHTML = `
    <div class="tt-scale" aria-hidden="true">${Array.from({ length: H1 - H0 + 1 }, (_, i) => `<span${Math.abs(at((H0 + i) * 60) - n) * (H1 - H0) < .9 ? ' class="near"' : ''} style="left:${(i / (H1 - H0)) * 100}%">${H0 + i}</span>`).join('')}</div>
    <ul class="tt-list" style="--cols:${H1 - H0}">${shops.map((s) => {
      const { status } = live(s, now);
      return `<li class="tt-row is-${status}">
        <a class="tt-name" href="shop.html?id=${encodeURIComponent(s.id)}">${esc(s.name)}</a>
        <div class="tt-band" aria-hidden="true">${s.paused ? '' : `<i style="left:${at(toMin(s.open)) * 100}%;right:${(1 - at(toMin(s.close))) * 100}%"></i>`}${n >= 0 && n <= 1 ? `<u style="left:${n * 100}%"></u>` : ''}</div>
        <p class="tt-time">${s.paused ? '' : `<span class="serif">${esc(hoursText(s))}</span>`}${statusHtml(s, now)}</p>
      </li>`;
    }).join('')}</ul>
    ${n >= 0 && n <= 1 ? `<div class="tt-now" aria-hidden="true"><i style="left:${n * 100}%"><b>${jstClock(now).slice(0, 5)}</b></i></div>` : ''}`;
}
$('hours-note').textContent = facility.hoursNote;

const rail = $('rail');
rail.innerHTML = shops.map((s) => `
    <li><a class="card${s.paused ? ' is-paused' : ''}" href="shop.html?id=${encodeURIComponent(s.id)}" draggable="false">
      <div class="ph rv">${img(s.photo, s.name, { vt: vtName('shop', s.id), w: 800, h: 1000, note: s.category })}</div>
      <div class="card-meta"><span class="f">${esc(placeShort(s))}</span><span>${esc(s.category)}</span></div>
      <p class="card-name">${esc(s.name)}</p>
      <p class="card-lead">${esc(s.lead)}</p>
      <span data-st="${esc(s.id)}"></span>
    </a></li>`).join('') +
    '<li><a class="rail-end" href="shops.html"><b>すべての店舗</b><span class="go" aria-hidden="true">一覧へ</span></a></li>';
function renderRail() {
  const now = new Date();
  shops.forEach((s) => { rail.querySelector(`[data-st="${CSS.escape(s.id)}"]`).innerHTML = statusHtml(s, now); });
}

const [prevBtn, nextBtn] = document.querySelectorAll('.rail-ctrl button');
let endIo;
function watchEnds() {
  endIo?.disconnect();
  if (!('IntersectionObserver' in window)) return;
  endIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const btn = e.target === rail.firstElementChild ? prevBtn : nextBtn;
      btn.disabled = e.intersectionRatio > .95;
    });
  }, { root: rail, threshold: [0, .95, 1] });
  endIo.observe(rail.firstElementChild);
  endIo.observe(rail.lastElementChild);
}
watchEnds();
bend(rail);
const step = () => rail.children[1].offsetLeft - rail.children[0].offsetLeft;
document.querySelectorAll('.rail-ctrl button').forEach((b) =>
  b.addEventListener('click', () => rail.scrollBy({ left: step() * Number(b.dataset.dir), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })));

let drag = null;
let justDragged = false;
rail.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  drag = { x: e.clientX, left: rail.scrollLeft, moved: false };
});
rail.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; rail.classList.add('dragging'); rail.setPointerCapture(e.pointerId); }
  if (drag.moved) rail.scrollLeft = drag.left - dx;
});
const endDrag = () => {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  if (!moved) return;
  justDragged = true;
  setTimeout(() => { justDragged = false; }, 0);
  const left = rail.scrollLeft;
  rail.classList.remove('dragging');
  rail.scrollLeft = left;
  const w = step();
  rail.scrollTo({ left: Math.round(left / w) * w, behavior: 'smooth' });
};
rail.addEventListener('pointerup', endDrag);
rail.addEventListener('pointercancel', endDrag);
rail.addEventListener('click', (e) => { if (justDragged) e.preventDefault(); }, true);
rail.addEventListener('keydown', (e) => {
  if (e.target !== rail) return;
  if (e.key === 'Home') { rail.scrollTo({ left: 0 }); e.preventDefault(); }
  if (e.key === 'End') { rail.scrollTo({ left: rail.scrollWidth }); e.preventDefault(); }
});

$('tour-photo').innerHTML = `<img class="hero-img" src="${photo('gate')}" alt="沼津港の大型展望水門 びゅうお" width="1280" height="853" loading="lazy" decoding="async">`;
const tourIo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tourIo.disconnect(); mountNight($('tour-photo'), 'gate'); } }, { rootMargin: '-15% 0px' });
tourIo.observe($('tour-photo'));
$('access-area').textContent = `〒${facility.zip} ${facility.address}`;
$('access-addr').innerHTML = `${esc(facility.parking)}<br><a href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Google マップで開く</a>`;
$('access-list').innerHTML = facility.access.map((a) =>
  `<li><span class="by">${esc(a.by)}</span><span>${esc(a.text)}</span>${a.note ? `<span class="note">${esc(a.note)}</span>` : ''}</li>`).join('');

renderNow();
renderRail();
renderHours();
rail.querySelectorAll('.ph.rv').forEach((ph) => { if (ph.getBoundingClientRect().left > innerWidth - 24) ph.classList.remove('rv'); });
reveal();
const refresh = () => {
  renderNow();
  renderRail();
  const href = $('hours').contains(document.activeElement) ? document.activeElement.getAttribute('href') : null;
  renderHours();
  if (href) $('hours').querySelector(`a[href="${CSS.escape(href)}"]`)?.focus({ preventScroll: true });
};
everyMinute(refresh);
onDemoChange(refresh);
