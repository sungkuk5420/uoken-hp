import { categories, facility, news, shops, tenant } from '../../data.js';
import { esc, live, todayText, dateText, photo, wingName } from '../../shared.js';
import { onDemoChange } from '../../demo-state.js';
import { flap } from './flap.js';
import { $, chrome, now, fixedTime, jstMinutes, toMin, hm, byFloor, floorBadge, shopRow, statusHtml, matchQuery, shopsOnFloor, floorsOf, nameHtml, keepHtml } from './ui.js';

chrome();

const active = shops.filter((s) => !s.paused);
const pausedN = shops.length - active.length;
const START = Math.floor(Math.min(...active.map((s) => toMin(s.open))) / 60) * 60;
const END = Math.ceil(Math.max(...active.map((s) => toMin(s.close))) / 60) * 60;
const pct = (m) => ((m - START) / (END - START)) * 100;
const wide = matchMedia('(min-width: 960px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let picked = null;
let sweeping = false;
const marked = () => {
  const d = now();
  return picked === null ? d : new Date(d.getTime() + (picked - jstMinutes(d)) * 60e3);
};
const asNow = () => picked === null || sweeping;
const viewed = () => (asNow() ? now() : marked());
const labelAt = (s, d) => { const v = live(s, d); return asNow() ? v : { ...v, label: v.label.replace(/・\d+組待ち$/, '') }; };

let boxKey = '';
function paintNow(d) {
  const nm = jstMinutes(d);
  $('#today').textContent = todayText(d);
  const word = asNow() ? '現在' : '時点';
  $('#now-time').textContent = `${hm(nm)} ${word}`;
  $('#clock-sub').textContent = word;
  flap($('#clock'), hm(nm).padStart(5, '0'), asNow() ? {} : { stagger: 0, dur: 240 });

  const open = active.filter((s) => live(s, d).status === 'open');
  const next = open.length ? null : active.filter((s) => live(s, d).status === 'before').sort((a, b) => toMin(a.open) - toMin(b.open))[0];
  const total = `全${shops.length}店舗${pausedN ? `(うち休業中${pausedN})` : ''}`;
  const key = `${open.length ? 'open' : next?.id ?? (active.some((s) => live(s, d).status === 'after') ? 'after' : 'none')}|${asNow()}`;
  const box = $('#now-box');
  if (key !== boxKey) {
    const same = key.split('|')[0] === boxKey.split('|')[0];
    boxKey = key;
    box.classList.toggle('is-none', !open.length);
    const head = open.length ? (asNow() ? 'いま営業中' : '営業中') : `${asNow() ? 'いま' : 'この時刻に'}営業中の店舗はありません`;
    if (same) $('.now-label', box).textContent = head;
    else box.innerHTML = `<p class="now-label">${head}</p>` + (open.length
      ? `<p class="now-count"><span class="sr" id="count-t"></span><b class="num" id="count" aria-hidden="true"></b><span>店舗</span><small>${total}</small></p><a class="more" href="shops.html?open=1">店舗を見る</a>`
      : `<p class="now-msg">${next ? `次の開店は <time>${esc(next.open)}</time>(${esc(next.name)})` : key.startsWith('after') ? '本日の営業はすべて終了しました' : '本日は営業する店舗がありません'}</p>`);
  }
  if (open.length) { $('#count-t').textContent = open.length; $('#count').textContent = open.length; }
}

const HOURS = Array.from({ length: Math.ceil((END - START) / 60) }, (_, i) => START + i * 60);
function buildTimeline() {
  const row = (s) => {
    const pos = s.paused ? '' : `left:${pct(toMin(s.open))}%;width:${pct(toMin(s.close)) - pct(toMin(s.open))}%`;
    return `<li><a class="tl-row${s.paused ? ' is-paused' : ''}" data-id="${esc(s.id)}" href="shop.html?id=${encodeURIComponent(s.id)}">
      <span class="tl-name"><span class="tl-fl">${floorsOf(s).map((f) => floorBadge(f, 's')).join('')}</span><span><span class="tl-nm">${nameHtml(s.name)}</span><span class="tl-wait" aria-hidden="true"></span></span></span>
      <span class="tl-track">${s.paused ? '<span class="tl-off"><span>休業中</span></span>' : `<span class="tl-bar" style="${pos}"><span><span>${esc(s.open)}</span><span class="sr">–</span><span>${esc(s.close)}</span></span><i aria-hidden="true"><span>${esc(s.open)}</span><span>${esc(s.close)}</span></i></span><span class="tl-off" hidden><span></span></span>`}</span>
      <span class="tl-stat"></span>
    </a></li>`;
  };
  const groups = facility.wings.map((w) => {
    const list = byFloor(shops.filter((s) => s.wing === w.id));
    return `<li class="tl-group"><p class="tl-wing">${esc(w.name)}</p><ol>${[...list.filter((s) => !s.paused), ...list.filter((s) => s.paused)].map(row).join('')}</ol></li>`;
  }).join('');
  $('#tl').innerHTML = `<div class="tl">
    <div class="tl-head"><span aria-hidden="true">店舗</span><div class="tl-axis"><div aria-hidden="true">${HOURS.map((m) => `<span class="${(m - START) % 180 ? 't-minor' : ''}" data-m="${m}" style="left:${pct(m)}%">${m / 60}時</span>`).join('')}</div>
      <span class="tl-nowlabel" id="tl-label" aria-hidden="true"></span>
      <input class="tl-range" id="tl-range" type="range" min="${START}" max="${END}" step="10" aria-label="時刻を動かして営業状況を見る"></div><span class="tl-hstat" aria-hidden="true">状況</span></div>
    <ul class="tl-rows">${groups}</ul>
    <div class="tl-grid" aria-hidden="true">${HOURS.slice(1).map((m) => `<i style="left:${pct(m)}%"></i>`).join('')}<span class="tl-now" id="tl-now"></span></div>
  </div>
  <div class="tl-foot"><p class="tl-hint" id="tl-hint">時刻の札を左右に動かすと、その時刻に開いている店舗に灯りがつきます。</p><button type="button" class="link-btn" id="tl-back" hidden>現在の時刻に戻す</button></div>
  <p class="tl-legend" aria-hidden="true"><span><i class="k-open"></i>営業中</span><span><i></i>営業時間</span><span><i class="k-off"></i>休業・休み</span><span><i class="k-now"></i>現在時刻</span></p>
  <p class="tl-out" id="tl-out" hidden></p>
  <p class="tl-out">${esc(facility.hoursNote)}</p>
  <p class="tl-out">建物は現地の映像と配置図をもとに描いた目安です。<span id="tl-lamp">灯りは営業中のしるしで、夜の様子ではありません。</span></p>`;

  const range = $('#tl-range');
  range.addEventListener('input', () => { stopSweep(); dragged = true; picked = Number(range.value); paint(); });
  $('#tl-back').addEventListener('click', () => { picked = null; paint(); range.focus({ preventScroll: true }); });
  const over = (e) => { const r = e.target.closest?.('.tl-row'); lit?.point(r ? r.dataset.id : null); };
  $('#tl').addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') over(e); });
  $('#tl').addEventListener('pointerleave', () => lit?.point(null));
  $('#tl').addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) over(e); });
  $('#tl').addEventListener('focusout', () => lit?.point(null));
}

const statKey = new Map();
function paintTimeline() {
  const d = marked(), told = viewed();
  const nm = jstMinutes(d);
  for (const el of $('#tl').querySelectorAll('.tl-row')) {
    const s = shops.find((x) => x.id === el.dataset.id);
    const { status } = live(s, d), { label } = labelAt(s, told);
    lit?.set(s.id, status);
    const key = `${status}|${label}`;
    if (statKey.get(s.id) !== key) {
      statKey.set(s.id, key);
      el.classList.toggle('is-open', status === 'open');
      $('.tl-stat', el).innerHTML = statusHtml(s, told, label);
      $('.tl-wait', el).textContent = label.match(/・(\d+組待ち)$/)?.[1] ?? '';
      if (!s.paused) {
        const off = status === 'closed';
        $('.tl-bar', el).hidden = off;
        const o = $('.tl-off', el);
        o.hidden = !off;
        o.classList.toggle('is-warn', label === '本日臨時休業');
        o.firstElementChild.textContent = label === '本日臨時休業' ? '臨時休業' : '定休日';
      }
    }
    if (!s.paused) {
      el.style.setProperty('--e', Math.min(1, Math.max(0, (nm - toMin(s.open)) / (toMin(s.close) - toMin(s.open)))).toFixed(4));
    }
  }
  const inRange = nm >= START && nm <= END;
  const p = Math.min(100, Math.max(0, pct(nm)));
  const text = picked !== null ? hm(nm) : inRange ? `いま ${hm(nm)}` : nm < START ? `← いま ${hm(nm)}` : `いま ${hm(nm)} →`;
  const tag = $('#tl-label');
  tag.textContent = text;
  tag.style.left = `${p}%`;
  tag.classList.toggle('is-out', !inRange);
  const w = tag.offsetWidth, full = tag.parentElement.clientWidth, x = (full * p) / 100;
  tag.style.marginLeft = `${Math.min(0, full + 8 - x - w / 2) + (inRange ? 0 : Math.max(0, w / 2 - x))}px`;
  const line = $('#tl-now');
  line.style.left = `${p}%`;
  line.hidden = !inRange;
  for (const t of $('#tl').querySelectorAll('.tl-axis [data-m]')) t.classList.toggle('t-near', Math.abs(pct(Number(t.dataset.m)) - p) < (wide.matches ? 9 : 19));
  const range = $('#tl-range');
  if (document.activeElement !== range || picked === null) range.value = String(Math.min(END, Math.max(START, nm)));
  if (!sweeping) range.setAttribute('aria-valuetext', `${hm(nm)} 営業中${active.filter((s) => live(s, d).status === 'open').length}店舗`);
  $('#tl-back').hidden = picked === null || sweeping;
  const out = $('#tl-out');
  out.hidden = inRange;
  out.textContent = inRange ? '' : `現在 ${hm(nm)} は、表の時間帯(${hm(START)}〜${hm(END)})の${nm < START ? '前' : '後'}です。`;
}

let lit = null;
const chip = $('#lit-chip'), sides = $('#lit-side');
function showChip(id) {
  const s = shops.find((x) => x.id === id);
  chip.hidden = !s;
  if (!s) return;
  const d = viewed();
  chip.dataset.id = s.id;
  chip.href = `shop.html?id=${encodeURIComponent(s.id)}`;
  chip.innerHTML = `<b>${nameHtml(s.name)}</b>${statusHtml(s, d, labelAt(s, d).label)}`;
  placeChip(false);
}
let rowTop = Infinity;
function placeChip(tap) {
  if (chip.hidden) return;
  const top = $('#lit').getBoundingClientRect().top, gap = 8, h = chip.offsetHeight;
  const y = Math.round(Math.max(0, Math.min(gap - top, rowTop - gap - h))), at = top + y;
  chip.style.top = `${y}px`;
  const floor = ($('.tabbar').getBoundingClientRect().top || innerHeight) - gap;
  const by = at < 0 ? at - gap : Math.max(0, at + h - floor);
  if (tap && Math.abs(by) >= 1) scrollBy(0, by);
  chip.style.visibility = !tap && at < 0 ? 'hidden' : '';
}
addEventListener('scroll', () => placeChip(false), { passive: true });
addEventListener('resize', () => placeChip(false));
const goShop = (id) => { location.href = `shop.html?id=${encodeURIComponent(id)}`; };
async function loadModel() {
  const host = $('#lit');
  const flat = () => {
    lit = null;
    chip.hidden = true;
    for (const r of $('#tl').querySelectorAll('.is-hot')) r.classList.remove('is-hot');
    host.classList.add('is-flat');
    $('#tl-hint').textContent = '時刻の札を左右に動かすと、その時刻の営業状況が見られます。';
    $('#tl-lamp').hidden = true;
  };
  try {
    const { mountLit } = await import('./lit.js');
    lit = await mountLit(host, {
      onPick: (id, type) => { if (type === 'mouse') goShop(id); else placeChip(true); },
      onPoint: (id) => { showChip(id); for (const r of $('#tl').querySelectorAll('.tl-row')) r.classList.toggle('is-hot', r.dataset.id === id); },
      onStart: sweep,
      onLost: flat,
      onRow: (top) => { rowTop = top; placeChip(false); },
      onSide: (side) => { for (const b of sides.children) b.setAttribute('aria-pressed', String(b.dataset.side === side)); },
    });
  } catch (e) { console.warn(e); }
  if (!lit) { flat(); return; }
  sides.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { clearTimeout(opening); opening = 0; chip.hidden = true; lit?.point(null); lit?.turn(b.dataset.side); } });
  let cut = false;
  host.addEventListener('pointerdown', (e) => { if (e.isPrimary) cut = false; if (!opening) return; cut = true; clearTimeout(opening); opening = 0; });
  host.addEventListener('pointercancel', () => { if (cut) openWest(0); cut = false; });
  for (const s of shops) lit.set(s.id, calm.matches ? live(s, now()).status : 'paused');
  host.classList.add('is-ready');
}

let sweepId = 0, opening = 0;
const openWest = (ms) => { opening = setTimeout(() => { opening = 0; lit?.turn('west', 2.6); }, ms); };
function stopSweep() { cancelAnimationFrame(sweepId); sweeping = false; }
let touched = false;
let held;
let dragged = false;
addEventListener('pointerdown', (e) => {
  touched = true;
  if (!e.isPrimary) return;
  const grip = e.target.id === 'tl-range';
  dragged = false;
  held = grip ? (sweeping ? null : picked) : undefined;
  if (!sweeping) return;
  stopSweep();
  if (!grip) picked = null;
  paint();
}, { capture: true });
const letGo = (e) => {
  if (!e.isPrimary || held === undefined || (e.type === 'pointerup' && dragged)) return;
  picked = held;
  held = undefined;
  paint();
  if (picked !== null) $('#tl-range').value = String(picked);
};
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
function sweep() {
  const nm = jstMinutes(now());
  if (!calm.matches) openWest(touched || nm <= START ? 0 : 900);
  if (calm.matches || touched || picked !== null || scrollY > innerHeight || nm <= START) { paint(); return; }
  const to = Math.min(nm, END);
  const wait = 900, span = 1500 + ((to - START) / (END - START)) * 900;
  let t0 = 0;
  sweeping = true;
  picked = START;
  paint();
  const step = (t) => {
    t0 ||= t;
    const k = Math.min(1, Math.max(0, (t - t0 - wait) / span));
    const m = Math.round((START + (to - START) * (k * k * (3 - 2 * k))) / 10) * 10;
    if (k >= 1) { sweeping = false; picked = null; paint(); return; }
    if (m !== picked) { picked = m; paint(); }
    sweepId = requestAnimationFrame(step);
  };
  sweepId = requestAnimationFrame(step);
}

const q = $('#q');
function renderSearch(d) {
  const v = q.value.trim();
  const list = $('#search-list');
  const msg = $('#search-msg');
  if (!v) { list.hidden = true; list.innerHTML = ''; msg.textContent = ''; return; }
  const hits = byFloor(shops).filter((s) => matchQuery(s, v));
  list.hidden = !hits.length;
  list.innerHTML = hits.map((s) => shopRow(s, d)).join('');
  if (hits.length) { msg.textContent = `「${v}」に一致する店舗 ${hits.length}件`; return; }
  msg.innerHTML = `<span class="search-none" style="display:block">「${esc(v)}」に一致する店舗はありません。<br>店名・分類(${esc(categories.join('、'))})・建物名(西館、本館)でお探しください。<a href="shops.html">すべての店舗を見る</a></span>`;
}
q.addEventListener('input', () => renderSearch(now()));

function renderStatic() {
  $('#cats').innerHTML = categories.map((c) => {
    const places = [...new Set(active.filter((s) => s.category === c).map((s) => wingName(s.wing)))];
    return `<a class="cat" href="shops.html?cat=${encodeURIComponent(c)}"><strong>${esc(c)}</strong><span>${esc(places.join('・'))}</span></a>`;
  }).join('');

  const n = news[0];
  $('#news1').innerHTML = n
    ? `<a class="news1" href="article.html?id=${encodeURIComponent(n.id)}"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span><b>${esc(n.title)}</b></a>`
    : '<p class="note">お知らせはまだありません。</p>';

  $('#floors').innerHTML = [...facility.floors].sort((a, b) => a.floor - b.floor).map((f) => {
    const parts = facility.wings.map((w) => {
      const names = shopsOnFloor(f.floor, w.id).map((s) => (s.paused ? `${s.name}(休業中)` : s.name));
      const vac = tenant.spaces.filter((v) => v.wing === w.id && v.floor === f.floor);
      const items = [...names, ...(vac.length ? ['空き区画'] : [])];
      return items.length ? `<span class="frow-w"><em>${esc(wingName(w.id))}</em>${esc(items.join('・'))}</span>` : '';
    }).join('');
    return `<li><a class="frow" href="floor.html?f=${encodeURIComponent(f.floor)}">${floorBadge(f.floor, 'l')}<span><b>${esc(f.name)}</b><small>${parts}</small></span></a></li>`;
  }).join('');

  $('#access').innerHTML = `<div><dt>所在地</dt><dd>〒${esc(facility.zip)}<br>${esc(facility.address)}<small><a href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Googleマップで開く<span class="sr">(新しいタブで開きます)</span></a></small></dd></div>`
    + facility.access.map((a) => `<div><dt>${esc(a.by)}</dt><dd>${keepHtml(a.text)}</dd></div>`).join('')
    + `<div><dt>駐車場</dt><dd>${esc(facility.parking)}</dd></div>`;

  $('#strip').innerHTML = `<div class="strip-in">${['gate', 'hero', 'port', 'sea'].map((p) => `<span><img src="${esc(photo(p))}" alt="" width="1280" height="853" loading="lazy" decoding="async"></span>`).join('')}</div>`
    + '<figcaption class="wrap">沼津港と駿河湾の風景(写真はイメージです)</figcaption>';
}

function paint() {
  paintNow(viewed());
  paintTimeline();
  if (!chip.hidden) showChip(chip.dataset.id);
}
function render() {
  paint();
  renderSearch(now());
}
buildTimeline();
renderStatic();
render();
onDemoChange((e) => { if (e?.type !== 'pageshow' || e.persisted) render(); });
wide.addEventListener('change', paint);
if (!fixedTime()) setInterval(() => { if (picked === null) render(); }, 60e3);
if (document.readyState === 'complete') loadModel(); else addEventListener('load', loadModel, { once: true });
