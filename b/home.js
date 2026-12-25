import { facility, shops, news, tenant } from '../data.js';
import { esc, live, todayText, dateText, wingName, hoursText } from '../shared.js';
import { onDemoChange } from '../demo-state.js';
import { mountChrome, reveal, img, statusHtml, jstClock, everyMinute, vtName, placeShort, planHtml, units, siteRatio, shopNo, jstMinutes, toMin, PHOTO_NOTE } from './site.js';

mountChrome();
const $ = (id) => document.getElementById(id);

// 첫 화면: 제목은 쉼표 뒤에서 줄을 나눠 한 줄씩 올라오게 한다
$('hero-area').textContent = facility.area;
$('hero-title').innerHTML = facility.copy.split(/(?<=、)/).map((t, i) => `<span class="ln"><span style="--i:${i}">${esc(t)}</span></span>`).join('');
$('hero-lead').textContent = facility.lead;

const clock = $('clock');
const tickClock = () => { clock.textContent = jstClock(); };
tickClock();
// 초가 바뀌는 순간에 맞춰 돈다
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
  // 영업 중인 점포가 없을 때 빈 목록으로 보내지 않는다
  const go = $('now-go');
  go.href = n ? 'shops.html?open=1' : 'shops.html';
  go.textContent = n ? '営業中の店舗を見る' : 'すべての店舗を見る';
}

// 가장 새 공지 한 건
const latest = news[0];
$('notice').innerHTML = `<a href="article.html?id=${encodeURIComponent(latest.id)}">
  <span class="notice-label">お知らせ</span>
  <span class="notice-body"><time class="notice-date" datetime="${esc(latest.date)}">${esc(dateText(latest.date))}</time><span class="notice-title">${esc(latest.title)}</span></span>
  <span class="notice-arrow" aria-hidden="true">→</span></a>`;

$('about-text').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
$('about-photo').innerHTML = img('port', '沼津港の風景');

// 館内 이야기: 西館 1階 → 本館 → 西館 2階(출점 모집) 순서로 건물 안을 걷듯이 보여 준다.
// 장면마다 같은 자리에 평면도를 겹쳐 두어, 장면이 바뀌면 불이 켜진 건물만 옮겨 가는 것처럼 보인다.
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
  <article class="story-floor${i ? '' : ' on'}" data-f="${c.f}" aria-labelledby="sf-${c.f}">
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

// 화면 가운데를 지나는 단계의 층을 보여 준다(스크롤 이벤트에서 위치를 읽지 않는다)
const setFloor = (f) => {
  document.querySelectorAll('.story [data-f]').forEach((el) => el.classList.toggle('on', el.dataset.f === f));
};
if ('IntersectionObserver' in window) {
  const stepIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setFloor(e.target.dataset.f); });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('.story-step').forEach((el) => stepIo.observe(el));
}
// 키보드로 다른 장면의 링크에 들어오면 그 장면을 보여 준다
$('story-scenes').addEventListener('focusin', (e) => {
  const art = e.target.closest('.story-floor');
  // 이미 보이는 층이면(마우스로 누른 경우 등) 스크롤을 움직이지 않는다
  if (!art || art.classList.contains('on')) return;
  setFloor(art.dataset.f);
  // 스크롤 위치도 그 층의 단계로 옮겨, 화면 가운데 선 기준의 층 판정과 어긋나지 않게 한다
  // 브라우저도 포커스 직후에 스스로 스크롤하므로, 그 뒤(다음 프레임)에 옮긴다
  requestAnimationFrame(() => document.querySelector(`.story-step[data-f="${art.dataset.f}"]`).scrollIntoView({ block: 'center', behavior: 'instant' }));
});

// 하루 띠: 모든 점포의 영업시간을 한 눈금에 겹쳐 본다. 눈금은 가장 이른 개점 1시간 전부터 가장 늦은 폐점 1시간 뒤까지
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
        <div class="tt-band" aria-hidden="true">${s.paused ? '' : `<i style="left:${at(toMin(s.open)) * 100}%;right:${(1 - at(toMin(s.close))) * 100}%"></i>`}</div>
        <p class="tt-time">${s.paused ? '' : `<span class="serif">${esc(hoursText(s))}</span>`}${statusHtml(s, now)}</p>
      </li>`;
    }).join('')}</ul>
    ${n >= 0 && n <= 1 ? `<div class="tt-now" aria-hidden="true"><i style="left:${n * 100}%"><b>${jstClock(now).slice(0, 5)}</b></i></div>` : ''}`;
}
$('hours-note').textContent = facility.hoursNote;

// 점포 레일
const rail = $('rail');
rail.innerHTML = shops.map((s) => `
    <li><a class="card${s.paused ? ' is-paused' : ''}" href="shop.html?id=${encodeURIComponent(s.id)}" draggable="false">
      <div class="ph">${img(s.photo, s.name, { vt: vtName('shop', s.id), w: 800, h: 1000, note: s.category })}</div>
      <div class="card-meta"><span class="f">${esc(placeShort(s))}</span><span>${esc(s.category)}</span></div>
      <p class="card-name">${esc(s.name)}</p>
      <p class="card-lead">${esc(s.lead)}</p>
      <span data-st="${esc(s.id)}"></span>
    </a></li>`).join('') +
    '<li><a class="rail-end" href="shops.html"><b>すべての店舗</b><span class="go" aria-hidden="true">一覧へ</span></a></li>';
// 영업 상태만 다시 그린다(레일 전체를 다시 그리면 넘긴 위치와 포커스가 흔들린다)
function renderRail() {
  const now = new Date();
  shops.forEach((s) => { rail.querySelector(`[data-st="${CSS.escape(s.id)}"]`).innerHTML = statusHtml(s, now); });
}

// 처음·마지막 칸이 보이는지로 좌우 버튼을 켜고 끈다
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
const step = () => rail.children[1].offsetLeft - rail.children[0].offsetLeft;
document.querySelectorAll('.rail-ctrl button').forEach((b) =>
  b.addEventListener('click', () => rail.scrollBy({ left: step() * Number(b.dataset.dir), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })));

// 마우스로 끌어서 넘긴다(손가락은 브라우저의 기본 가로 스크롤에 맡긴다)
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
  // 끌기를 끝낸 자리에서 가장 가까운 칸으로 맞춘다
  const left = rail.scrollLeft;
  rail.classList.remove('dragging');
  rail.scrollLeft = left;
  const w = step();
  rail.scrollTo({ left: Math.round(left / w) * w, behavior: 'smooth' });
};
rail.addEventListener('pointerup', endDrag);
rail.addEventListener('pointercancel', endDrag);
// 끌기 직후의 클릭이 링크로 넘어가지 않게 한다
rail.addEventListener('click', (e) => { if (justDragged) e.preventDefault(); }, true);
rail.addEventListener('keydown', (e) => {
  if (e.target !== rail) return;
  if (e.key === 'Home') { rail.scrollTo({ left: 0 }); e.preventDefault(); }
  if (e.key === 'End') { rail.scrollTo({ left: rail.scrollWidth }); e.preventDefault(); }
});

$('tour-photo').innerHTML = img('gate', '沼津港の大型展望水門 びゅうお');
$('access-area').textContent = `〒${facility.zip} ${facility.address}`;
$('access-addr').innerHTML = `${esc(facility.parking)}<br><a href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Google マップで開く</a>`;
$('access-list').innerHTML = facility.access.map((a) =>
  `<li><span class="by">${esc(a.by)}</span><span>${esc(a.text)}</span>${a.note ? `<span class="note">${esc(a.note)}</span>` : ''}</li>`).join('');

renderNow();
renderRail();
renderHours();
reveal();
const refresh = () => {
  renderNow();
  renderRail();
  // 시간표를 다시 그리는 동안 포커스가 사라지지 않게 같은 점포로 되돌린다
  const href = $('hours').contains(document.activeElement) ? document.activeElement.getAttribute('href') : null;
  renderHours();
  if (href) $('hours').querySelector(`a[href="${CSS.escape(href)}"]`)?.focus({ preventScroll: true });
};
everyMinute(refresh);
onDemoChange(refresh);
