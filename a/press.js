import { blueprint } from './plates.js';

const all = (sel, root = document) => [...root.querySelectorAll(sel)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const overprint = (el) => { const c = el.cloneNode(true); c.removeAttribute('id'); all('[id]', c).forEach((x) => x.removeAttribute('id')); c.classList.add('over'); c.setAttribute('aria-hidden', 'true'); c.inert = true; return c; };

function hero() {
  const copy = document.querySelector('.hero .hero-copy');
  if (copy) document.querySelector('.hero-photo').append(overprint(copy));
}

function pageHead() {
  const head = document.querySelector('.page-head[data-photo], .page-head[data-drawing]');
  if (!head) return;
  const h1 = head.querySelector('h1');
  head.style.setProperty('--n', h1.textContent.trim().length);
  const box = document.createElement('div');
  box.className = 'head-photo';
  box.setAttribute('aria-hidden', 'true');
  const title = document.createElement('span');
  title.className = 'head-over';
  title.textContent = h1.textContent;
  if (head.dataset.drawing) {
    const print = document.createElement('div');
    print.className = 'print';
    blueprint(print, head.dataset.drawing.split(' ')).catch((e) => console.warn(e));
    box.append(print, title);
  } else {
    const img = new Image();
    img.alt = '';
    img.src = `../photos/${head.dataset.photo}.jpg`;
    box.append(img, title);
  }
  const label = head.querySelector('.label');
  if (label) box.append(label.cloneNode(true));
  head.append(box);
}

function screen() {
  const box = document.querySelector('.bleed');
  if (!box || calm.matches || !CSS.supports('animation-timeline: view()')) return;
  const n = matchMedia('(max-width: 734px)').matches ? 4 : 6;
  const src = box.querySelector('img').src;
  const make = (i) => {
    const leaf = document.createElement('div');
    leaf.className = 'leaf';
    leaf.style.setProperty('--i', i);
    const face = document.createElement('div');
    face.className = 'face';
    const pic = document.createElement('div');
    pic.style.backgroundImage = `url("${src}")`;
    face.append(pic);
    leaf.append(face);
    if (i + 1 < n) leaf.append(make(i + 1));
    return leaf;
  };
  const wrap = document.createElement('div');
  wrap.className = 'folds';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.append(make(0));
  box.style.setProperty('--leaves', n);
  box.classList.add('folding');
  box.append(wrap);
}

export function press() {
  hero();
  pageHead();
  screen();
  all('.sec > header h2').forEach((h) => h.style.setProperty('--n', h.textContent.trim().length));
}

export function reflow(render) {
  if (!document.startViewTransition || calm.matches) { render(); return; }
  const root = document.documentElement;
  const name = (on) => all('.card').forEach((c) => { c.style.viewTransitionName = on ? `card-${new URL(c.href).searchParams.get('id')}` : ''; });
  root.classList.add('sorting');
  name(true);
  const vt = document.startViewTransition(() => { render(); name(true); });
  reflow.last = vt;
  vt.finished.finally(() => { if (reflow.last === vt) { name(false); root.classList.remove('sorting'); } });
}

const KEY = 'a-turn';
const store = { set(v) { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch {   } },
  take() { try { const v = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); return v ?? {}; } catch { return {}; } } };
const seen = (el) => { if (!el?.checkVisibility?.()) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
const shopOf = (url) => { const u = new URL(url); return u.pathname.endsWith('/shop.html') ? u.searchParams.get('id') : null; };
const peekOf = (id) => { const i = all('#cards > li').findIndex((li) => shopOf(li.querySelector('a').href) === id); return i < 0 ? null : all('#peek .photo')[i]; };
let pressed = null;
addEventListener('click', (e) => { pressed = e.target.closest?.('a[href]') ?? null; }, true);

const tag = (pairs, vt) => {
  const used = Object.entries(pairs).filter(([, el]) => seen(el));
  used.forEach(([name, el]) => { el.style.viewTransitionName = `turn-${name}`; });
  vt.finished.finally(() => used.forEach(([, el]) => { el.style.viewTransitionName = ''; }));
  return used.map(([name]) => name);
};

addEventListener('pageswap', (e) => {
  if (!e.viewTransition) return;
  const to = e.activation?.entry?.url;
  const link = pressed && to && pressed.href === to ? pressed : null;
  const pairs = {};
  if (link?.matches('.card')) { pairs.photo = link.querySelector('.photo'); pairs.title = link.querySelector('strong'); }
  else if (link?.matches('.shop')) { pairs.photo = peekOf(shopOf(to)); pairs.title = link.querySelector('strong'); }
  else if (link?.closest('.news')) pairs.title = link.lastElementChild;
  else if (link?.closest('nav, .foot-links') && !link.closest('dialog')) pairs.title = link;
  else if (!link && document.body.dataset.page === 'shop') pairs.photo = document.querySelector('.shop-photo');
  store.set({ names: tag(pairs, e.viewTransition), from: location.href });
  pressed = null;
});

addEventListener('pagereveal', (e) => {
  const { names = [], from } = store.take();
  if (!e.viewTransition || !names.length) return;
  const back = from && shopOf(from);
  const pairs = {
    photo: document.body.dataset.page === 'shop' ? document.querySelector('.shop-photo')
      : back && (all('.card').find((c) => shopOf(c.href) === back)?.querySelector('.photo') ?? peekOf(back)),
    title: document.querySelector('main h1'),
  };
  const made = Object.fromEntries(names.map((n) => [n, pairs[n]]));
  if (made.title) made.window = document.querySelector('.head-photo');
  tag(made, e.viewTransition);
});
