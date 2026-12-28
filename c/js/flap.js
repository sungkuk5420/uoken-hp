const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HALVES = ['fp-u', 'fp-l', 'fp-ou', 'fp-nl'];

function put(cell, c) { cell.shown = c; for (const i of cell.children) i.dataset.c = c; }
function flip(cell, c, delay, dur) {
  cell.next = c;
  if (cell.busy || cell.shown === c) return;
  if (calm.matches || document.hidden || !cell.animate) { put(cell, c); return; }
  cell.busy = true;
  cell.classList.add('is-turning');
  const [u, , fu, fl] = cell.children;
  const old = cell.shown;
  const half = { duration: dur / 2, fill: 'both' };
  fl.style.visibility = 'hidden';
  const a = fu.animate([{ transform: 'rotateX(0)', filter: 'brightness(1)' }, { transform: 'rotateX(-90deg)', filter: 'brightness(.5)' }], { ...half, delay, easing: 'cubic-bezier(.5,0,.9,.5)' });
  setTimeout(() => { u.dataset.c = c; fu.dataset.c = old; }, delay);
  a.onfinish = () => {
    fl.dataset.c = c;
    fl.style.visibility = '';
    const b = fl.animate([{ transform: 'rotateX(90deg)', filter: 'brightness(1.5)' }, { transform: 'rotateX(0)', filter: 'brightness(1)' }], { ...half, easing: 'cubic-bezier(.2,.6,.3,1.25)' });
    b.onfinish = () => {
      put(cell, c);
      a.cancel();
      b.cancel();
      cell.busy = false;
      cell.classList.remove('is-turning');
      if (cell.next !== c) flip(cell, cell.next, 0, dur);
    };
  };
}

export function flap(el, text, { stagger = 45, dur = 420, delay = 0 } = {}) {
  const chars = [...text];
  if (el.children.length !== chars.length) {
    el.innerHTML = chars.map((c) => `<span class="fp${c === ':' ? ' is-sep' : ''}">${HALVES.map((h) => `<i class="${h}"></i>`).join('')}</span>`).join('');
    for (const cell of el.children) put(cell, calm.matches ? '' : ' ');
  }
  chars.forEach((c, i) => flip(el.children[i], c, delay + i * stagger, dur));
}
