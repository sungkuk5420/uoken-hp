import './chrome.js';
import { press, reflow } from './press.js';
import { blueprint, floorPlan, side, sitePlan, stage, where } from './plates.js';
import { categories, contactTopics, facility, faq, news, newsTags, plan, shops, tenant } from '../data.js';
import { weekHours } from '../hours.js';
import { buildingSvg } from '../building.js';
import { categoryColors } from '../colors.js';
import { onDemoChange } from '../demo-state.js';
import { closedText, dateText, esc, findShop, hoursText, live, param, photo, placeText, todayText, weekdays, wingName, yen } from '../shared.js';

const $ = (id) => document.getElementById(id);
const rows = (pairs) => pairs.map(([k, v, note]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${note ? `<small>${esc(note)}</small>` : ''}</dd>`).join('');
const htmlRows = (pairs) => pairs.map(([k, html]) => `<dt>${esc(k)}</dt><dd>${html}</dd>`).join('');
const no = (i) => String(i + 1).padStart(2, '0');
const mark = (s) => no(shops.indexOf(s));
const status = (s) => { const l = live(s); return `<span class="status" data-status="${l.status}">${esc(l.label)}</span>`; };
const telLink = (t) => `<a class="link" href="tel:${esc(t.replaceAll('-', ''))}">${esc(t)}</a>`;
const siteLink = (url) => `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">${/instagram\.com/.test(url) ? 'Instagram' : '公式サイト'}</a>`;
const PHOTO_NOTE = '写真はイメージです(実際の店舗・商品の写真ではありません)';

const shopPhoto = (s, cls, alt = '', loading = 'lazy') => `
  <figure class="photo ${cls}${s.photo ? '' : ' none'}">
    <span class="ph"><b>${esc(s.name)}</b>${esc(s.category)}　写真準備中</span>
    ${s.photo ? `<img src="${photo(s.photo)}" alt="${esc(alt)}" loading="${loading}" onerror="this.parentNode.classList.add('none');this.remove()">` : ''}
  </figure>`;

const floorsOf = (s) => [...new Set(plan.units.filter((u) => u.shop === s.id).map((u) => u.floor))];
const onFloor = (f) => shops.filter((s) => floorsOf(s).includes(f));
const floorNumbers = facility.floors.map((f) => f.floor);
const wingIds = facility.wings.map((w) => w.id);

const shopRow = (s) => `
  <li><a class="shop" href="shop.html?id=${esc(s.id)}">
    <span class="no" aria-hidden="true">${mark(s)}</span>
    <span><strong>${esc(s.name)}</strong><small>${esc(s.lead)}</small></span>
    <span class="meta"><span>${esc(placeText(s))}</span><span>${esc(s.category)}</span></span>
    ${status(s)}
  </a></li>`;
const shopCard = (s) => `
  <li><a class="card" href="shop.html?id=${esc(s.id)}">
    ${shopPhoto(s, '')}
    <span class="card-top"><span class="meta"><span class="no" aria-hidden="true">${mark(s)}</span>${esc(placeText(s))}　${esc(s.category)}</span>${status(s)}</span>
    <strong>${esc(s.name)}</strong><small>${esc(s.lead)}</small>
  </a></li>`;
const newsRow = (n) => `<li><a href="article.html?id=${esc(n.id)}"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span><span>${esc(n.title)}</span></a></li>`;
const accessRows = () => htmlRows([
  ['住所', `〒${esc(facility.zip)}<br>${esc(facility.address)}<small><a class="link" href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Google マップで開く</a></small>`],
  ...facility.access.map((a) => [a.by, `${esc(a.text)}${a.note ? `<small>${esc(a.note)}</small>` : ''}`]),
  ['駐車場', esc(facility.parking)],
]);
const wingNames = Object.fromEntries(facility.wings.map((w) => [w.id, w.name]));
const building = (numbered = true, options = {}) => buildingSvg(plan, shops.map((s) => ({ ...s, mark: numbered ? mark(s) : '' })), categoryColors, { wingNames, ...options });
const near = (el, make) => { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); make(el).catch((e) => { console.warn(e); el.hidden = true; }); } }, { rootMargin: '900px 0px' }); io.observe(el); };
const MODEL = { preset: 'paper', rim: '#1d3b5c', bg: '#f8f7f3', base: '#dedbd2', plate: '#f8f7f3', wall: '#fdfcf9', staff: '#dcd9d3', court: '#ead9c8', stairs: '#d3cdc3', shadow: 0.16, line: '#54524b', floors: { 食事: ['#385570', '#ffffff'], スイーツ: ['#d9c3a0', '#191a1c'] } };
function figure(flat, { list, tabs: bar, keys, eager = false, ...opts }) {
  const box = $('building');
  box.innerHTML = `<div class="flat">${flat}</div><div class="model"></div>
    <div class="fig-key" data-3d><ul></ul><p>左右に動かすと、向きが変わります。</p></div>`;
  const [old, host, key] = box.children;
  let model = null, floor = '';
  const show = (ok) => {
    box.classList.remove('loading');
    if (!ok) setFloor('');
    old.hidden = ok;
    host.hidden = !ok;
    document.querySelectorAll('[data-3d]').forEach((el) => { el.hidden = !ok; el.classList.remove('pending'); });
    document.querySelectorAll('[data-flat]').forEach((el) => { el.hidden = ok; });
  };
  const rowsOf = () => list?.querySelectorAll('[data-id]') ?? [];
  const lit = (id) => rowsOf().forEach((el) => el.classList.toggle('on', el.dataset.id === id));
  const setFloor = (v) => {
    floor = v;
    if (bar) tabs(bar, [['', 'すべて'], ...facility.floors.map((f) => [f.floor, f.name])], floor, setFloor);
    list?.querySelectorAll('[data-floor]').forEach((el) => el.classList.toggle('off', floor !== '' && el.dataset.floor !== floor));
    model?.setFloor(floor === '' ? null : Number(floor));
  };
  setFloor('');
  document.querySelectorAll('[data-3d]').forEach((el) => el.classList.add('pending'));
  const point = (id) => { model?.highlight(id); lit(id); };
  const over = (e) => point(e.target.closest('[data-id]')?.dataset.id ?? null);
  list?.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') over(e); });
  list?.addEventListener('pointerleave', () => point(null));
  list?.addEventListener('focusin', over);
  list?.addEventListener('focusout', () => point(null));

  const load = async () => {
    try {
      const { mountBuilding3d, THEMES } = await import('../building3d.js');
      model = mountBuilding3d(host, {
        plan, shops, wingNames, theme: MODEL, numberOf: mark, ...opts,
        onHover: (u) => lit(u?.id),
        onFloor: (f) => setFloor(String(f)),
        onPick: (u) => { model.select(u.id); lit(u.id); location.href = u.shop ? `shop.html?id=${encodeURIComponent(u.id)}` : opts.vacantHref ?? 'tenant.html'; },
        onLost: () => { model.dispose(); model = null; show(false); },
      });
      if (model) key.firstElementChild.innerHTML = keys({ ...THEMES.paper, ...MODEL, floors: { ...THEMES.paper.floors, ...MODEL.floors } }).map(([name, color, hatch]) => `<li${hatch ? ' class="hatch"' : ''} style="--c:${color}">${esc(name)}</li>`).join('');
    } catch (e) { console.warn(e); }
    show(Boolean(model));
    if (!model) return;
    setFloor(floor);
    if (findShop(param('shop'))) point(param('shop'));
  };
  addEventListener('pageshow', (e) => { if (e.persisted) { model?.select(null); lit(null); } });
  const start = () => { box.classList.add('loading'); load(); };
  if (eager) { start(); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '900px 0px' });
  io.observe(box);
}
const shopKeys = (t) => [...categories.map((c) => [c, (t.floors[c] ?? t.floors.default)[0]]), ['休業中', t.paused[0]], ['空き区画', t.vacant[0], true], ['関係者のみ', t.staff]];
const legend = () => floorNumbers.map((f) => {
  const vacant = plan.units.filter((u) => u.floor === f && u.kind === 'vacant' && !u.part);
  return `
    <div class="floor" data-floor="${f}"><b>${f}F</b><ul>
      ${onFloor(f).map((s) => `<li><a href="shop.html?id=${esc(s.id)}" data-id="${esc(s.id)}"><i aria-hidden="true">${mark(s)}</i>${esc(s.name)}<small>${esc(wingName(s.wing))}　${esc(s.category)}${s.paused ? '　休業中' : ''}</small></a></li>`).join('')}
      ${vacant.map((u) => `<li><a class="vacant" href="tenant.html" data-id="${esc(`${u.wing}/${u.label}`)}"><i aria-hidden="true">―</i>${esc(u.label)} 空き区画<small>${esc(wingName(u.wing))}　出店者募集中</small></a></li>`).join('')}
    </ul></div>`;
}).join('');
const tabs = (el, items, current, onPick) => {
  if (!el.children.length) el.innerHTML = items.map(([value, label]) => `<button type="button" data-v="${esc(value)}">${esc(label)}</button>`).join('');
  for (const b of el.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(current)));
  el.onclick = (e) => { const b = e.target.closest('button'); if (b) onPick(b.dataset.v); };
};
const notFound = (what, href, label) => `<div class="body"><p>${what}</p><p><a class="more" href="${href}">${label}</a></p></div>`;
const lines = (text, at) => text.split(new RegExp(`(?<=${at})`)).map(esc).join('<br>');

const keepFocus = (draw) => {
  const el = document.activeElement, href = el?.getAttribute('href'), same = () => [...document.querySelectorAll('main a')].filter((a) => a.getAttribute('href') === href), i = same().indexOf(el);
  draw();
  if (href && !el.isConnected) same()[i]?.focus({ preventScroll: true });
};
const onTime = (draw) => {
  const key = () => todayText() + shops.map((s) => live(s).label).join('|');
  let was = key();
  const wait = () => setTimeout(() => { const k = key(); if (k !== was) { was = k; keepFocus(draw); } wait(); }, 60000 - (Date.now() % 60000) + 50);
  wait();
};

const pages = {
  home() {
    const today = () => { $('today-date').textContent = todayText(); $('today-count').textContent = `${shops.filter((s) => live(s).status === 'open').length}店舗 / 全${shops.length}店舗`; };
    const list = () => { $('cards').innerHTML = shops.map(shopRow).join(''); };
    $('hero-copy').innerHTML = facility.copy.split(/(?<=、)/).map((t) => `<span>${esc(t)}</span>`).join('');
    $('hero-lead').innerHTML = lines('西館で海鮮丼。本館で壺焼き芋。', '。');
    $('today-news').textContent = news[0].title;
    $('today-news').href = `article.html?id=${news[0].id}`;
    $('about').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
    $('wings').innerHTML = rows(facility.wings.map((w) => [w.name, w.text]));
    $('floors').innerHTML = legend();
    near($('stage'), stage);
    near($('walk-fig'), (el) => blueprint(el, ['main-elevation']));
    $('peek').innerHTML = `${shops.map((s) => shopPhoto(s, '')).join('')}<p class="cap">${PHOTO_NOTE}</p>`;
    let now = -1;
    const peek = (i) => {
      if (i === now) return;
      $('peek').querySelectorAll('.photo').forEach((f, k) => { f.classList.toggle('was', k === now); f.classList.toggle('on', k === i); });
      [...$('cards').children].forEach((li, k) => li.classList.toggle('now', k === i));
      now = i;
    };
    const pick = (e) => { const li = e.target.closest('li'); if (li) peek([...$('cards').children].indexOf(li)); };
    $('cards').addEventListener('pointerover', pick);
    $('cards').addEventListener('focusin', pick);
    $('news-list').innerHTML = news.slice(0, 3).map(newsRow).join('');
    $('access-list').innerHTML = accessRows();
    const reading = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) peek([...$('cards').children].indexOf(e.target)); }), { rootMargin: '-54% 0px -40% 0px' });
    const rowsUp = () => { today(); list(); reading.disconnect(); for (const li of $('cards').children) reading.observe(li); $('cards').children[now]?.classList.add('now'); };
    rowsUp(); peek(0);
    onDemoChange(rowsUp); onTime(rowsUp);
  },

  shops() {
    const q = new URLSearchParams(location.search);
    const state = { cat: categories.includes(q.get('cat')) ? q.get('cat') : '', wing: wingIds.includes(q.get('wing')) ? q.get('wing') : '', open: q.get('open') === '1' };
    $('photo-note').textContent = PHOTO_NOTE;
    const render = () => {
      const hit = shops.filter((s) => (!state.cat || s.category === state.cat) && (!state.wing || s.wing === state.wing) && (!state.open || live(s).status === 'open'));
      tabs($('cats'), [['', 'すべて'], ...categories.map((c) => [c, c])], state.cat, (v) => { state.cat = v; update(); });
      tabs($('wings'), [['', '全館'], ...facility.wings.map((w) => [w.id, w.name])], state.wing, (v) => { state.wing = v; update(); });
      $('open-only').checked = state.open;
      $('count').textContent = `${hit.length}店舗`;
      $('cards').innerHTML = hit.map(shopCard).join('');
      $('empty').hidden = hit.length > 0;
    };
    const update = () => {
      const next = new URLSearchParams();
      if (state.cat) next.set('cat', state.cat);
      if (state.wing) next.set('wing', state.wing);
      if (state.open) next.set('open', '1');
      history.replaceState(null, '', `${location.pathname}${next.size ? `?${next}` : ''}`);
      reflow(render);
    };
    $('open-only').addEventListener('change', (e) => { state.open = e.target.checked; update(); });
    $('clear').addEventListener('click', () => { Object.assign(state, { cat: '', wing: '', open: false }); update(); });
    render();
    onDemoChange(render); onTime(render);
  },

  shop() {
    const s = findShop(param('id'));
    if (!s) { $('main').innerHTML = notFound('お探しの店舗が見つかりません。', 'shops.html', 'ショップの一覧へ'); return; }
    document.title = `${s.name}｜${facility.name}`;
    const showWeek = !s.paused && !s.closedNote;
    const others = shops.filter((x) => x.wing === s.wing && x !== s);
    const detail = () => `
          <header>
            <p class="meta">${esc(placeText(s))}　${esc(s.category)}</p>
            ${s.sub ? `<p class="subname">${esc(s.sub)}</p>` : ''}
            ${status(s)}
            <p class="lead">${esc(s.lead)}</p>
          </header>
          <div>
            <p>${esc(s.text)}</p>
            <h2>店舗情報</h2>
            <dl class="wide">${htmlRows([
              ['場所', `${esc(placeText(s))}<small><a class="link" href="floor.html?shop=${esc(s.id)}">フロアガイドで場所を見る</a></small>`],
              ['営業時間', s.paused ? `休業中<small>再開の時期は${s.tel ? '店舗にご確認ください' : '確認中です'}</small>` : esc(hoursText(s))],
              ...(s.paused ? [] : [['定休日', esc(closedText(s))]]),
              ...(s.lastOrder ? [['ラストオーダー', esc(s.lastOrder)]] : []),
              ...(s.seats ? [['席数', `${esc(s.seats)}席`]] : []),
              ...(s.pay.length ? [['お支払い', esc(s.pay.join('、'))]] : []),
              ...(s.tel ? [['電話', telLink(s.tel)]] : []),
              ...(s.url ? [['ウェブサイト', siteLink(s.url)]] : []),
            ])}</dl>
            <div class="where"></div>
            ${s.tags.length ? `<h2>特徴</h2><ul class="tags">${s.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
            ${showWeek ? `<h2>これから7日間の営業</h2>
            <ul class="week">${weekHours(s).map((d, i) => `<li class="${i ? '' : 'is-today'}${d.closed ? ' off' : ''}"><span>${i ? `${Number(d.ymd.slice(5, 7))}/${Number(d.ymd.slice(8))}(${weekdays[d.weekday]})` : '本日'}</span><span>${d.closed ? '定休日' : esc(hoursText(s))}</span></li>`).join('')}</ul>` : ''}
            ${s.menu.length ? `<h2>メニュー</h2><ul class="menu-list">${s.menu.map((m) => `<li><span>${esc(m.name)}</span><span>${esc(yen(m.price))}</span></li>`).join('')}</ul>` : ''}
            ${others.length ? `<h2>${esc(wingName(s.wing))}のほかの店舗</h2><ul class="shops">${others.map(shopRow).join('')}</ul>` : ''}
          </div>`;
    $('main').innerHTML = `
      <ol class="crumb"><li><a href="index.html">トップ</a></li><li><a href="shops.html">ショップ</a></li><li>${esc(s.name)}</li></ol>
      <div class="shop-top">
        ${shopPhoto(s, 'shop-photo', `${s.name}の写真(イメージ)`, 'eager')}
        <h1 class="slip" style="--n:${s.name.length}">${esc(s.name)}</h1>
      </div>
      <p class="cap shop-cap">${s.photo ? PHOTO_NOTE : '店舗の写真は準備中です'}</p>
      ${s.tel ? `<a class="call" href="tel:${esc(s.tel.replaceAll('-', ''))}">電話<b>${esc(s.tel)}</b></a>` : ''}
      <div class="detail">${detail()}</div>
      <p class="back"><a class="more" href="shops.html">ショップの一覧へ</a></p>`;
    const spot = document.querySelector('.where');
    near(spot, (el) => where(el, s));
    const update = () => { document.querySelector('.detail').innerHTML = detail(); document.querySelector('.where').replaceWith(spot); };
    onDemoChange(update); onTime(update);
  },

  floor() {
    near($('cut'), (el) => side(el, 'west-section-north', '西館 断面図', '道路から3段上がって中庭、木の階段で2階へ。'));
    $('legend').innerHTML = legend();
    figure(building(), { list: $('legend'), tabs: $('floor-tabs'), keys: shopKeys, focusable: false, eager: true });
    $('wings').innerHTML = rows(facility.wings.map((w) => [w.name, w.text]));
    const render = () => {
      facility.floors.forEach((f) => {
        const vacant = tenant.spaces.filter((t) => t.floor === f.floor);
        $(`rows-${f.floor}`).innerHTML = `
            <ul class="shops">${onFloor(f.floor).map(shopRow).join('')}</ul>
            ${vacant.length ? `<ul class="shops vacant-list">${vacant.map((t) => `<li><a class="shop" href="tenant.html"><span class="no" aria-hidden="true">―</span><span><strong>${esc(t.name)}</strong><small>${esc(t.status)}　出店者を募集しています</small></span><span class="meta"><span>${esc(wingName(t.wing))} ${esc(t.floor)}階</span></span><span class="status">出店のご案内</span></a></li>`).join('')}</ul>` : ''}`;
      });
    };
    $('floor-list').innerHTML = facility.floors.map((f) => `
        <section class="sec" id="f${esc(f.floor)}">
          <header><p class="label" lang="en">Floor ${esc(f.floor)}</p><h2>${esc(f.name)}</h2><p class="lede">${esc(f.text)}</p></header>
          <div><div class="plan-slot" id="plan-${esc(f.floor)}"></div><div id="rows-${esc(f.floor)}"></div></div>
        </section>`).join('');
    render();
    facility.floors.forEach((f) => near($(`plan-${f.floor}`), (el) => floorPlan(el, Number(f.floor))));
    onDemoChange(render); onTime(render);
  },

  news() {
    let tag = newsTags.includes(param('tag')) ? param('tag') : '';
    const render = () => {
      tabs($('tags'), [['', 'すべて'], ...newsTags.map((t) => [t, t])], tag, (v) => {
        tag = v;
        history.replaceState(null, '', `${location.pathname}${tag ? `?tag=${encodeURIComponent(tag)}` : ''}`);
        render();
      });
      $('news-list').innerHTML = news.filter((n) => !tag || n.tag === tag).map(newsRow).join('');
    };
    render();
  },

  article() {
    const i = news.findIndex((n) => n.id === param('id'));
    if (i < 0) { $('main').innerHTML = notFound('お探しのお知らせが見つかりません。', 'news.html', 'お知らせの一覧へ'); return; }
    const n = news[i];
    document.title = `${n.title}｜${facility.name}`;
    const side = (x, label) => (x ? `<a href="article.html?id=${esc(x.id)}"><small>${label}</small>${esc(x.title)}</a>` : '<span></span>');
    $('main').innerHTML = `
      <ol class="crumb"><li><a href="index.html">トップ</a></li><li><a href="news.html">お知らせ</a></li><li>${esc(dateText(n.date))}</li></ol>
      <article class="body article"><div class="narrow">
        <p class="meta"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time>　${esc(n.tag)}</p>
        <h1>${esc(n.title)}</h1>
        ${n.body.map((p) => `<p>${esc(p)}</p>`).join('')}
        <nav class="pager" aria-label="前後のお知らせ">${side(news[i + 1], '前のお知らせ')}${side(news[i - 1], '次のお知らせ')}</nav>
        <p><a class="more" href="news.html">お知らせの一覧へ</a></p>
      </div></article>`;
  },

  access() {
    $('area').textContent = facility.area;
    near($('site-plan'), sitePlan);
    $('access-list').innerHTML = accessRows();
    $('map').innerHTML = `<iframe title="${esc(facility.name)}の地図(Google マップ)" src="https://www.google.com/maps?q=${encodeURIComponent(facility.address)}&amp;hl=ja&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  },

  guide() {
    $('about').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
    $('wings').innerHTML = rows(facility.wings.map((w) => [w.name, w.text]));
    near($('facades'), async (el) => {
      for (const a of [['west-elevation', '西館 西側立面図', '道路から見た正面です。'], ['main-elevation', '本館 東側立面図', '歩行者の通りから見た正面です。点線は動かせる物です。'], ['west-section-south', '西館 断面図', '中庭から南の壁を見たところです。']]) await side(el, ...a).catch((e) => console.warn(e));
      if (!el.children.length) throw new Error('図面なし');
    });
    $('hours-note').textContent = facility.hoursNote;
    $('services').innerHTML = rows(facility.services.map((v) => [v.name, v.text]));
    $('faq').innerHTML = faq.map((f, i) => `<li><span class="no" aria-hidden="true">Q${i + 1}</span><div><strong>${esc(f.q)}</strong><p>${esc(f.a)}</p></div></li>`).join('');
  },

  tenant() {
    const list = (items) => items.map((p, i) => `<li><span class="no" aria-hidden="true">${no(i)}</span><div><strong>${esc(p.title)}</strong><p>${esc(p.text)}</p></div></li>`).join('');
    $('lead').textContent = tenant.lead;
    $('pending').textContent = tenant.pending;
    $('points').innerHTML = list(tenant.points);
    const vacantHref = 'contact.html?topic=出店のご相談';
    const cols = [['区画', (t) => `${wingName(t.wing)} ${t.floor}階　${t.name}`], ['広さ', (t) => t.area], ['用途', (t) => t.use], ['状況', (t) => t.status]]
      .filter(([, get], i) => i === 0 || tenant.spaces.some((t) => get(t) != null));
    $('spaces-head').innerHTML = `<tr>${cols.map(([k]) => `<th scope="col">${k}</th>`).join('')}</tr>`;
    $('spaces').innerHTML = tenant.spaces.map((t) => `<tr data-id="${esc(`${t.wing}/${t.name}`)}">${cols.map(([, get], i) => (i ? `<td>${esc(get(t))}</td>` : `<th scope="row"><a href="${vacantHref}">${esc(get(t))}</a></th>`)).join('')}</tr>`).join('');
    figure(building(false, { vacantHref }), {
      list: $('spaces'), numberOf: () => '', vacantOnly: true, vacantHref, focusable: false,
      keys: (t) => [['空き区画', t.offer[0], true], ['店舗', t.quiet[0]], ['関係者のみ', t.staff]],
    });
    for (const key of ['support', 'steps']) {
      $(key).innerHTML = list(tenant[key]);
      $(`${key}-sec`).hidden = !tenant[key].length;
    }
    $('tenant-contact').innerHTML = `お電話　${telLink(facility.tel)}(受付 ${esc(facility.telHours)})<br>メール　<a class="link" href="mailto:${esc(facility.email)}">${esc(facility.email)}</a>`;
  },

  contact() {
    $('contact-info').innerHTML = htmlRows([
      ['お電話', `${telLink(facility.tel)}<small>受付 ${esc(facility.telHours)}</small>`],
      ['メール', `<a class="link" href="mailto:${esc(facility.email)}">${esc(facility.email)}</a>`],
      ['運営', `${esc(facility.operator.name)}<small>${esc(facility.operator.rep)}</small>`],
      ['所在地', `〒${esc(facility.zip)} ${esc(facility.address)}`],
    ]);
    const form = $('form');
    const topic = form.elements.topic;
    topic.innerHTML = `<option value="">選んでください</option>${contactTopics.map((t) => `<option>${esc(t)}</option>`).join('')}`;
    if (contactTopics.includes(param('topic'))) topic.value = param('topic');
    const fields = [
      ['topic', 'お問い合わせの種類', (v) => (v ? '' : 'お問い合わせの種類を選んでください。')],
      ['name', 'お名前', (v) => (v ? '' : 'お名前を入力してください。')],
      ['email', 'メールアドレス', (v) => (!v ? 'メールアドレスを入力してください。' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'メールアドレスの形式をご確認ください。')],
      ['tel', '電話番号', (v) => (!v || /^[0-9０-９+＋\-－ー−()（）\s]{9,20}$/.test(v) ? '' : '電話番号は数字とハイフンで入力してください。')],
      ['message', 'お問い合わせ内容', (v) => (v ? '' : 'お問い合わせ内容を入力してください。')],
    ];
    const show = (step) => {
      for (const id of ['step-form', 'step-confirm', 'step-done']) $(id).hidden = id !== step;
      const h = $(step).querySelector('h2');
      h.focus();
      $(step).scrollIntoView({ block: 'start' });
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let first = null;
      for (const [name, , check] of fields) {
        const el = form.elements[name];
        const msg = check(el.value.trim());
        $(`err-${name}`).textContent = msg;
        el.setAttribute('aria-invalid', String(Boolean(msg)));
        if (msg && !first) first = el;
      }
      if (first) { first.focus(); return; }
      $('confirm-list').innerHTML = rows(fields.map(([name, label]) => [label, form.elements[name].value.trim() || '(未入力)']));
      show('step-confirm');
    });
    form.addEventListener('input', (e) => {
      if (e.target.getAttribute('aria-invalid') !== 'true') return;
      const [, , check] = fields.find(([name]) => name === e.target.name);
      if (check(e.target.value.trim())) return;
      $(`err-${e.target.name}`).textContent = '';
      e.target.setAttribute('aria-invalid', 'false');
    });
    $('back').addEventListener('click', () => show('step-form'));
    $('send').addEventListener('click', () => { form.reset(); show('step-done'); });
  },
};

pages[document.body.dataset.page]?.();
press();

if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.sec > header, .walk > div, .band > div').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('wait');
    io.observe(el);
  });
}
