import { news } from '../data.js';
import { esc, param, dateText } from '../shared.js';
import { mountChrome, reveal } from './site.js';

mountChrome();
const root = document.getElementById('art');
const i = news.findIndex((n) => n.id === param('id'));

if (i < 0) {
  document.title = 'お知らせが見つかりません｜潮さい市場';
  root.innerHTML = `<div class="notfound">
    <span class="kicker">Not found</span>
    <h1 class="h2">お探しのお知らせが見つかりません</h1>
    <p class="sub">掲載が終了したか、アドレスが変わった可能性があります。</p>
    <a class="go" href="news.html">お知らせ一覧へ</a>
  </div>`;
} else {
  const n = news[i];
  // news 는 새 것이 위에 있다: 앞(새 것)은 i-1, 뒤(오래된 것)는 i+1
  const newer = news[i - 1];
  const older = news[i + 1];
  document.title = `${n.title}｜お知らせ｜潮さい市場`;
  const link = (x, cls, label) => x
    ? `<a class="${cls}" href="article.html?id=${encodeURIComponent(x.id)}"><small>${label}</small><b>${esc(x.title)}</b></a>`
    : `<span class="${cls}"><small>${label}</small><b class="sub">ありません</b></span>`;
  root.innerHTML = `
  <article class="article">
    <header class="page-head" style="border:0;padding-bottom:0">
      <ol class="crumb" aria-label="現在の位置"><li><a href="index.html">トップ</a></li><li><a href="news.html">お知らせ</a></li><li aria-current="page">本文</li></ol>
      <p class="news-meta"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span></p>
      <h1 class="h2" style="margin-top:18px;view-transition-name:news-${esc(n.id.replace(/[^a-z0-9-]/gi, ''))}">${esc(n.title)}</h1>
    </header>
    <div class="article-body rv">${n.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    <nav class="pager" aria-label="前後のお知らせ">
      ${link(older, 'prev', '← 前のお知らせ')}
      ${link(newer, 'next', '次のお知らせ →')}
    </nav>
    <p style="margin-top:40px"><a class="go" href="news.html">お知らせ一覧へ</a></p>
  </article>`;
  reveal();
}
