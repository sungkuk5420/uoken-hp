import { facility, news } from '../../data.js';
import { esc, dateText, param } from '../../shared.js';
import { $, chrome } from './ui.js';

chrome();

const i = news.findIndex((n) => n.id === param('id'));
const n = news[i];
const root = $('#article');

if (!n) {
  document.title = `お知らせが見つかりません｜${facility.name}`;
  root.innerHTML = `<div class="ph"><h1>お探しのお知らせが見つかりません</h1><p class="ph-lead">掲載が終了したか、アドレスが変わった可能性があります。</p></div>
    <p><a class="btn btn-p" href="news.html">お知らせ一覧へ</a></p>`;
} else {
  document.title = `${n.title}｜${facility.name}`;
  const newer = news[i - 1];
  const older = news[i + 1];
  const card = (x, label, cls) => `<a class="${cls}" href="article.html?id=${encodeURIComponent(x.id)}"><small>${label}</small><b>${esc(x.title)}</b></a>`;
  root.innerHTML = `<article class="article"><div class="article-top">
    <a class="back" href="news.html">お知らせ一覧</a>
    <p class="article-meta"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span></p>
    <h1>${esc(n.title)}</h1></div>
    <div class="prose">${n.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    <nav class="pager" aria-label="前後のお知らせ">
      ${older ? card(older, '前のお知らせ', 'is-prev') : ''}
      ${newer ? card(newer, '次のお知らせ', 'is-next') : ''}
    </nav>
    <p style="margin-top:24px"><a class="btn" href="news.html">お知らせ一覧へ</a></p>
  </article>`;
}
