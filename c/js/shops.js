import { categories, facility, shops } from '../../data.js';
import { esc, live } from '../../shared.js';
import { $, chrome, now, byFloor, favs, shopRow, matchQuery, onLive } from './ui.js';

chrome();

const WINGS = facility.wings.map((w) => w.id);
const TAGS = [...new Set(shops.flatMap((s) => s.tags))];
const RANK = { open: 0, before: 1, after: 2, closed: 3, paused: 4 };
const ORDER = byFloor(shops);

function readState() {
  const p = new URLSearchParams(location.search);
  return {
    q: (p.get('q') ?? '').trim().slice(0, 40),
    cat: categories.includes(p.get('cat')) ? p.get('cat') : '',
    wing: WINGS.includes(p.get('wing')) ? p.get('wing') : '',
    open: p.get('open') === '1',
    fav: p.get('fav') === '1',
    tags: [...new Set(p.getAll('tag'))].filter((t) => TAGS.includes(t)),
  };
}
let st = readState();

function writeState() {
  const p = new URLSearchParams();
  if (st.q) p.set('q', st.q);
  if (st.cat) p.set('cat', st.cat);
  if (st.wing) p.set('wing', st.wing);
  if (st.open) p.set('open', '1');
  if (st.fav) p.set('fav', '1');
  st.tags.forEach((t) => p.append('tag', t));
  const at = new URLSearchParams(location.search).get('at');
  if (at) p.set('at', at);
  history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
}

const radio = (name, value, label, checked) => `<label class="opt"><input type="radio" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}><span>${esc(label)}</span></label>`;
function buildForm() {
  $('#f-cat').innerHTML = radio('cat', '', 'すべて', !st.cat) + categories.map((c) => radio('cat', c, c, st.cat === c)).join('');
  $('#f-wing').innerHTML = radio('wing', '', 'すべて', !st.wing) + facility.wings.map((w) => radio('wing', w.id, w.name, st.wing === w.id)).join('');
  $('#f-tags').innerHTML = TAGS.map((t) => `<label class="opt chip"><input type="checkbox" name="tag" value="${esc(t)}"${st.tags.includes(t) ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('');
  $('#q').value = st.q;
  $('#f-open').checked = st.open;
  $('#f-fav').checked = st.fav;
  $('#f-tags-box').open = st.tags.length > 0 || matchMedia('(min-width: 960px)').matches;
  $('#f-tags-box').hidden = !TAGS.length;
}

function readForm() {
  const f = $('#flt');
  st = {
    q: $('#q').value.trim().slice(0, 40),
    cat: f.elements.cat.value,
    wing: f.elements.wing.value,
    open: $('#f-open').checked,
    fav: $('#f-fav').checked,
    tags: [...f.querySelectorAll('input[name="tag"]:checked')].map((i) => i.value),
  };
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const active = () => !!(st.q || st.cat || st.wing || st.open || st.fav || st.tags.length);

function render() {
  const d = now();
  const fav = favs();
  const hits = ORDER
    .filter((s) => (!st.cat || s.category === st.cat)
      && (!st.wing || s.wing === st.wing)
      && (!st.open || live(s, d).status === 'open')
      && (!st.fav || fav.includes(s.id))
      && st.tags.every((t) => s.tags.includes(t))
      && matchQuery(s, st.q))
    .sort((a, b) => RANK[live(a, d).status] - RANK[live(b, d).status] || ORDER.indexOf(a) - ORDER.indexOf(b));

  const list = $('#list');
  const old = new Map([...list.children].map((li) => [li.dataset.id, { li, box: li.getBoundingClientRect() }]));
  list.replaceChildren(...hits.map((s) => {
    const li = old.get(s.id)?.li ?? document.createElement('li');
    const html = shopRow(s, d, { lead: true }).replace(/^<li>|<\/li>$/g, '');
    if (li.dataset.html !== html) { li.innerHTML = html; li.dataset.html = html; }
    li.dataset.id = s.id;
    return li;
  }));
  if (!calm.matches) for (const li of list.children) {
    const was = old.get(li.dataset.id)?.box;
    if (!was) continue;
    const box = li.getBoundingClientRect();
    const [dx, dy] = [was.left - box.left, was.top - box.top];
    if (dx || dy) li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }
  $('#count').innerHTML = active()
    ? `全${shops.length}店舗のうち<b class="num">${hits.length}</b>店舗`
    : `全<b class="num">${shops.length}</b>店舗`;
  $('#clear').hidden = !active();
  $('#empty').hidden = hits.length > 0;
  $('#f-tags-n').textContent = st.tags.length ? `${st.tags.length}件選択中` : '';
  $('#empty small').textContent = st.fav && !fav.length
    ? '「行きたい店」はまだありません。店舗のページで「行きたい店に追加」を押すと、ここに並びます。'
    : '条件を減らすと見つかるかもしれません。';
}

function clearAll() {
  st = { q: '', cat: '', wing: '', open: false, fav: false, tags: [] };
  buildForm();
  writeState();
  render();
}

buildForm();
render();
writeState();
$('#flt').addEventListener('input', () => { readForm(); writeState(); render(); });
$('#flt').addEventListener('change', () => { readForm(); writeState(); render(); });
$('#flt').addEventListener('submit', (e) => { e.preventDefault(); $('#q').blur(); });
$('#clear').addEventListener('click', () => { clearAll(); $('#q').focus(); });
$('#clear2').addEventListener('click', () => { clearAll(); $('#q').focus(); });
onLive(render);
