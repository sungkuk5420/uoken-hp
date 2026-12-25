import { shops, categories, facility, plan } from '../data.js';
import { esc, param, live, hoursText, wingName } from '../shared.js';
import { onDemoChange } from '../demo-state.js';
import { mountChrome, img, statusHtml, everyMinute, swap, vtName, floorLabel, PHOTO_NOTE } from './site.js';

mountChrome();
const $ = (id) => document.getElementById(id);
// PC(마우스)에서는 목록 사진을 숨기고 따라오는 사진이 전환 이름을 맡는다. 이름이 겹치면 페이지 전환이 건너뛰어진다.
const fine = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
// 점포가 있는 층. 두 층을 쓰는 점포가 있어 평면 배치에서 읽는다
const floorsOf = (s) => [...new Set(plan.units.filter((u) => u.shop === s.id).map((u) => u.floor))].sort();
const FLOORS = [...new Set(shops.flatMap(floorsOf))].sort();
const WINGS = facility.wings.map((w) => w.id);

// 주소의 값은 정해진 목록에 있을 때만 쓴다
const state = {
  cat: categories.includes(param('cat')) ? param('cat') : '',
  wing: WINGS.includes(param('wing')) ? param('wing') : '',
  floor: FLOORS.includes(Number(param('floor'))) ? Number(param('floor')) : 0,
  open: param('open') === '1',
};

const chip = (key, value, label, pressed) =>
  `<button type="button" class="chip" data-key="${key}" data-value="${esc(value)}" aria-pressed="${pressed}">${label}</button>`;

function renderFilters() {
  $('cats').innerHTML = chip('cat', '', 'すべて', !state.cat) +
    categories.map((c) => chip('cat', c, esc(c), state.cat === c)).join('');
  $('wings').innerHTML = chip('wing', '', 'すべて', !state.wing) +
    WINGS.map((w) => chip('wing', w, esc(wingName(w)), state.wing === w)).join('');
  $('floors').innerHTML = chip('floor', '0', 'すべて', !state.floor) +
    FLOORS.map((f) => chip('floor', f, `<span class="serif">${floorLabel(f)}</span>`, state.floor === f)).join('');
  $('only-open').checked = state.open;
}

function renderList() {
  const now = new Date();
  const hit = shops.filter((s) =>
    (!state.cat || s.category === state.cat) &&
    (!state.wing || s.wing === state.wing) &&
    (!state.floor || floorsOf(s).includes(state.floor)) &&
    (!state.open || live(s, now).status === 'open'))
    // 휴업 중인 점포는 뒤로
    .sort((a, b) => Boolean(a.paused) - Boolean(b.paused));
  $('count').innerHTML = `<b>${hit.length}</b>店舗`;
  $('list').innerHTML = hit.length ? hit.map((s) => `
    <li class="shop-row${s.paused ? ' is-paused' : ''}" style="view-transition-name:${vtName('row', s.id)}" data-id="${esc(s.id)}">
      <a href="shop.html?id=${encodeURIComponent(s.id)}">
        <div class="ph">${img(s.photo, s.name, { vt: fine.matches ? '' : vtName('shop', s.id), w: 600, h: 600, note: s.category })}</div>
        <div class="row-body">
          <p class="row-meta"><span>${esc(wingName(s.wing))}</span><span class="f">${floorsOf(s).map(floorLabel).join('・')}</span><span>${esc(s.category)}</span></p>
          <p class="row-name">${esc(s.name)}${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</p>
          <p class="row-lead">${s.paused ? '' : esc(s.lead)}</p>
          <div class="row-time"><p class="row-st">${statusHtml(s, now)}</p>${s.paused ? '' : `<p class="row-hours">${esc(hoursText(s))}</p>`}</div>
        </div>
        <span class="row-arrow" aria-hidden="true">→</span>
      </a>
    </li>`).join('') : `
    <li class="empty">
      <p>条件に合う店舗はありません。</p>
      <button type="button" class="btn ghost" id="reset">条件をすべて外す</button>
    </li>`;
}

// 거른 상태를 주소에 남겨 새로 고쳐도 그대로 보이게 한다
function syncUrl() {
  const q = new URLSearchParams();
  if (state.cat) q.set('cat', state.cat);
  if (state.wing) q.set('wing', state.wing);
  if (state.floor) q.set('floor', state.floor);
  if (state.open) q.set('open', '1');
  history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
}

function update() {
  hidePeek();
  syncUrl();
  return swap(() => { renderFilters(); renderList(); });
}

document.querySelector('.filters').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  state[b.dataset.key] = b.dataset.key === 'floor' ? Number(b.dataset.value) : b.dataset.value;
  const { key, value } = b.dataset;
  // 다시 그린 뒤에도 누른 버튼에 포커스를 남긴다
  update().then(() => document.querySelector(`.chip[data-key="${key}"][data-value="${CSS.escape(value)}"]`)?.focus());
});
$('only-open').addEventListener('change', (e) => { state.open = e.target.checked; update(); });
$('list').addEventListener('click', (e) => {
  if (e.target.id !== 'reset') return;
  Object.assign(state, { cat: '', wing: '', floor: 0, open: false });
  update().then(() => $('only-open').focus());
});

// PC: 줄에 마우스를 올리면 그 점포의 사진이 커서 옆에 따라 나온다
const peek = $('peek');
let pos = null;
let raf = 0;
let current = '';
function hidePeek() {
  peek.classList.remove('on');
  [...peek.children].forEach((i) => { i.style.viewTransitionName = ''; });
  current = '';
}
function setupPeek() {
  if (!fine.matches) { peek.innerHTML = ''; hidePeek(); return; }
  if (peek.childElementCount) return;
  peek.innerHTML = shops.map((s) =>
    `<div class="ph peek-i" data-id="${esc(s.id)}" style="opacity:0">${img(s.photo, s.name, { lazy: false, w: 600, h: 750, note: s.category })}</div>`).join('');
}
setupPeek();
fine.addEventListener('change', () => { setupPeek(); renderList(); });

const move = () => {
  raf = 0;
  if (!pos) return;
  const w = 260; const h = 325;
  const x = Math.min(pos.x + 36, innerWidth - w - 16);
  const y = Math.max(16, Math.min(pos.y - h / 2, innerHeight - h - 16));
  peek.style.transform = `translate3d(${x}px, ${y}px, 0)`;
};
$('list').addEventListener('pointermove', (e) => {
  if (!fine.matches || e.pointerType !== 'mouse') return;
  pos = { x: e.clientX, y: e.clientY };
  const row = e.target.closest('.shop-row');
  const id = row?.dataset.id ?? '';
  if (id !== current) {
    current = id;
    [...peek.children].forEach((i) => {
      const on = i.dataset.id === id;
      i.style.opacity = on ? '1' : '0';
      // 누르면 이 사진이 상세 페이지의 큰 사진으로 이어진다
      i.style.viewTransitionName = on ? vtName('shop', id) : '';
    });
    peek.classList.toggle('on', Boolean(id));
  }
  if (!raf) raf = requestAnimationFrame(move);
});
$('list').addEventListener('pointerleave', hidePeek);
addEventListener('scroll', () => { if (current) hidePeek(); }, { passive: true });

// 영업 상태만 바뀐 경우는 문구만 고친다(목록을 다시 그리면 키보드 포커스가 사라진다). 영업 중만 보기일 때는 목록 자체가 바뀐다.
function refresh() {
  if (state.open) { renderList(); return; }
  const now = new Date();
  document.querySelectorAll('.shop-row').forEach((row) => {
    row.querySelector('.row-st').innerHTML = statusHtml(shops.find((s) => s.id === row.dataset.id), now);
  });
}

$('note').textContent = `${PHOTO_NOTE}。${facility.hoursNote}`;
renderFilters();
renderList();
everyMinute(refresh);
onDemoChange(refresh);
