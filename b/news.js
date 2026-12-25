import { news, newsTags } from '../data.js';
import { esc, param, dateText } from '../shared.js';
import { mountChrome, swap } from './site.js';

mountChrome();
const $ = (id) => document.getElementById(id);
let tag = newsTags.includes(param('tag')) ? param('tag') : '';

function render() {
  $('tags').innerHTML = ['', ...newsTags].map((t) =>
    `<button type="button" class="chip" data-tag="${esc(t)}" aria-pressed="${t === tag}">${t ? esc(t) : 'すべて'}</button>`).join('');
  const hit = news.filter((n) => !tag || n.tag === tag);
  $('count').innerHTML = `<b>${hit.length}</b>件`;
  $('list').innerHTML = hit.map((n) => `
    <li style="view-transition-name:news-${esc(n.id.replace(/[^a-z0-9-]/gi, ''))}"><a href="article.html?id=${encodeURIComponent(n.id)}">
      <p class="news-meta"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span></p>
      <p class="news-title">${esc(n.title)}</p>
      <span class="arr arw" aria-hidden="true"></span>
    </a></li>`).join('');
}

$('tags').addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  tag = b.dataset.tag;
  history.replaceState(null, '', tag ? `?tag=${encodeURIComponent(tag)}` : location.pathname);
  swap(render).then(() => document.querySelector(`.chip[data-tag="${CSS.escape(tag)}"]`)?.focus());
});
render();
