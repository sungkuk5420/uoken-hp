import { categories, facility, news, shops, tenant } from '../../data.js';
import { esc, live, todayText, dateText, photo, wingName } from '../../shared.js';
import { onDemoChange } from '../../demo-state.js';
import { $, chrome, now, fixedTime, jstMinutes, toMin, hm, byFloor, floorBadge, shopRow, statusHtml, matchQuery, shopsOnFloor, floorsOf, nameHtml, keepHtml } from './ui.js';

chrome();

const active = shops.filter((s) => !s.paused);
const pausedN = shops.length - active.length;

function renderNow(d) {
  $('#today').textContent = todayText(d);
  $('#now-time').textContent = `${hm(jstMinutes(d))} 現在`;
  const open = active.filter((s) => live(s, d).status === 'open');
  const box = $('#now-box');
  box.classList.toggle('is-none', !open.length);
  const total = `全${shops.length}店舗${pausedN ? `(うち休業中${pausedN})` : ''}`;
  if (open.length) {
    box.innerHTML = `<div><p class="now-label">いま営業中</p>
      <p class="now-count"><b>${open.length}</b><span>店舗</span><small>${total}</small></p></div>
      <a class="more" href="shops.html?open=1">店舗を見る</a>`;
    return;
  }
  const next = active.filter((s) => live(s, d).status === 'before').sort((a, b) => toMin(a.open) - toMin(b.open))[0];
  box.innerHTML = next
    ? `<div><p class="now-label">いま営業中の店舗はありません</p><p class="now-msg">次の開店は <time>${esc(next.open)}</time>(${esc(next.name)})</p></div>`
    : `<div><p class="now-label">いま営業中の店舗はありません</p><p class="now-msg">${active.some((s) => live(s, d).status === 'after') ? '本日の営業はすべて終了しました' : '本日は営業する店舗がありません'}</p></div>`;
}

const wide = matchMedia('(min-width: 960px)');
let drawn = false; // 막대를 그리는 움직임은 처음 한 번만

function renderTimeline(d) {
  const start = Math.floor(Math.min(...active.map((s) => toMin(s.open))) / 60) * 60;
  const end = Math.ceil(Math.max(...active.map((s) => toMin(s.close))) / 60) * 60;
  const pct = (m) => ((m - start) / (end - start)) * 100;
  const nm = jstMinutes(d);
  const hours = [];
  for (let m = start; m < end; m += 60) hours.push(m);

  const row = (s) => {
    const { status, label } = live(s, d);
    const wait = label.match(/・(\d+組待ち)$/)?.[1];
    let lane;
    if (s.paused) lane = '<span class="tl-off is-paused"><span>休業中</span></span>';
    else if (status === 'closed') lane = `<span class="tl-off${label === '本日臨時休業' ? ' is-warn' : ''}"><span>${label === '本日臨時休業' ? '臨時休業' : '定休日'}</span></span>`;
    else {
      const pos = `left:${pct(toMin(s.open))}%;width:${pct(toMin(s.close)) - pct(toMin(s.open))}%`;
      const e = ((nm - toMin(s.open)) / (toMin(s.close) - toMin(s.open))) * 100;
      lane = `<span class="tl-bar${status === 'open' ? ' is-open' : ''}" style="${pos};--e:${e.toFixed(2)}%"></span><span class="tl-txt${status === 'open' ? ' is-open' : ''}" style="${pos}"><span>${esc(s.open)}–${esc(s.close)}</span></span>`;
    }
    return `<li><a class="tl-row${s.paused ? ' is-paused' : ''}" href="shop.html?id=${encodeURIComponent(s.id)}">
      <span class="tl-name"><span class="tl-fl">${floorsOf(s).map((f) => floorBadge(f, 's')).join('')}</span><span><span class="tl-nm">${nameHtml(s.name)}</span>${wait ? `<span class="tl-wait" aria-hidden="true">${esc(wait)}</span>` : ''}</span></span>
      <span class="tl-track">${lane}</span>
      <span class="tl-stat">${statusHtml(s, d)}</span>
    </a></li>`;
  };
  const groups = facility.wings.map((w) => {
    const list = byFloor(shops.filter((s) => s.wing === w.id));
    const ordered = [...list.filter((s) => !s.paused), ...list.filter((s) => s.paused)];
    return `<li class="tl-group"><p class="tl-wing">${esc(w.name)}</p><ol>${ordered.map(row).join('')}</ol></li>`;
  }).join('');

  const inRange = nm >= start && nm <= end;
  const p = Math.min(100, Math.max(0, pct(nm)));
  const side = p < (wide.matches ? 5 : 20) ? ' is-l' : p > (wide.matches ? 95 : 80) ? ' is-r' : '';
  const nowLabel = inRange ? `いま ${hm(nm)}` : nm < start ? `← いま ${hm(nm)}` : `いま ${hm(nm)} →`;

  const near = (m) => { const gap = Math.abs(pct(m) + (m === start ? (wide.matches ? 1.5 : 6) : 0) - p); // 첫 눈금은 왼쪽 맞춤이라 글자 가운데가 오른쪽에 있다
    return inRange && gap < (wide.matches ? 4 : 11) ? ' t-near' : ''; };

  $('#tl').innerHTML = `<div class="tl${drawn ? '' : ' is-first'}">
    <div class="tl-head" aria-hidden="true"><span>店舗</span><div class="tl-axis">${hours.map((m) => `<span class="${(m - start) % 180 ? 't-minor' : ''}${near(m)}" style="left:${pct(m)}%">${m / 60}時</span>`).join('')}</div><span class="tl-hstat">いまの状況</span></div>
    <ul class="tl-rows">${groups}</ul>
    <div class="tl-grid" aria-hidden="true">${hours.slice(1).map((m) => `<i style="left:${pct(m)}%"></i>`).join('')}
      <span class="tl-nowlabel${side}" style="left:${p}%">${nowLabel}</span>${inRange ? `<span class="tl-now" style="left:${p}%"></span>` : ''}</div>
  </div>
  <p class="tl-legend" aria-hidden="true"><span><i class="k-open"></i>営業中</span><span><i></i>営業時間</span><span><i class="k-off"></i>休業・休み</span><span><i class="k-now"></i>現在時刻</span></p>
  ${inRange ? '' : `<p class="tl-out">現在 ${hm(nm)} は、表の時間帯(${hm(start)}〜${hm(end)})の${nm < start ? '前' : '後'}です。</p>`}
  <p class="tl-out">${esc(facility.hoursNote)}</p>`;
  drawn = true;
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
  $('#cats').innerHTML = categories.map((c) => `<a class="tag" href="shops.html?cat=${encodeURIComponent(c)}">${esc(c)}</a>`).join('');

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
    return `<li><a class="frow" href="floor.html?f=${encodeURIComponent(f.floor)}">${floorBadge(f.floor, 'm')}<span><b>${esc(f.name)}</b><small>${parts}</small></span></a></li>`;
  }).join('');

  $('#access').innerHTML = `<div><dt>所在地</dt><dd>〒${esc(facility.zip)}<br>${esc(facility.address)}<small><a href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Googleマップで開く<span class="sr">(新しいタブで開きます)</span></a></small></dd></div>`
    + facility.access.map((a) => `<div><dt>${esc(a.by)}</dt><dd>${keepHtml(a.text)}</dd></div>`).join('')
    + `<div><dt>駐車場</dt><dd>${esc(facility.parking)}</dd></div>`;

  $('#strip').innerHTML = ['hero', 'market', 'sea'].map((p) => `<img src="${esc(photo(p))}" alt="" width="400" height="300" loading="lazy" decoding="async">`).join('')
    + '<figcaption>沼津港と駿河湾の風景(写真はイメージです)</figcaption>';
}

function render() {
  const d = now();
  renderNow(d);
  renderTimeline(d);
  renderSearch(d);
}
renderStatic();
render();
onDemoChange((e) => { if (e?.type !== 'pageshow' || e.persisted) render(); });
wide.addEventListener('change', render);
if (!fixedTime()) setInterval(render, 60e3);
