import { categories, facility, news, shops, tenant } from '../../data.js';
import { esc, live, todayText, dateText, photo, wingName } from '../../shared.js';
import { onDemoChange } from '../../demo-state.js';
import { $, chrome, now, fixedTime, jstMinutes, toMin, hm, byFloor, floorBadge, shopRow, statusHtml, matchQuery, shopsOnFloor, floorsOf, nameHtml, keepHtml } from './ui.js';

chrome();

// 휴업 중인 점포는 시간표가 없다. 영업 중 수·다음 개점·시간 축은 영업하는 점포로만 센다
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
  // 영업 중이 없을 때는 다음에 여는 점포를 알려 준다
  const next = active.filter((s) => live(s, d).status === 'before').sort((a, b) => toMin(a.open) - toMin(b.open))[0];
  box.innerHTML = next
    ? `<div><p class="now-label">いま営業中の店舗はありません</p><p class="now-msg">次の開店は <time>${esc(next.open)}</time>(${esc(next.name)})</p></div>`
    : `<div><p class="now-label">いま営業中の店舗はありません</p><p class="now-msg">${active.some((s) => live(s, d).status === 'after') ? '本日の営業はすべて終了しました' : '本日は営業する店舗がありません'}</p></div>`;
}

// 오늘의 영업시간: 영업하는 점포를 한 축(가장 이른 개점 ~ 가장 늦은 폐점)에 막대로 그리고, 건물마다 묶는다.
// 휴업 중인 점포는 막대 대신 「休業中」 줄로 각 건물의 끝에 둔다
function renderTimeline(d) {
  const start = Math.floor(Math.min(...active.map((s) => toMin(s.open))) / 60) * 60;
  const end = Math.ceil(Math.max(...active.map((s) => toMin(s.close))) / 60) * 60;
  const pct = (m) => ((m - start) / (end - start)) * 100;
  const hours = [];
  for (let m = start; m < end; m += 60) hours.push(m);

  const row = (s) => {
    const { status, label } = live(s, d);
    const wait = label.match(/・(\d+組待ち)$/)?.[1];
    let lane;
    if (s.paused) lane = '<span class="tl-off is-paused">休業中</span>';
    else if (status === 'closed') lane = `<span class="tl-off${label === '本日臨時休業' ? ' is-warn' : ''}">${label === '本日臨時休業' ? '臨時休業' : '定休日'}</span>`;
    else {
      const pos = `left:${pct(toMin(s.open))}%;width:${pct(toMin(s.close)) - pct(toMin(s.open))}%`;
      // 시각 글자는 현재선보다 위에 둬서 선이 글자를 가르지 않게 한다
      lane = `<span class="tl-bar${status === 'open' ? ' is-open' : ''}" style="${pos}"></span><span class="tl-txt${status === 'open' ? ' is-open' : ''}" style="${pos}"><span>${esc(s.open)}–${esc(s.close)}</span></span>`;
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

  const nm = jstMinutes(d);
  const inRange = nm >= start && nm <= end;
  const p = Math.min(100, Math.max(0, pct(nm)));
  const side = p < 12 ? ' is-l' : p > 88 ? ' is-r' : '';
  const nowLabel = inRange ? `いま ${hm(nm)}` : nm < start ? `← いま ${hm(nm)}` : `いま ${hm(nm)} →`;

  $('#tl').innerHTML = `<div class="tl">
    <div class="tl-head" aria-hidden="true"><span>店舗</span><div class="tl-axis">${hours.map((m) => `<span class="${(m - start) % 180 ? 't-minor' : ''}" style="left:${pct(m)}%">${m / 60}時</span>`).join('')}</div><span class="tl-hstat">いまの状況</span></div>
    <ul class="tl-rows">${groups}</ul>
    <div class="tl-grid" aria-hidden="true">${hours.slice(1).map((m) => `<i style="left:${pct(m)}%"></i>`).join('')}
      <span class="tl-nowlabel${side}" style="left:${p}%">${nowLabel}</span>${inRange ? `<span class="tl-now" style="left:${p}%"></span>` : ''}</div>
  </div>
  <p class="tl-legend" aria-hidden="true"><span><i class="k-open"></i>営業中</span><span><i></i>営業時間</span><span><i class="k-off"></i>休業・休み</span><span><i class="k-now"></i>現在時刻</span></p>
  ${inRange ? '' : `<p class="tl-out">現在 ${hm(nm)} は、表の時間帯(${hm(start)}〜${hm(end)})の${nm < start ? '前' : '後'}です。</p>`}
  <p class="tl-out">${esc(facility.hoursNote)}</p>`;
}

// 점포 찾기: 입력하는 대로 거른다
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

  // 층마다 건물별로 무엇이 있는지. 빈 구획도 적는다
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
onDemoChange(render);
// 시각이 바뀌면 막대 색과 현재선이 달라진다
if (!fixedTime()) setInterval(render, 60e3);
