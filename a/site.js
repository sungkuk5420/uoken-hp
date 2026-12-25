// 페이지마다 <body data-page="…"> 의 이름으로 아래 함수 하나가 돈다. 게재 내용은 전부 ../data.js 에서 온다.
import './chrome.js';
import { categories, contactTopics, facility, faq, news, newsTags, plan, shops, tenant } from '../data.js';
import { weekHours } from '../hours.js';
import { buildingSvg } from '../building.js';
import { categoryColors } from '../colors.js';
import { onDemoChange } from '../demo-state.js';
import { closedText, dateText, esc, findShop, hoursText, live, param, photo, placeText, todayText, weekdays, wingName, yen } from '../shared.js';

const $ = (id) => document.getElementById(id);
// [이름, 값, 작은 글] 줄. 값은 글자로 넣는다
const rows = (pairs) => pairs.map(([k, v, note]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${note ? `<small>${esc(note)}</small>` : ''}</dd>`).join('');
// 값이 이미 HTML 인 줄(링크가 든 값)
const htmlRows = (pairs) => pairs.map(([k, html]) => `<dt>${esc(k)}</dt><dd>${html}</dd>`).join('');
const no = (i) => String(i + 1).padStart(2, '0');
const mark = (s) => no(shops.indexOf(s));
const status = (s) => { const l = live(s); return `<span class="status" data-status="${l.status}">${esc(l.label)}</span>`; };
const telLink = (t) => `<a class="link" href="tel:${esc(t.replaceAll('-', ''))}">${esc(t)}</a>`;
const siteLink = (url) => `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">${/instagram\.com/.test(url) ? 'Instagram' : '公式サイト'}</a>`;
const PHOTO_NOTE = '写真はイメージです(実際の店舗・商品の写真ではありません)';

// 점포 사진. 사진이 없거나 못 불러오면 점포 이름과 분류를 쓴 남색 면이 남는다
const shopPhoto = (s, cls, alt = '') => `
  <figure class="photo ${cls}${s.photo ? '' : ' none'}">
    <span class="ph"><b>${esc(s.name)}</b>${esc(s.category)}　写真準備中</span>
    ${s.photo ? `<img src="${photo(s.photo)}" alt="${esc(alt)}" loading="lazy" onerror="this.parentNode.classList.add('none');this.remove()">` : ''}
  </figure>`;

// 점포가 있는 층. ふわふわ 처럼 두 층에 걸친 점포가 있어 평면 배치에서 찾는다
const floorsOf = (s) => [...new Set(plan.units.filter((u) => u.shop === s.id).map((u) => u.floor))];
const onFloor = (f) => shops.filter((s) => floorsOf(s).includes(f));
const floorNumbers = facility.floors.map((f) => f.floor); // 위층부터
const wingIds = facility.wings.map((w) => w.id);

const shopRow = (s) => `
  <li><a class="shop" href="shop.html?id=${esc(s.id)}">
    <span class="no" aria-hidden="true">${mark(s)}</span>
    <span><strong>${esc(s.name)}</strong><small>${esc(s.lead)}</small></span>
    <span class="meta">${esc(placeText(s))}　<br>${esc(s.category)}</span>
    ${status(s)}
  </a></li>`;
const shopCard = (s) => `
  <li><a class="card" href="shop.html?id=${esc(s.id)}">
    ${shopPhoto(s, '')}
    <span class="meta"><span class="no" aria-hidden="true">${mark(s)}</span>${esc(placeText(s))}　${esc(s.category)}</span>
    <strong>${esc(s.name)}</strong><small>${esc(s.lead)}</small>
    ${status(s)}
  </a></li>`;
const newsRow = (n) => `<li><a href="article.html?id=${esc(n.id)}"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span><span>${esc(n.title)}</span></a></li>`;
const accessRows = () => htmlRows([
  ['住所', `〒${esc(facility.zip)}<br>${esc(facility.address)}<small><a class="link" href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">Google マップで開く</a></small>`],
  ...facility.access.map((a) => [a.by, `${esc(a.text)}${a.note ? `<small>${esc(a.note)}</small>` : ''}`]),
  ['駐車場', esc(facility.parking)],
]);
// numbered 가 false 면 점포 번호를 쓰지 않는다(번호 목록을 함께 두지 않는 곳)
const building = (numbered = true, options = {}) => buildingSvg(plan, shops.map((s) => ({ ...s, mark: numbered ? mark(s) : '' })), categoryColors, { wingNames: Object.fromEntries(facility.wings.map((w) => [w.id, w.name])), ...options });
// 그림 옆의 번호 목록. 층마다 점포와 빈 구획을 늘어놓는다
const legend = () => floorNumbers.map((f) => {
  const vacant = plan.units.filter((u) => u.floor === f && u.kind === 'vacant' && !u.part);
  return `
    <div class="floor"><b>${f}F</b><ul>
      ${onFloor(f).map((s) => `<li><a href="shop.html?id=${esc(s.id)}"><i aria-hidden="true">${mark(s)}</i>${esc(s.name)}<small>${esc(wingName(s.wing))}　${esc(s.category)}${s.paused ? '　休業中' : ''}</small></a></li>`).join('')}
      ${vacant.map((u) => `<li><a class="vacant" href="tenant.html"><i aria-hidden="true">―</i>${esc(u.label)} 空き区画<small>${esc(wingName(u.wing))}　出店者募集中</small></a></li>`).join('')}
    </ul></div>`;
}).join('');
// 밑줄 탭 한 줄. 값이 '' 인 첫 칸이 "전부"다
const tabs = (el, items, current, onPick) => {
  el.innerHTML = items.map(([value, label]) => `<button type="button" data-v="${esc(value)}" aria-pressed="${String(value) === String(current)}">${esc(label)}</button>`).join('');
  el.onclick = (e) => { const b = e.target.closest('button'); if (b) onPick(b.dataset.v); };
};
const notFound = (what, href, label) => `<div class="body"><p>${what}</p><p><a class="more" href="${href}">${label}</a></p></div>`;
// 문장을 쉼표·마침표 뒤에서 줄을 바꾼다(세로쓰기 제목)
const lines = (text, at) => text.split(new RegExp(`(?<=${at})`)).map(esc).join('<br>');

const pages = {
  home() {
    const today = () => { $('today-count').textContent = `${shops.filter((s) => live(s).status === 'open').length}店舗 / 全${shops.length}店舗`; };
    const list = () => { $('cards').innerHTML = shops.map(shopRow).join(''); };
    $('hero-copy').innerHTML = lines(facility.copy, '、');
    $('hero-lead').innerHTML = lines(facility.lead, '。');
    $('today-date').textContent = todayText();
    // 가장 새 공지 한 건을 첫 화면 바로 아래에 보인다(임시 휴업 같은 알림이 묻히지 않게)
    $('today-news').textContent = news[0].title;
    $('today-news').href = `article.html?id=${news[0].id}`;
    $('about').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
    $('wings').innerHTML = rows(facility.wings.map((w) => [w.name, w.text]));
    $('building').innerHTML = building();
    $('floors').innerHTML = legend();
    $('news-list').innerHTML = news.slice(0, 3).map(newsRow).join('');
    $('access-list').innerHTML = accessRows();
    today(); list();
    onDemoChange(() => { today(); list(); });
  },

  shops() {
    // 조건은 주소에 남긴다(새로 고치거나 주소를 건네도 같은 목록이 보이게)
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
      render();
    };
    $('open-only').addEventListener('change', (e) => { state.open = e.target.checked; update(); });
    $('clear').addEventListener('click', () => { Object.assign(state, { cat: '', wing: '', open: false }); update(); });
    render();
    onDemoChange(render);
  },

  shop() {
    const s = findShop(param('id'));
    if (!s) { $('main').innerHTML = notFound('お探しの店舗が見つかりません。', 'shops.html', 'ショップの一覧へ'); return; }
    document.title = `${s.name}｜${facility.name}`;
    const now = new Date();
    // 정기 휴일을 아는 점포만 7일 표를 보인다(모르는 채로 그리면 매일 영업하는 것처럼 보인다)
    const showWeek = !s.paused && !s.closedNote;
    const others = shops.filter((x) => x.wing === s.wing && x !== s);
    const render = () => {
      $('main').innerHTML = `
        <ol class="crumb"><li><a href="index.html">トップ</a></li><li><a href="shops.html">ショップ</a></li><li>${esc(s.name)}</li></ol>
        ${shopPhoto(s, 'shop-photo', `${s.name}の写真(イメージ)`)}
        <p class="cap shop-cap">${s.photo ? PHOTO_NOTE : '店舗の写真は準備中です'}</p>
        <div class="detail">
          <header>
            <p class="meta">${esc(placeText(s))}　${esc(s.category)}</p>
            <h1>${esc(s.name)}</h1>
            ${s.sub ? `<p class="subname">${esc(s.sub)}</p>` : ''}
            ${status(s)}
            <p class="lead">${esc(s.lead)}</p>
          </header>
          <div>
            <p>${esc(s.text)}</p>
            <h2>店舗情報</h2>
            <dl class="wide">${htmlRows([
              ['場所', `${esc(placeText(s))}<small><a class="link" href="floor.html">フロアガイドで場所を見る</a></small>`],
              ['営業時間', s.paused ? `休業中<small>再開の時期は${s.tel ? '店舗にご確認ください' : '確認中です'}</small>` : esc(hoursText(s))],
              ...(s.paused ? [] : [['定休日', esc(closedText(s))]]),
              ...(s.lastOrder ? [['ラストオーダー', esc(s.lastOrder)]] : []),
              ...(s.seats ? [['席数', `${esc(s.seats)}席`]] : []),
              ...(s.pay.length ? [['お支払い', esc(s.pay.join('、'))]] : []),
              ...(s.tel ? [['電話', telLink(s.tel)]] : []),
              ...(s.url ? [['ウェブサイト', siteLink(s.url)]] : []),
            ])}</dl>
            ${s.tags.length ? `<h2>特徴</h2><ul class="tags">${s.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
            ${showWeek ? `<h2>これから7日間の営業</h2>
            <ul class="week">${weekHours(s, now).map((d, i) => `<li class="${i ? '' : 'is-today'}${d.closed ? ' off' : ''}"><span>${i ? `${Number(d.ymd.slice(5, 7))}/${Number(d.ymd.slice(8))}(${weekdays[d.weekday]})` : '本日'}</span><span>${d.closed ? '定休日' : esc(hoursText(s))}</span></li>`).join('')}</ul>` : ''}
            ${s.menu.length ? `<h2>メニュー</h2><ul class="menu-list">${s.menu.map((m) => `<li><span>${esc(m.name)}</span><span>${esc(yen(m.price))}</span></li>`).join('')}</ul>` : ''}
            ${others.length ? `<h2>${esc(wingName(s.wing))}のほかの店舗</h2><ul class="shops">${others.map(shopRow).join('')}</ul>` : ''}
          </div>
        </div>
        <p class="back"><a class="more" href="shops.html">ショップの一覧へ</a></p>`;
    };
    render();
    onDemoChange(render);
  },

  floor() {
    $('building').innerHTML = building();
    $('legend').innerHTML = legend();
    $('wings').innerHTML = rows(facility.wings.map((w) => [w.name, w.text]));
    const render = () => {
      $('floor-list').innerHTML = facility.floors.map((f) => {
        const vacant = tenant.spaces.filter((t) => t.floor === f.floor);
        return `
        <section class="sec" id="f${esc(f.floor)}">
          <header><p class="label">${esc(f.floor)}F<i>Floor ${esc(f.floor)}</i></p><h2>${esc(f.name)}</h2><p class="lede">${esc(f.text)}</p></header>
          <div>
            <ul class="shops">${onFloor(f.floor).map(shopRow).join('')}</ul>
            ${vacant.length ? `<ul class="shops vacant-list">${vacant.map((t) => `<li><a class="shop" href="tenant.html"><span class="no" aria-hidden="true">―</span><span><strong>${esc(t.name)}</strong><small>${esc(t.status)}　出店者を募集しています</small></span><span class="meta">${esc(wingName(t.wing))} ${esc(t.floor)}階</span><span class="status">出店のご案内</span></a></li>`).join('')}</ul>` : ''}
          </div>
        </section>`;
      }).join('');
    };
    render();
    onDemoChange(render);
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
    // 목록은 새 것이 위라서 앞 번호가 더 새 공지다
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
    $('access-list').innerHTML = accessRows();
    $('map').innerHTML = `<iframe title="${esc(facility.name)}の地図(Google マップ)" src="https://www.google.com/maps?q=${encodeURIComponent(facility.address)}&amp;hl=ja&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  },

  guide() {
    $('about').innerHTML = facility.about.map((p) => `<p>${esc(p)}</p>`).join('');
    $('wings').innerHTML = rows(facility.wings.map((w) => [w.name, w.text]));
    $('hours-note').textContent = facility.hoursNote;
    $('services').innerHTML = rows(facility.services.map((v) => [v.name, v.text]));
    $('faq').innerHTML = faq.map((f, i) => `<li><span class="no" aria-hidden="true">Q${i + 1}</span><div><strong>${esc(f.q)}</strong><p>${esc(f.a)}</p></div></li>`).join('');
  },

  tenant() {
    const list = (items) => items.map((p, i) => `<li><span class="no" aria-hidden="true">${no(i)}</span><div><strong>${esc(p.title)}</strong><p>${esc(p.text)}</p></div></li>`).join('');
    $('lead').textContent = tenant.lead;
    $('pending').textContent = tenant.pending;
    $('points').innerHTML = list(tenant.points);
    // 값이 하나도 없는 열(広さ・用途 등)은 열째 숨긴다
    const cols = [['区画', (t) => `${wingName(t.wing)} ${t.floor}階　${t.name}`], ['広さ', (t) => t.area], ['用途', (t) => t.use], ['状況', (t) => t.status]]
      .filter(([, get], i) => i === 0 || tenant.spaces.some((t) => get(t) != null));
    $('spaces-head').innerHTML = `<tr>${cols.map(([k]) => `<th scope="col">${k}</th>`).join('')}</tr>`;
    $('spaces').innerHTML = tenant.spaces.map((t) => `<tr>${cols.map(([, get], i) => (i ? `<td>${esc(get(t))}</td>` : `<th scope="row">${esc(get(t))}</th>`)).join('')}</tr>`).join('');
    $('building').innerHTML = building(false, { vacantHref: 'contact.html?topic=出店のご相談' });
    // 내용이 없는 절은 제목까지 숨긴 채로 둔다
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
    // [칸 이름, 화면에 보이는 이름, 틀렸을 때의 글(맞으면 '')]
    const fields = [
      ['topic', 'お問い合わせの種類', (v) => (v ? '' : 'お問い合わせの種類を選んでください。')],
      ['name', 'お名前', (v) => (v ? '' : 'お名前を入力してください。')],
      ['email', 'メールアドレス', (v) => (!v ? 'メールアドレスを入力してください。' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'メールアドレスの形式をご確認ください。')],
      ['tel', '電話番号', (v) => (!v || /^[0-9０-９+＋\-－ー−()（）\s]{9,20}$/.test(v) ? '' : '電話番号は数字とハイフンで入力してください。')],
      ['message', 'お問い合わせ内容', (v) => (v ? '' : 'お問い合わせ内容を入力してください。')],
    ];
    const show = (step) => {
      for (const id of ['step-form', 'step-confirm', 'step-done']) $(id).hidden = id !== step;
      // 화면이 바뀐 것을 읽어 주고 맨 위부터 보이게 한다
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
