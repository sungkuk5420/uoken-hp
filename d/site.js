import { categories, contactTopics, facility, faq, news, newsTags, plan, shops, tenant } from '../data.js';
import { weekHours } from '../hours.js';
import { buildingSvg } from '../building.js';
import { onDemoChange } from '../demo-state.js';
import { closedText, dateText, esc, findShop, hoursText, live, param, photo, placeText, todayText, weekdays, wingName, yen } from '../shared.js';
import { DYE, flagSvg, groundOf, letterColor, waves } from './flags.js';
import { clock, everyMinute, hourNumber, hourOf } from './space.js';

const $ = (id) => document.getElementById(id);
const page = document.body.dataset.page;
const rows = (pairs) => pairs.map(([k, v, note]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${note ? `<small>${esc(note)}</small>` : ''}</dd>`).join('');
const htmlRows = (pairs) => pairs.map(([k, html]) => `<dt>${esc(k)}</dt><dd>${html}</dd>`).join('');
const status = (s) => { const l = live(s); return `<span class="status" data-status="${l.status}">${esc(l.label)}</span>`; };
const telLink = (t) => `<a class="link" href="tel:${esc(t.replaceAll('-', ''))}">${esc(t)}</a>`;
const siteLink = (url) => `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">${/instagram\.com/.test(url) ? 'Instagram' : '公式サイト'}</a>`;
const paras = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');
const wingRows = () => rows(facility.wings.map((w) => [w.name, w.text]));
const accessRows = () => htmlRows([
  ['住所', `〒${esc(facility.zip)}<br>${esc(facility.address)}<small><a class="link" href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Google マップで開く</a></small>`],
  ...facility.access.map((a) => [a.by, `${esc(a.text)}${a.note ? `<small>${esc(a.note)}</small>` : ''}`]),
  ['駐車場', esc(facility.parking)],
]);
const newsRow = (n) => `<li><a href="article.html?id=${esc(n.id)}"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span><strong>${esc(n.title)}</strong></a></li>`;
const flagCard = (s, lead = false) => `<li><a class="flagged" href="shop.html?id=${esc(s.id)}">
  <span class="flag">${flagSvg(s)}</span>
  <span class="flag-text"><strong>${esc(s.name)}</strong>${s.sub ? `<span class="sub-name">${esc(s.sub)}</span>` : ''}<span>${esc(placeText(s))}　${esc(s.category)}</span>${lead ? `<span class="flag-lead">${esc(s.lead)}</span>` : ''}${status(s)}</span></a></li>`;
const floorsOf = (s) => [...new Set(plan.units.filter((u) => u.shop === s.id).map((u) => u.floor))];
const onFloor = (f) => shops.filter((s) => floorsOf(s).includes(f));
const vacantOn = (f) => plan.units.filter((u) => u.floor === f && u.kind === 'vacant' && !u.part);
const tabs = (el, items, current, onPick) => {
  if (!el.children.length) el.innerHTML = items.map(([v, label]) => `<button type="button" data-v="${esc(v)}">${esc(label)}</button>`).join('');
  for (const b of el.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(current)));
  el.onclick = (e) => { const b = e.target.closest('button'); if (b) onPick(b.dataset.v); };
};
const keepFocus = (draw) => {
  const el = document.activeElement, href = el?.getAttribute('href'), same = () => [...document.querySelectorAll('main a')].filter((a) => a.getAttribute('href') === href), i = same().indexOf(el);
  draw();
  if (href && !el.isConnected) same()[i]?.focus({ preventScroll: true });
};
const onTime = (draw) => {
  const key = () => todayText() + shops.map((s) => live(s).label).join('|');
  let was = key();
  everyMinute(() => { const k = key(); if (k !== was) { was = k; keepFocus(draw); } });
};
const headBand = (cls, inner) => `<header class="page-head ${cls}">${waves(...BANDS[cls])}<div class="wrap">${inner}</div></header>`;
const FOOT = '#b02d1a';
const BANDS = { ai: ['crest', DYE.aiDeep, DYE.asagi], asagi: ['swell', DYE.asagiDeep, DYE.ai], hi: ['crest', DYE.hiDeep, DYE.ai], yama: ['scale', DYE.hi, DYE.yamaDeep], sumi: ['swell', '#2d2824', DYE.hiDeep] };
const notFound = (what, href, label) => `${headBand('ai', `<h1>${what}</h1>`)}<div class="wrap body"><a class="more" href="${href}">${label}</a></div>`;

const NAV = [['shops.html', 'ショップ'], ['floor.html', 'フロアガイド'], ['news.html', 'お知らせ'], ['access.html', 'アクセス'], ['guide.html', '施設案内'], ['tenant.html', '出店のご案内'], ['contact.html', 'お問い合わせ']];
const LANGS = [['../en/', 'en', 'English'], ['../ko/', 'ko', '한국어'], ['../zh/', 'zh-Hans', '中文']];
const here = location.pathname.split('/').pop() || 'index.html';
const parent = { 'shop.html': 'shops.html', 'article.html': 'news.html' }[here] ?? here;
const link = ([href, label]) => `<a href="${href}"${href === parent ? ' aria-current="page"' : ''}>${label}</a>`;
const langs = () => `<nav class="langs" aria-label="Language">${LANGS.map(([href, lang, label]) => `<a href="${href}" lang="${lang}" hreflang="${lang}">${label}</a>`).join('')}</nav>`;
$('top').innerHTML = `<a class="logo" href="index.html">${esc(facility.name)}<small>沼津港</small></a><nav class="nav" aria-label="メインメニュー">${NAV.map(link).join('')}</nav>${langs()}<button class="menu-btn" type="button" aria-haspopup="dialog">メニュー</button>`;
$('foot').innerHTML = `${waves('crest', DYE.ai, document.querySelector('main > .ask:last-child') ? DYE.aiDeep : FOOT)}<div class="wrap">
  <p class="foot-name">${esc(facility.name)}</p>
  <div class="foot-cols"><div><p>〒${esc(facility.zip)}　${esc(facility.address)}</p><p>${telLink(facility.tel)}(受付 ${esc(facility.telHours)})</p><p><a class="link" href="mailto:${esc(facility.email)}">${esc(facility.email)}</a></p><p>運営　${esc(facility.operator.name)}</p></div>
  <nav class="foot-nav" aria-label="フッターメニュー">${NAV.map(link).join('')}</nav></div>
  <div class="foot-end">${langs()}<p><a href="../credits.html">写真について</a><a href="../demo/">デジタル構想のデモ</a><a href="../">デザイン案の一覧</a></p><p>© ${esc(facility.name)}</p></div></div>`;
document.body.insertAdjacentHTML('beforeend', `<dialog class="menu" aria-label="メニュー"><form method="dialog"><button>閉じる</button></form><ul>${[['index.html', 'トップ'], ...NAV].map((n) => `<li>${link(n)}</li>`).join('')}</ul>${langs()}</dialog>`);
new ResizeObserver(() => document.documentElement.style.setProperty('--head', `${$('top').offsetHeight + document.querySelector('.draft').offsetHeight}px`)).observe($('top'));
const menu = document.querySelector('dialog.menu');
document.querySelector('.menu-btn').addEventListener('click', () => menu.showModal());

const pages = {
  home() {
    $('hero-copy').textContent = facility.name;
    $('hero-lead').textContent = '時刻を動かすと、営業中の店に明かりがつきます。';
    $('jump-list').innerHTML = shops.map((s) => `<li><button type="button" data-id="${esc(s.id)}" style="--c:${groundOf(s.id)}">${esc(s.name)}<small>${esc(placeText(s))}</small></button></li>`).join('');
    $('hours-note').textContent = facility.hoursNote;
    $('about').innerHTML = paras(facility.about);
    $('wings').innerHTML = `<dl class="rows">${wingRows()}</dl>`;
    $('news-list').innerHTML = news.slice(0, 3).map(newsRow).join('');
    $('access-list').innerHTML = accessRows();
    $('tenant-lead').textContent = tenant.lead;
    $('tenant-spaces').textContent = tenant.spaces.map((t) => `${wingName(t.wing)} ${t.floor}階 ${t.name}`).join('、');
    const A = 8, Z = 18, pct = (h) => ((h - A) / (Z - A)) * 100;
    const dodge = () => {
      const line = document.querySelector('#bars .now b')?.getBoundingClientRect(); if (!line) return;
      for (const em of document.querySelectorAll('#bars .bar em')) {
        em.style.marginLeft = ''; em.closest('.bar').classList.remove('over');
        const bar = em.parentElement.getBoundingClientRect(), range = new Range(); range.selectNodeContents(em);
        const text = range.getBoundingClientRect(), pad = text.left - bar.left;
        if (line.right + 4 < text.left || line.left - 4 > text.right) continue;
        if (line.right + pad + text.width + 4 <= bar.right) em.style.marginLeft = `${line.right - bar.left}px`; else em.closest('.bar').classList.add('over');
      }
    };
    const render = () => {
      const now = hourOf();
      $('today-date').textContent = `${todayText()}　${clock(now)} 現在`;
      $('bars').innerHTML = `<div class="scale" aria-hidden="true">${[9, 11, 13, 15, 17].map((h) => `<i style="left:${pct(h)}%">${h}時</i>`).join('')}</div>${now > A && now < Z ? `<div class="now" aria-hidden="true"><b style="left:${pct(now)}%"></b></div>` : ''}
        <ul>${shops.map((s) => `<li><a href="shop.html?id=${esc(s.id)}"><strong>${esc(s.name)}</strong>
          <span class="bar">${s.paused ? '' : `<i style="left:${pct(hourNumber(s.open))}%;right:${100 - pct(hourNumber(s.close))}%;--c:${groundOf(s.id)};--t:${letterColor(s.id)[1] ? DYE.sumi : DYE.ki}"><em>${esc(hoursText(s))}</em></i>`}</span>${status(s)}</a></li>`).join('')}</ul>`;
      dodge();
    };
    const flags = () => { $('flags').innerHTML = shops.map((s) => flagCard(s)).join(''); };
    render(); onDemoChange(render); everyMinute(() => keepFocus(render)); flags(); onDemoChange(flags); onTime(flags); addEventListener('resize', dodge); document.fonts.ready.then(dodge);
    import('./stage.js').then(({ startStage }) => startStage()).catch((e) => { console.warn(e); $('stage').classList.add('flat'); $('enter').hidden = true; $('no3d').hidden = false; });
  },

  shops() {
    const wingIds = facility.wings.map((w) => w.id), q = new URLSearchParams(location.search);
    const state = { cat: categories.includes(q.get('cat')) ? q.get('cat') : '', wing: wingIds.includes(q.get('wing')) ? q.get('wing') : '', open: q.get('open') === '1' };
    const render = () => {
      const hit = shops.filter((s) => (!state.cat || s.category === state.cat) && (!state.wing || s.wing === state.wing) && (!state.open || live(s).status === 'open'));
      tabs($('cats'), [['', 'すべて'], ...categories.map((c) => [c, c])], state.cat, (v) => { state.cat = v; update(); });
      tabs($('wings'), [['', '全館'], ...facility.wings.map((w) => [w.id, w.name])], state.wing, (v) => { state.wing = v; update(); });
      $('open-only').checked = state.open; $('count').textContent = `${hit.length}店舗`;
      $('cards').innerHTML = hit.map((s) => flagCard(s, true)).join(''); $('empty').hidden = hit.length > 0;
    };
    const update = () => {
      const next = new URLSearchParams();
      if (state.cat) next.set('cat', state.cat); if (state.wing) next.set('wing', state.wing); if (state.open) next.set('open', '1');
      history.replaceState(null, '', `${location.pathname}${next.size ? `?${next}` : ''}`); render();
    };
    $('open-only').addEventListener('change', (e) => { state.open = e.target.checked; update(); });
    $('clear').addEventListener('click', () => { Object.assign(state, { cat: '', wing: '', open: false }); update(); });
    render(); onDemoChange(render); onTime(render);
  },

  shop() {
    const s = findShop(param('id'));
    if (!s) { $('main').innerHTML = notFound('お探しの店舗が見つかりません。', 'shops.html', 'ショップの一覧へ'); return; }
    document.title = `${s.name}｜${facility.name}`;
    const i = shops.indexOf(s), next = shops[(i + 1) % shops.length], prev = shops[(i + shops.length - 1) % shops.length];
    const showWeek = !s.paused && !s.closedNote;
    const render = () => {
      $('main').innerHTML = `
      <header class="banner" style="--c:${groundOf(s.id)}" data-shop="${esc(s.id)}">${flagSvg(s, { name: false })}<div class="wrap"><p>${esc(placeText(s))}　${esc(s.category)}</p><h1>${esc(s.name)}</h1></div></header>
      <p class="wrap small art-note">旗の絵はデザイン案の演出です。</p>
      <div class="wrap body shop-in">
        <div class="shop-lead"><p class="now-line">${status(s)}${s.paused ? '' : `<b class="hours">${esc(hoursText(s))}</b>`}</p><p class="lead">${esc(s.lead)}</p>${s.sub ? `<p class="small">${esc(s.sub)}</p>` : ''}<p>${esc(s.text)}</p>
          <p class="acts">${s.tel ? `<a class="btn" href="tel:${esc(s.tel.replaceAll('-', ''))}">電話 ${esc(s.tel)}</a>` : ''}<a class="${s.tel ? 'line-btn' : 'btn'}" href="index.html?at=${esc(s.id)}">3Dで店の前に立つ</a></p></div>
        <div><h2>店舗情報</h2><dl class="rows wide">${htmlRows([
          ['場所', `${esc(placeText(s))}<small><a class="link" href="floor.html?shop=${esc(s.id)}">フロアガイドで場所を見る</a></small>`],
          ['営業時間', s.paused ? `休業中<small>再開の時期は${s.tel ? '店舗にご確認ください' : '確認中です'}</small>` : `<b class="hours">${esc(hoursText(s))}</b>`],
          ...(s.paused ? [] : [['定休日', esc(closedText(s))]]),
          ...(s.lastOrder ? [['ラストオーダー', esc(s.lastOrder)]] : []),
          ...(s.seats ? [['席数', `${esc(s.seats)}席`]] : []),
          ...(s.pay.length ? [['お支払い', esc(s.pay.join('、'))]] : []),
          ...(s.tel ? [['電話', telLink(s.tel)]] : []),
          ...(s.url ? [['ウェブサイト', siteLink(s.url)]] : []),
        ])}</dl>
        ${s.tags.length ? `<h2>特徴</h2><p>${s.tags.map(esc).join('、')}</p>` : ''}
        ${showWeek ? `<h2>これから7日間の営業</h2><dl class="rows wide">${rows(weekHours(s).map((d) => [`${Number(d.ymd.slice(5, 7))}/${Number(d.ymd.slice(8))}(${weekdays[d.weekday]})`, d.closed ? '定休日' : hoursText(s)]))}</dl>` : ''}
        ${s.menu.length ? `<h2>メニュー</h2><dl class="rows wide">${rows(s.menu.map((m) => [m.name, yen(m.price)]))}</dl>` : ''}</div>
      </div>
      ${s.photo ? `<figure class="broad wrap"><img src="${photo(s.photo)}" alt="${esc(s.name)}の写真(イメージ)" onerror="this.parentNode.remove()"><figcaption>写真はイメージです(実際の店舗・商品の写真ではありません)</figcaption></figure>` : '<p class="wrap small">店舗の写真は準備中です</p>'}
      <nav class="neighbors" aria-label="ほかの店舗">${[[prev, '前の店'], [next, '次の店']].map(([x, t]) => `<a href="shop.html?id=${esc(x.id)}" style="--c:${groundOf(x.id)}" data-shop="${esc(x.id)}">${flagSvg(x, { name: false })}<span><small>${t}</small><strong>${esc(x.name)}</strong></span></a>`).join('')}</nav>
      <p class="wrap back"><a class="more" href="shops.html">ショップの一覧へ</a></p>`;
    };
    render(); onDemoChange(render); onTime(render);
  },

  floor() {
    const pick = findShop(param('shop')), start = param('floor') === '2' ? 2 : 1;
    const shade = (id, k) => `color-mix(in srgb, ${groundOf(id)}, #000 ${k}%)`, paint = Object.fromEntries(shops.map((s) => [s.id, [s.paused ? `url(#hatch-${s.id})` : groundOf(s.id), shade(s.id, 28), shade(s.id, 42)]]));
    const defs = shops.filter((s) => s.paused).map((s) => `<pattern id="hatch-${esc(s.id)}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="${groundOf(s.id)}"/><rect width="5" height="12" fill="${DYE.ki}"/></pattern>`).join('');
    $('flat').innerHTML = buildingSvg(plan, shops.map((s) => ({ ...s, category: s.id, mark: s.paused ? `${s.name} 休業中` : s.name })), paint, { wingNames: Object.fromEntries(facility.wings.map((w) => [w.id, w.name])) }).replace('>', `><defs>${defs}</defs>`);
    $('wings').innerHTML = wingRows();
    const floors = facility.floors.map((f) => f.floor);
    const render = () => {
      $('legend').innerHTML = [...floors].reverse().map((f) => `<section data-floor="${f}"><h2>${f}階</h2><ul>${onFloor(f).map((s) => `<li><a href="shop.html?id=${esc(s.id)}" data-id="${esc(s.id)}"${s.paused ? ' class="paused"' : ''} style="--c:${groundOf(s.id)}"><strong><b class="no">${shops.indexOf(s) + 1}</b>${esc(s.name)}</strong><span>${esc(wingName(s.wing))}</span>${status(s)}</a></li>`).join('')}${vacantOn(f).map((u) => `<li><a class="vacant" href="tenant.html" data-id="${esc(u.label)}"><strong>${esc(u.label)}</strong><span>${esc(wingName(u.wing))}</span><span class="status">空き区画</span></a></li>`).join('')}</ul></section>`).join('');
    };
    render(); onDemoChange(render); onTime(render);
    $('floor-list').innerHTML = [...facility.floors].reverse().map((f) => `<section class="pair" id="f${f.floor}"><h2>${esc(f.name)}</h2><p>${esc(f.text)}</p></section>`).join('');
    import('./stage.js').then(({ startPlan }) => startPlan({ box: $('plan'), list: $('legend'), tabs: $('floor-tabs'), floor: start, mark: pick?.id ?? null, onPick: (p) => { location.href = p.type === 'shop' ? `shop.html?id=${encodeURIComponent(p.id)}` : 'tenant.html'; } }));
  },

  news() {
    let tag = newsTags.includes(param('tag')) ? param('tag') : '';
    const render = () => {
      tabs($('tags'), [['', 'すべて'], ...newsTags.map((t) => [t, t])], tag, (v) => { tag = v; history.replaceState(null, '', `${location.pathname}${tag ? `?tag=${encodeURIComponent(tag)}` : ''}`); render(); });
      $('news-list').innerHTML = news.filter((n) => !tag || n.tag === tag).map(newsRow).join('');
    };
    render();
  },

  article() {
    const i = news.findIndex((n) => n.id === param('id'));
    if (i < 0) { $('main').innerHTML = notFound('お探しのお知らせが見つかりません。', 'news.html', 'お知らせの一覧へ'); return; }
    const n = news[i], side = (x, label) => (x ? `<a href="article.html?id=${esc(x.id)}"><small>${label}</small>${esc(x.title)}</a>` : '<span></span>');
    document.title = `${n.title}｜${facility.name}`;
    $('main').innerHTML = `${headBand('asagi', `<p><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time>　${esc(n.tag)}</p><h1 class="long">${esc(n.title)}</h1>`)}
      <article class="wrap body narrow article">${paras(n.body)}<nav class="pager" aria-label="前後のお知らせ">${side(news[i + 1], '前のお知らせ')}${side(news[i - 1], '次のお知らせ')}</nav><p><a class="more" href="news.html">お知らせの一覧へ</a></p></article>`;
  },

  access() { $('area').textContent = facility.area; $('access-list').innerHTML = accessRows(); },

  guide() {
    $('about').innerHTML = paras(facility.about); $('wings').innerHTML = wingRows(); $('hours-note').textContent = facility.hoursNote;
    $('services').innerHTML = rows(facility.services.map((v) => [v.name, v.text]));
    $('faq').innerHTML = faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('');
  },

  tenant() {
    const list = (items) => items.map((p) => `<li><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('');
    $('lead').textContent = tenant.lead; $('pending').textContent = tenant.pending; $('points').innerHTML = list(tenant.points);
    const cols = [['区画', (t) => `${wingName(t.wing)} ${t.floor}階　${t.name}`], ['広さ', (t) => t.area], ['用途', (t) => t.use], ['状況', (t) => t.status]].filter(([, get], i) => i === 0 || tenant.spaces.some((t) => get(t) != null));
    $('spaces-head').innerHTML = `<tr>${cols.map(([k]) => `<th scope="col">${k}</th>`).join('')}</tr>`;
    $('spaces').innerHTML = tenant.spaces.map((t) => `<tr>${cols.map(([, get], i) => (i ? `<td>${esc(get(t))}</td>` : `<th scope="row"><a class="link" href="contact.html?topic=出店のご相談">${esc(get(t))}</a></th>`)).join('')}</tr>`).join('');
    for (const key of ['support', 'steps']) { $(key).innerHTML = list(tenant[key]); $(`${key}-sec`).hidden = !tenant[key].length; }
    $('tenant-contact').innerHTML = `お電話　${telLink(facility.tel)}(受付 ${esc(facility.telHours)})<br>メール　<a class="link" href="mailto:${esc(facility.email)}">${esc(facility.email)}</a>`;
  },

  contact() {
    $('contact-info').innerHTML = htmlRows([
      ['お電話', `${telLink(facility.tel)}<small>受付 ${esc(facility.telHours)}</small>`], ['メール', `<a class="link" href="mailto:${esc(facility.email)}">${esc(facility.email)}</a>`],
      ['運営', `${esc(facility.operator.name)}<small>${esc(facility.operator.rep)}</small>`], ['所在地', `〒${esc(facility.zip)} ${esc(facility.address)}`],
    ]);
    const form = $('form'), topic = form.elements.topic;
    topic.innerHTML = `<option value="">選んでください</option>${contactTopics.map((t) => `<option>${esc(t)}</option>`).join('')}`;
    if (contactTopics.includes(param('topic'))) topic.value = param('topic');
    const fields = [
      ['topic', 'お問い合わせの種類', (v) => (v ? '' : 'お問い合わせの種類を選んでください。')],
      ['name', 'お名前', (v) => (v ? '' : 'お名前を入力してください。')],
      ['email', 'メールアドレス', (v) => (!v ? 'メールアドレスを入力してください。' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'メールアドレスの形式をご確認ください。')],
      ['tel', '電話番号', (v) => (!v || /^[0-9０-９+＋\-－ー−()（）\s]{9,20}$/.test(v) ? '' : '電話番号は数字とハイフンで入力してください。')],
      ['message', 'お問い合わせ内容', (v) => (v ? '' : 'お問い合わせ内容を入力してください。')],
    ];
    const show = (step) => { for (const id of ['step-form', 'step-confirm', 'step-done']) $(id).hidden = id !== step; $(step).querySelector('h2').focus(); $(step).scrollIntoView({ block: 'start' }); };
    const mark = (el, msg) => { $(`err-${el.name}`).textContent = msg; el.setAttribute('aria-invalid', String(Boolean(msg))); };
    form.addEventListener('submit', (e) => {
      e.preventDefault(); let first = null;
      for (const [name, , check] of fields) { const el = form.elements[name], msg = check(el.value.trim()); mark(el, msg); if (msg) first ??= el; }
      if (first) { first.focus(); return; }
      $('confirm-list').innerHTML = rows(fields.map(([name, label]) => [label, form.elements[name].value.trim() || '(未入力)'])); show('step-confirm');
    });
    form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true' && !fields.find(([n]) => n === e.target.name)[2](e.target.value.trim())) mark(e.target, ''); });
    $('back').addEventListener('click', () => show('step-form')); $('send').addEventListener('click', () => { form.reset(); show('step-done'); });
  },
};

const band = document.querySelector('.page-head');
if (band) $('waves').outerHTML = waves(...BANDS[[...band.classList].find((c) => BANDS[c])]);
pages[page]();
