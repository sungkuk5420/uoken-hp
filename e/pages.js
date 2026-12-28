import { categories, contactTopics, facility, faq, news, newsTags, plan, shops, tenant } from '../data.js';
import { weekHours } from '../hours.js';
import { onDemoChange } from '../demo-state.js';
import { closedText, dateText, esc, findShop, hoursText, live, photo, placeText, todayText, weekdays, wingName, yen } from '../shared.js';

const $ = (id) => document.getElementById(id);
export const PHOTO_NOTE = '写真はイメージです(実際の店舗・商品の写真ではありません)';
const nameOf = (s) => esc(s.name).replace(/([ァ-ヶー])(?=[一-龠])|([一-龠])(?=[ァ-ヶ])/g, '$&<wbr>');
const no = (s) => String(shops.indexOf(s) + 1);
const floorsOf = (s) => [...new Set(plan.units.filter((u) => u.shop === s.id).map((u) => u.floor))];
const onFloor = (f) => shops.filter((s) => floorsOf(s).includes(f));
const shopHref = (s) => `shop.html?id=${encodeURIComponent(s.id)}`;
const status = (s) => { const l = live(s); return `<span class="status" data-shop="${esc(s.id)}" data-status="${l.status}">${esc(l.label)}</span>`; };
const refreshStatus = () => document.querySelectorAll('.status[data-shop]').forEach((el) => { const l = live(findShop(el.dataset.shop)); el.dataset.status = l.status; el.textContent = l.label; });
const tel = (t) => `<a href="tel:${esc(t.replaceAll('-', ''))}">${esc(t)}</a>`;
const mail = `<a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a>`;
const out = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`;
const siteLink = (url) => out(url, /instagram\.com/.test(url) ? 'Instagram' : '公式サイト');
const dl = (pairs, cls = '') => `<dl class="rows ${cls}">${pairs.map(([k, html]) => `<div><dt>${esc(k)}</dt><dd>${html}</dd></div>`).join('')}</dl>`;
const go = (href, label) => `<a class="go" href="${href}"><span>${label}</span></a>`;
const paras = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');
const phrases = (text) => text.split(/(?<=[、。])/).map((t) => `<span class="ph">${esc(t)}</span>`).join('');
const picture = (s, eager) => (s.photo
  ? `<img src="${photo(s.photo)}" alt="" ${eager ? '' : 'loading="lazy"'} decoding="async">`
  : `<span class="nophoto"><b>${esc(s.name)}</b>写真準備中</span>`);
const accessRows = () => dl([
  ['住所', `〒${esc(facility.zip)}<br>${esc(facility.address)}<small>${out(facility.mapUrl, 'Google マップで開く')}</small>`],
  ...facility.access.map((a) => [a.by, `${esc(a.text)}${a.note ? `<small>${esc(a.note)}</small>` : ''}`]),
  ['駐車場', esc(facility.parking)],
]);
const newsList = (list) => `<ul class="news">${list.map((n) => `<li><a href="article.html?id=${esc(n.id)}"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span><span class="t">${esc(n.title)}</span></a></li>`).join('')}</ul>`;
const wings = () => dl(facility.wings.map((w) => [w.name, esc(w.text)]));
const shopRows = (list) => `<ul class="lines">${list.map((s) => `<li><a href="${shopHref(s)}"><span class="n" aria-hidden="true">${no(s)}</span><span class="nm">${esc(s.name)}<small>${esc(placeText(s))}　${esc(s.category)}</small></span>${status(s)}</a></li>`).join('')}</ul>`;

const page = ({ title, lead = '', more = '', stage = '', body, color, cls = '' }) => `
  <section class="stage ${cls}" data-stage>
    <div class="stage-copy"><h1 tabindex="-1">${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${more}</div>${stage}
  </section>
  <div class="sheet" style="--sheet:var(--${color})">${body}</div>`;
const part = (title, body, cls = '') => `<section class="part ${cls}">${title ? `<h2>${title}</h2>` : ''}<div>${body}</div></section>`;
const missing = (what, href, label) => ({ title: what, view: 'night', html: page({ title: what, body: part('', go(href, label)), color: 'kohaku' }) });
const toggles = (name, label, items, current) => `<div class="toggles" role="group" aria-label="${label}" data-for="${name}">${items.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(current)}">${esc(t)}</button>`).join('')}</div>`;

function home() {
  const step = (view, inner, cls = '', back = '') => `<section class="step ${cls}" data-view="${view}"><div class="copy">${inner}</div>${back}</section>`;
  const openCount = () => `${shops.filter((s) => live(s).status === 'open').length}店舗 / 全${shops.length}店舗`;
  const [w1, w2] = facility.wings;
  const html = `
    <section class="step hero" data-view="hero">
      <h1 class="title" id="title" tabindex="-1" aria-label="${esc(facility.copy)}">${phrases(facility.copy)}</h1>
      <div class="hero-foot">
        <p class="lead">${go('floor.html', 'フロアガイド')}</p>
        <dl class="today">
          <div><dt>本日</dt><dd id="day">${esc(todayText())}</dd></div>
          <div><dt>営業中</dt><dd><a href="shops.html?open=1" id="count">${openCount()}</a></dd></div>
          <div><dt>お知らせ</dt><dd><a href="article.html?id=${esc(news[0].id)}">${esc(news[0].title)}</a></dd></div>
        </dl>
      </div>
    </section>
    ${step('gate', `<h2>${esc(facility.name)}について</h2>${paras(facility.about)}`)}
    ${step('west', `<h2 class="big">${esc(w1.name)}</h2><p>${esc(w1.text)}</p>`)}
    ${step('main', `<h2 class="big">${esc(w2.name)}</h2><p>${esc(w2.text)}</p>`)}
    ${step('open', `<h2>フロアガイド</h2>${dl(facility.floors.map((f) => [f.name, esc(f.text)]))}
      <p class="links">${go('floor.html', 'フロアごとに見る')}${go('../demo/tour/', '3D で館内を見る')}</p>
      <p class="fine only-gl">配置図と現地の映像をもとにした略図です。寸法は目安です。休業中の店舗は灯りが消えています。斜線の区画は空き区画です。</p>`, 'labels')}
    ${shops.map((s, i) => step(`noren${i}`, `
      ${i ? '' : '<h2 class="over">ショップ</h2>'}
      <h3><a href="${shopHref(s)}">${nameOf(s)}</a></h3>
      <p class="say">${esc(s.lead)}</p>
      <p class="facts"><span>${esc(placeText(s))}</span><span>${esc(s.category)}</span>${s.paused ? '' : `<span>${esc(hoursText(s))}</span>`}${status(s)}</p>
      ${go(shopHref(s), '店舗のページへ')}`, 'shop', `<div class="nogl-photo">${picture(s)}</div>`)).join('')}
    ${step('news', `<h2>お知らせ</h2>${newsList(news.slice(0, 3))}${go('news.html', 'お知らせの一覧')}`)}
    ${step('access', `<h2>アクセス</h2>${accessRows()}${go('access.html', 'アクセスと駐車場')}`)}
    ${step('tenant', `<h2>出店をお考えの方へ</h2><p>${esc(tenant.lead)}西館2階の空き区画をご案内します。</p>${go('tenant.html', '出店のご案内')}`)}
    ${step('end', `<p class="links wide">${go('shops.html', 'ショップの一覧')}${go('guide.html', '施設案内')}${go('contact.html', 'お問い合わせ')}</p>`, 'last')}`;
  return { title: `${facility.name}｜沼津港`, home: true, html, ready: (on) => on(() => { $('day').textContent = todayText(); $('count').textContent = openCount(); refreshStatus(); }) };
}

function shopsPage(q) {
  const wingIds = facility.wings.map((w) => w.id);
  const state = { cat: categories.includes(q.get('cat')) ? q.get('cat') : '', wing: wingIds.includes(q.get('wing')) ? q.get('wing') : '', open: q.get('open') === '1' };
  const card = (s) => `<li><a class="card" href="${shopHref(s)}"><span class="pic">${picture(s)}</span><span class="n" aria-hidden="true">${no(s)}</span><strong>${nameOf(s)}</strong><span class="say">${esc(s.lead)}</span><span class="facts"><span>${esc(placeText(s))}</span><span>${esc(s.category)}</span>${status(s)}</span></a></li>`;
  const html = page({
    title: 'ショップ', lead: '西館と本館の店舗のご案内です。営業時間は店舗ごとに異なります。定休日は各店舗にご確認ください。', color: 'akebono',
    body: `<div class="filters">${toggles('cat', 'カテゴリで絞り込む', [['', 'すべて'], ...categories.map((c) => [c, c])], state.cat)}
      ${toggles('wing', '建物で絞り込む', [['', '全館'], ...facility.wings.map((w) => [w.id, w.name])], state.wing)}
      <label class="check"><input type="checkbox" id="open-only"${state.open ? ' checked' : ''}>営業中の店舗のみ</label>
      <p class="count" id="count" aria-live="polite"></p></div>
      <ul class="cards" id="cards"></ul>
      <p class="empty" id="empty" hidden>条件に合う店舗がありません。<button type="button" class="plainbtn" id="clear">条件をすべて外す</button></p>
      <p class="fine">${PHOTO_NOTE}</p>`,
  });
  const ready = (on) => {
    const render = () => {
      const hit = shops.filter((s) => (!state.cat || s.category === state.cat) && (!state.wing || s.wing === state.wing) && (!state.open || live(s).status === 'open'));
      document.querySelectorAll('.toggles button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state[b.parentNode.dataset.for])));
      $('open-only').checked = state.open; $('count').textContent = `${hit.length}店舗`;
      $('cards').innerHTML = hit.map(card).join(''); $('empty').hidden = hit.length > 0;
    };
    const update = () => {
      const next = new URLSearchParams();
      if (state.cat) next.set('cat', state.cat);
      if (state.wing) next.set('wing', state.wing);
      if (state.open) next.set('open', '1');
      history.replaceState(history.state, '', `${location.pathname}${next.size ? `?${next}` : ''}`);
      render();
    };
    document.querySelector('.filters').addEventListener('click', (e) => { const b = e.target.closest('.toggles button'); if (b) { state[b.parentNode.dataset.for] = b.dataset.v; update(); } });
    $('open-only').addEventListener('change', (e) => { state.open = e.target.checked; update(); });
    $('clear').addEventListener('click', () => { Object.assign(state, { cat: '', wing: '', open: false }); update(); document.querySelector('.toggles button').focus(); });
    render();
    on(render);
  };
  return { title: `ショップ｜${facility.name}`, view: 'shops', html, ready };
}

function shopPage(q) {
  const s = findShop(q.get('id'));
  if (!s) return missing('お探しの店舗が見つかりません。', 'shops.html', 'ショップの一覧へ');
  const others = shops.filter((x) => x.wing === s.wing && x !== s), showWeek = !s.paused && !s.closedNote;
  const i = shops.indexOf(s), next = shops[(i + 1) % shops.length];
  const html = page({
    title: nameOf(s), lead: `${s.sub ? `${esc(s.sub)}<br>` : ''}${esc(placeText(s))}　${esc(s.category)}`, color: 'kohaku', cls: 'on-shop',
    more: `<p class="facts">${s.paused ? '' : `<b class="clock">${esc(hoursText(s))}</b>`}${status(s)}${s.tel ? tel(s.tel) : ''}</p>`,
    stage: `<div class="nogl-photo">${picture(s, true)}</div>`,
    body: `${part('', `<p class="intro">${esc(s.lead)}</p><p>${esc(s.text)}</p><p>${status(s)}</p>`)}
      ${part('店舗情報', dl([
    ['場所', `${esc(placeText(s))}<small><a href="floor.html?shop=${esc(s.id)}">フロアガイドで場所を見る</a></small>`],
    ['営業時間', s.paused ? `休業中<small>再開の時期は${s.tel ? '店舗にご確認ください' : '確認中です'}</small>` : `<b class="clock">${esc(hoursText(s))}</b>`],
    ...(s.paused ? [] : [['定休日', esc(closedText(s))]]),
    ...(s.lastOrder ? [['ラストオーダー', esc(s.lastOrder)]] : []),
    ...(s.seats ? [['席数', `${esc(s.seats)}席`]] : []),
    ...(s.pay.length ? [['お支払い', esc(s.pay.join('、'))]] : []),
    ...(s.tel ? [['電話', tel(s.tel)]] : []),
    ...(s.url ? [['ウェブサイト', siteLink(s.url)]] : []),
  ]))}
      ${s.tags.length ? part('特徴', `<p>${s.tags.map(esc).join('　')}</p>`) : ''}
      ${showWeek ? part('これから7日間の営業', dl(weekHours(s).map((d, k) => [k ? `${Number(d.ymd.slice(5, 7))}/${Number(d.ymd.slice(8))}(${weekdays[d.weekday]})` : '本日', d.closed ? '定休日' : esc(hoursText(s))]))) : ''}
      ${s.menu.length ? part('メニュー', dl(s.menu.map((m) => [m.name, esc(yen(m.price))]))) : ''}
      ${part(`${esc(wingName(s.wing))}のほかの店舗`, shopRows(others))}
      <p class="links wide">${go(shopHref(next), `次の店舗　${esc(next.name)}`)}${go('shops.html', 'ショップの一覧へ')}</p>
      <p class="fine">${s.photo ? PHOTO_NOTE : '店舗の写真は準備中です'}</p>`,
  });
  return { title: `${s.name}｜${facility.name}`, view: `front${i}`, html, ready: (on) => on(refreshStatus) };
}

function floorPage() {
  const list = facility.floors.map((f) => {
    const vacant = tenant.spaces.filter((t) => t.floor === f.floor);
    return part(esc(f.name), `<p class="intro">${esc(f.text)}</p>${shopRows(onFloor(f.floor))}
      ${vacant.length ? `<ul class="lines">${vacant.map((t) => `<li><a href="tenant.html"><span class="n" aria-hidden="true">—</span><span class="nm">${esc(t.name)}<small>${esc(wingName(t.wing))} ${esc(t.floor)}階　出店者を募集しています</small></span><span class="status">${esc(t.status)}</span></a></li>`).join('')}</ul>` : ''}`);
  }).join('');
  const html = page({
    title: 'フロアガイド', lead: '西館と本館、2つの建物の1階と2階。どこに何があるかをご案内します。', color: 'asagi', cls: 'on-floor labels',
    stage: `<div class="turner" id="turner"></div><div class="floor-bar">${toggles('floor', '階をえらぶ', [['', 'すべて'], ...facility.floors.map((f) => [f.floor, f.name])], '')}<p>左右に動かすと、向きが変わります。</p></div>`,
    body: `${list}${part('建物', wings())}
      <p class="links wide">${go('../demo/tour/', '3D で館内を見る')}</p>
      <p class="fine only-gl">配置図と現地の映像をもとにした略図です。区画の大きさと高さは目安です。休業中の店舗は灯りが消えています。斜線の区画は空き区画、灰色の区画は関係者のみの場所です。</p>`,
  });
  return { title: `フロアガイド｜${facility.name}`, view: 'floor', html, floor: true, ready: (on) => on(refreshStatus) };
}

function newsPage(q) {
  let tag = newsTags.includes(q.get('tag')) ? q.get('tag') : '';
  const html = page({ title: 'お知らせ', lead: 'イベント、臨時休業、営業時間の変更をお知らせします。', color: 'kohaku', body: `<div class="filters">${toggles('tag', '種類で絞り込む', [['', 'すべて'], ...newsTags.map((t) => [t, t])], tag)}</div><div id="list"></div>` });
  const ready = () => {
    const render = () => { $('list').innerHTML = newsList(news.filter((n) => !tag || n.tag === tag)); document.querySelectorAll('.toggles button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === tag))); };
    document.querySelector('.toggles').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tag = b.dataset.v; history.replaceState(history.state, '', `${location.pathname}${tag ? `?tag=${encodeURIComponent(tag)}` : ''}`); render(); });
    render();
  };
  return { title: `お知らせ｜${facility.name}`, view: 'letter', html, ready };
}

function articlePage(q) {
  const i = news.findIndex((n) => n.id === q.get('id')), n = news[i];
  if (!n) return missing('お探しのお知らせが見つかりません。', 'news.html', 'お知らせの一覧へ');
  const side = (x, label) => (x ? `<a class="side" href="article.html?id=${esc(x.id)}"><small>${label}</small>${esc(x.title)}</a>` : '');
  const html = page({
    title: esc(n.title), lead: `<time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time>　${esc(n.tag)}`, color: 'kohaku', cls: 'small-title',
    body: `${part('', `<div class="article">${paras(n.body)}</div>`)}<nav class="sides" aria-label="前後のお知らせ">${side(news[i + 1], '前のお知らせ')}${side(news[i - 1], '次のお知らせ')}</nav><p class="links wide">${go('news.html', 'お知らせの一覧へ')}</p>`,
  });
  return { title: `${n.title}｜${facility.name}`, view: 'letter', html };
}

const accessPage = () => ({
  title: `アクセス｜${facility.name}`, view: 'place',
  html: page({
    title: 'アクセス', lead: `${esc(facility.area)}。お車でも、沼津駅からのバスでも。`, color: 'asagi',
    body: `${part('', accessRows())}<div class="pair"><figure><img src="../photos/hero.jpg" alt="沼津港の遠景" loading="lazy"><figcaption>沼津港の遠景</figcaption></figure><figure><img src="../photos/gate.jpg" alt="沼津港の大型展望水門 びゅうお" loading="lazy"><figcaption>沼津港の大型展望水門 びゅうお</figcaption></figure></div>`,
  }),
});

const guidePage = () => ({
  title: `施設案内｜${facility.name}`, view: 'guide', ready: (on) => on(refreshStatus),
  html: page({
    title: '施設案内', lead: '館内の設備と、よくいただくご質問をまとめました。', color: 'akebono',
    body: `${part(`${esc(facility.name)}について`, `${paras(facility.about)}${wings()}`)}
      ${part('営業時間', `<p>${esc(facility.hoursNote)}</p>${dl(shops.map((s) => [s.name, `${s.paused ? '' : `<b class="clock">${esc(hoursText(s))}</b>`}${status(s)}`]), 'hours')}${go('shops.html', 'ショップの一覧')}`)}
      ${part('館内の設備', dl(facility.services.map((v) => [v.name, esc(v.text)])))}
      ${part('よくあるご質問', `<div class="faq">${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>${go('contact.html', 'お問い合わせ')}`)}`,
  }),
});

function tenantPage() {
  const list = (items) => `<ol class="points">${items.map((p) => `<li><strong>${esc(p.title)}</strong><p>${esc(p.text)}</p></li>`).join('')}</ol>`;
  const href = 'contact.html?topic=出店のご相談';
  const cols = [['区画', (t) => `${wingName(t.wing)} ${t.floor}階　${t.name}`], ['広さ', (t) => t.area], ['用途', (t) => t.use], ['状況', (t) => t.status]].filter(([, get], i) => i === 0 || tenant.spaces.some((t) => get(t) != null));
  return {
    title: `出店のご案内｜${facility.name}`, view: 'vacant', hot: tenant.spaces.map((t) => `${t.wing}/${t.name}`),
    html: page({
      title: '出店のご案内', lead: esc(tenant.lead), color: 'akebono', cls: 'high',
      body: `${part('', `<p class="intro">${esc(tenant.pending)}</p>`)}
        ${part(`${esc(facility.name)}の特長`, list(tenant.points))}
        ${part('募集区画', `<table><thead><tr>${cols.map(([k]) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${tenant.spaces.map((t) => `<tr>${cols.map(([, get], i) => (i ? `<td>${esc(get(t))}</td>` : `<th scope="row"><a href="${href}">${esc(get(t))}</a></th>`)).join('')}</tr>`).join('')}</tbody></table>${go('floor.html', 'フロアガイドで場所を見る')}<p class="fine only-gl">上の画面で赤く示した2階の区画が、募集中の空き区画です。</p>`)}
        ${tenant.support.length ? part('出店後のサポート', list(tenant.support)) : ''}
        ${tenant.steps.length ? part('開店までの流れ', list(tenant.steps)) : ''}
        ${part('まずは、ご相談ください。', `<p>業種とご希望の広さをお知らせください。</p>${dl([['お電話', `${tel(facility.tel)}<small>受付 ${esc(facility.telHours)}</small>`], ['メール', mail]])}${go(href, '出店のご相談はこちら')}`)}`,
    }),
  };
}

function contactPage(q) {
  const field = (id, label, input, need = true) => `<div class="field"><label for="f-${id}">${label}${need ? '<em>必須</em>' : ''}</label>${input}<p class="err" id="err-${id}"></p></div>`;
  const at = (id, extra = '') => `id="f-${id}" name="${id}" aria-describedby="err-${id}" ${extra}`;
  const html = page({
    title: 'お問い合わせ', lead: '施設や店舗について、出店のご相談、取材・撮影についてのお問い合わせはこちらへ。', color: 'asagi',
    body: `${part('お電話・メール', dl([
      ['お電話', `${tel(facility.tel)}<small>受付 ${esc(facility.telHours)}</small>`], ['メール', mail],
      ['運営', `${esc(facility.operator.name)}<small>${esc(facility.operator.rep)}</small>`], ['所在地', `〒${esc(facility.zip)} ${esc(facility.address)}`]]))}
    <section class="part" id="step-form"><h2 tabindex="-1">フォームでのお問い合わせ</h2><div><form id="form" novalidate>
      ${field('topic', 'お問い合わせの種類', `<select ${at('topic')}><option value="">選んでください</option>${contactTopics.map((t) => `<option>${esc(t)}</option>`).join('')}</select>`)}
      ${field('name', 'お名前', `<input ${at('name', 'autocomplete="name"')}>`)}
      ${field('email', 'メールアドレス', `<input type="email" inputmode="email" ${at('email', 'autocomplete="email"')}>`)}
      ${field('tel', '電話番号', `<input type="tel" inputmode="tel" ${at('tel', 'autocomplete="tel"')}>`, false)}
      ${field('message', 'お問い合わせ内容', `<textarea rows="6" ${at('message')}></textarea>`)}
      <button class="btn" type="submit">確認する</button></form></div></section>
    <section class="part" id="step-confirm" hidden><h2 tabindex="-1">ご入力内容の確認</h2><div><div id="confirm"></div><p class="links"><button class="btn ghost" type="button" id="back">修正する</button><button class="btn" type="button" id="send">送信する</button></p></div></section>
    <section class="part" id="step-done" hidden><h2 tabindex="-1">お問い合わせを受け付けました</h2><div><p>デモのため、実際には送信されていません。</p>${go('./', 'トップへ戻る')}</div></section>`,
  });
  const ready = () => {
    const form = $('form');
    if (contactTopics.includes(q.get('topic'))) form.elements.topic.value = q.get('topic');
    const fields = [
      ['topic', 'お問い合わせの種類', (v) => (v ? '' : 'お問い合わせの種類を選んでください。')],
      ['name', 'お名前', (v) => (v ? '' : 'お名前を入力してください。')],
      ['email', 'メールアドレス', (v) => (!v ? 'メールアドレスを入力してください。' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'メールアドレスの形式をご確認ください。')],
      ['tel', '電話番号', (v) => (!v || /^[0-9０-９+＋\-－ー−()（）\s]{9,20}$/.test(v) ? '' : '電話番号は数字とハイフンで入力してください。')],
      ['message', 'お問い合わせ内容', (v) => (v ? '' : 'お問い合わせ内容を入力してください。')],
    ];
    const value = (name) => form.elements[name].value.trim();
    const mark = (name, msg) => { $(`err-${name}`).textContent = msg; form.elements[name].setAttribute('aria-invalid', String(Boolean(msg))); };
    const show = (id) => { for (const k of ['step-form', 'step-confirm', 'step-done']) $(k).hidden = k !== id; $(id).scrollIntoView({ block: 'start' }); $(id).querySelector('h2').focus({ preventScroll: true }); };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = fields.filter(([name, , check]) => { const msg = check(value(name)); mark(name, msg); return msg; });
      if (bad.length) { form.elements[bad[0][0]].focus(); return; }
      $('confirm').innerHTML = dl(fields.map(([name, label]) => [label, esc(value(name) || '(未入力)').replaceAll('\n', '<br>')]));
      show('step-confirm');
    });
    form.addEventListener('input', (e) => { const f = fields.find(([name]) => name === e.target.name); if (e.target.getAttribute('aria-invalid') === 'true' && !f[2](value(f[0]))) mark(f[0], ''); });
    $('back').addEventListener('click', () => show('step-form'));
    $('send').addEventListener('click', () => { form.reset(); show('step-done'); });
  };
  return { title: `お問い合わせ｜${facility.name}`, view: 'night', html, ready };
}

const PAGES = { 'index.html': home, 'shops.html': shopsPage, 'shop.html': shopPage, 'floor.html': floorPage, 'news.html': newsPage, 'article.html': articlePage, 'access.html': accessPage, 'guide.html': guidePage, 'tenant.html': tenantPage, 'contact.html': contactPage };
const fileOf = (url) => url.pathname.split('/').pop() || 'index.html';
export const isPage = (url) => url.origin === location.origin && new URL('.', url).pathname === new URL('.', import.meta.url).pathname && Object.hasOwn(PAGES, fileOf(url));
export const pageOf = (url) => PAGES[fileOf(url)](url.searchParams);
let refresh = null;
export const setRefresh = (fn) => { refresh = fn; };
onDemoChange(() => refresh?.());
const keepFocus = (draw) => {
  const el = document.activeElement, href = el?.getAttribute('href'), same = () => [...document.querySelectorAll('main a')].filter((a) => a.getAttribute('href') === href), i = same().indexOf(el);
  draw();
  if (href && !el.isConnected) same()[i]?.focus({ preventScroll: true });
};
export const onTime = (draw) => {
  const key = () => todayText() + shops.map((s) => live(s).label).join('|');
  let was = key();
  const wait = () => setTimeout(() => { const k = key(); if (k !== was) { was = k; keepFocus(draw); } wait(); }, 60000 - (Date.now() % 60000) + 50);
  wait();
};
onTime(() => refresh?.());
