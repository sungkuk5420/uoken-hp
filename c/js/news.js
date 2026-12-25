import { news, newsTags } from '../../data.js';
import { esc, dateText } from '../../shared.js';
import { $, chrome } from './ui.js';

chrome();

const initial = newsTags.includes(new URLSearchParams(location.search).get('tag')) ? new URLSearchParams(location.search).get('tag') : '';
const radio = (v, label) => `<label class="opt"><input type="radio" name="ntag" value="${esc(v)}"${v === initial ? ' checked' : ''}><span>${esc(label)}</span></label>`;
$('#ntags').innerHTML = radio('', 'すべて') + newsTags.map((t) => radio(t, t)).join('');

function render(tag) {
  const list = news.filter((n) => !tag || n.tag === tag);
  $('#ncount').innerHTML = `<b class="num">${list.length}</b>件`;
  $('#nlist').innerHTML = list.length
    ? list.map((n) => `<li><a href="article.html?id=${encodeURIComponent(n.id)}"><time datetime="${esc(n.date)}">${esc(dateText(n.date))}</time><span class="tag">${esc(n.tag)}</span><b>${esc(n.title)}</b></a></li>`).join('')
    : '<li class="empty"><p>この分類のお知らせはまだありません</p></li>';
}
$('#ntags').addEventListener('change', (e) => {
  const tag = e.target.value;
  const p = new URLSearchParams(location.search);
  if (tag) p.set('tag', tag); else p.delete('tag');
  history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
  render(tag);
});
render(initial);
