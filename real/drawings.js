import { treads } from '../building3d.js';
import { woodStairs } from './building-real.js';
import { colorOf, colors, heightsEst as H, linkRoofEst, main, mainEst as M, west, westEst as W } from './facts.js';

const S = 40;
const f = (n) => String(Math.round(n * 10) / 10);
const css = `.re-svg{color:#26313a;font-family:var(--re-font,"Yu Gothic","Hiragino Sans",sans-serif)}
.re-svg .re-o,.re-svg .re-a,.re-svg .re-t,.re-svg .re-g{stroke:currentColor;stroke-linejoin:round;stroke-linecap:round}
.re-svg .re-g{stroke-width:calc(3.2px*var(--re-w,1))}.re-svg .re-a{stroke-width:calc(2.2px*var(--re-w,1))}.re-svg .re-o{stroke-width:calc(1.2px*var(--re-w,1))}.re-svg .re-t{stroke-width:calc(.6px*var(--re-w,1))}
.re-svg .re-n{fill:none}.re-svg .re-cut{fill:currentColor}.re-svg .re-dash{stroke-dasharray:7 5}
.re-svg text{fill:currentColor}.re-svg .re-dims{opacity:var(--re-dim,1)}
.re-svg.re-line .re-f{fill:var(--re-paper,#fff)}.re-svg.re-line text{fill:currentColor!important}
${Object.entries(colors).map(([k]) => `.re-svg .c-${k}{fill:var(--re-${k},${colorOf(k)})}`).join('')}`;

function sheet({ x, y, w, h, title, desc }) {
  const out = [], P = ([a, b]) => `${f(x(a))} ${f(y(b))}`;
  const cls = (fill, line) => `class="re-${line} ${fill ? `re-f c-${fill}` : 're-n'}"`;
  const g = {
    raw: (s) => out.push(s),
    poly: (pts, fill, line = 'o') => out.push(`<path ${cls(fill, line)} d="M${pts.map(P).join('L')}Z"/>`),
    rect: ([a, c], [lo, hi], fill, line = 'o') => g.poly([[a, lo], [c, lo], [c, hi], [a, hi]], fill, line),
    line: (pts, line = 't', more = '') => out.push(`<path class="re-${line} re-n${more}" d="M${pts.map(P).join('L')}"/>`),
    circle: (a, b, r, fill, line = 'o') => out.push(`<ellipse ${cls(fill, line)} cx="${f(x(a))}" cy="${f(y(b))}" rx="${f(r * S)}" ry="${f(r * S)}"/>`),
    text: (a, b, s, size = 12, { anchor = 'middle', dx = 0, dy = 0, rotate = 0, fill = '', bold = false, space = 0, long = 0, halo = '' } = {}) => {
      const tx = f(x(a) + dx), ty = f(y(b) + dy);
      out.push(`<text x="${tx}" y="${ty}" text-anchor="${anchor}" style="font-size:calc(${size}px*var(--re-text,1))${fill ? `;fill:var(--re-${fill},${colors[fill].tone === undefined && fill !== 'archCream' ? colors[fill].shade : colorOf(fill)})` : ''}${bold ? ';font-weight:700' : ''}${space ? `;letter-spacing:${space}em` : ''}${halo ? `;paint-order:stroke;stroke:var(--re-${halo},${colorOf(halo)});stroke-width:5px` : ''}"${long ? ` textLength="${f(long * S)}"` : ''}${rotate ? ` transform="rotate(${rotate} ${tx} ${ty})"` : ''}>${s}</text>`);
    },
    group: (id, fn) => { out.push(`<g data-part="${id}">`); fn(); out.push('</g>'); },
    dimX: (list, at, size = 12) => list.forEach(([a, c, label]) => { const xa = x(a), xc = x(c); out.push(`<path class="re-t re-n" d="M${f(xa)} ${at}H${f(xc)}M${f(xa)} ${at - 6}V${at + 6}M${f(xc)} ${at - 6}V${at + 6}M${f(xa - 4)} ${at + 4}l8 -8M${f(xc - 4)} ${at + 4}l8 -8"/>`); out.push(`<text x="${f((xa + xc) / 2)}" y="${at - 5}" text-anchor="middle" style="font-size:calc(${size}px*var(--re-text,1))">${label ?? (Math.round(Math.abs(c - a) * 100) / 100).toFixed(1)}</text>`); }),
    level: (b, label, from, to) => { out.push(`<path class="re-t re-n" d="M${from} ${f(y(b))}H${to}"/><text x="${to + 5}" y="${f(y(b) + 4)}" style="font-size:calc(11.5px*var(--re-text,1))">${label}</text>`); },
    rail: ([a, ha], [c, hc], bars = 4, tall = 1.1, posts = Math.max(1, Math.round(Math.abs(c - a) / 1.5))) => {
      for (let i = 1; i <= bars; i++) g.line([[a, ha + (tall * i) / bars], [c, hc + (tall * i) / bars]], i === bars ? 'a' : 't');
      for (let i = 0; i <= posts; i++) { const k = i / posts, p = a + (c - a) * k, q = ha + (hc - ha) * k; g.rect([p - 0.05, p + 0.05], [q, q + tall], 'darkWood', 't'); }
    },
    boards: ([a, c], [lo, hi], fills = ['boardMid', 'boardWhite', 'boardDark']) => { for (let b = lo, i = 0; b < hi - 0.02; b += 0.17, i++) g.rect([a, c], [b, Math.min(hi, b + 0.17)], fills[i % fills.length], 't'); },
    end: () => `<svg xmlns="http://www.w3.org/2000/svg" class="re-svg" viewBox="0 0 ${f(w)} ${f(h)}" role="img" aria-label="${title}"><title>${title}</title><desc>${desc}</desc><style>${css}</style>${out.join('')}</svg>`,
  };
  return g;
}
const NOTE = '現地の映像をもとにした見取り図。高さは映像からの推定(目安)、横の寸法は配置図の目安です。';
const unit = (plan, wing, floor, test) => plan.units.find((u) => u.wing === wing && u.floor === floor && test(u));

export function westElevation(plan) {
  const L = 50, G = 440, D = plan.wings.west.d, end = L + D * S;
  const g = sheet({ x: (y) => L + y * S, y: (h) => G - h * S, w: end + 130, h: 560, title: '西館 西側立面図', desc: NOTE });
  const { northFront: nf, awning: aw, tower: tw, slope: sl, diamond: di } = W, C = H.court, F = H.floor2, st = west.stairs;
  g.group('back-wall', () => {
    g.rect([7.7, 16.5], [F, W.east2f.cornice[0]], 'greyWall');
    g.rect([7.7, 16.5], [W.east2f.cornice[0], H.eastTop], 'cornice');
    g.rect([7.7, 16.5], [H.eastTop - 0.22, H.eastTop], 'cornice');
    for (let a = 8; a < 16; a += 1.75) g.rect([a, a + 1.4], [8.75, 9.25], null, 't');
    const { glass, door } = W.east2f;
    g.rect(glass.y, glass.h, 'glass'); [1, 2].forEach((i) => { const a = glass.y[0] + ((glass.y[1] - glass.y[0]) * i) / 3; g.line([[a, glass.h[0]], [a, glass.h[1]]]); });
    g.rect(door.y, door.h, 'glass');
    g.rect([glass.y[0] - 0.3, door.y[1] - 0.4], [6.95, 7.15], 'darkWood', 't');
    const ro = west.roofOpeningEst;
    g.rect(ro.y, ro.h, 'pinkPanel');
    for (let h = F + 0.18; h < 7.1; h += 0.18) g.line([[ro.y[0] + 0.1, h], [ro.y[1] - 0.25, h]]);
    g.line([[ro.y[1] - 0.12, F], [ro.y[1] - 0.12, 7.2]], 't');
  });
  g.group('zin', () => {
    g.rect([7.7, 14.6], [C, H.deckUnder], 'opening');
    g.rect(W.zin.noren.y, W.zin.noren.h, 'awning');
    g.rect(W.zin.post, [C, H.deckUnder], 'navy');
    g.rect([10.2, 14.4], [H.deckUnder, F], 'redBrown');
    g.rect(W.zin.sign.y, W.zin.sign.h, 'zinSign');
    g.text(12.15, 3.81, '海鮮丼工房 尽', 14, { dy: 5 });
    g.rail([10.2, F], [14.4, F]);
  });
  g.group('stairs', () => {
    g.rect(st.y, [C, F], 'opening');
    for (const y of [st.y[0] + 0.45, st.y[1] - 0.45]) g.rect([y - 0.06, y + 0.06], [C, F], 'stringer', 't');
    for (const t of woodStairs()) g.rect([st.y[0] + 0.1, st.y[1] - 0.1], [t.h - 0.07, t.h], 'tread', 't');
    for (const y of [st.y[0] + 0.06, st.y[1] - 0.06]) { g.rect([y - 0.08, y + 0.08], [C, C + 1.1], 'darkWood', 't'); g.line([[y, C + 1.1], [y, F + 1.1]], 'a'); g.rect([y - 0.06, y + 0.06], [F, F + 1.1], 'darkWood', 't'); }
  });
  g.group('deck-end', () => {
    g.rect([10.05, 10.2], [0, H.deckUnder], 'awning');
    g.rect([7.7, 10.2], [H.deckUnder, F], 'redBrown');
    g.rail([7.75, F], [10.15, F], 4, 1.1, 2);
    g.line([[7.7, 7.45], [9.95, 6.75]], 'a'); g.line([[9.95, F + 1.1], [9.95, 6.75]], 'a');
    for (const [a, h] of [[8.1, 9.5], [8.5, 9.3], [8.9, 9.1]]) g.rect([a, a + 0.24], [6.9, h], 'steel', 't');
  });
  g.group('north-shop', () => {
    g.rect([0, 7.7], [0, H.northTop], 'cornice', 'a');
    for (const a of W.north1f.boards) g.boards(a, [W.blueDeck.h, 3.65]);
    const { window: wi, door: dr } = W.north1f, half = (v) => (v[0] + v[1]) / 2;
    g.rect(wi.y, wi.h, 'glass'); g.line([[half(wi.y), wi.h[0]], [half(wi.y), wi.h[1]]]);
    g.rect(dr.y, dr.h, 'opening'); g.line([[half(dr.y), dr.h[0]], [half(dr.y), dr.h[1]]]);
    g.rect([0, 7.7], nf.band, 'boardMid'); g.line([[0, 4.07], [7.7, 4.07]]);
    g.rect([0, 7.7], nf.clapboard, 'clapboard');
    for (let h = nf.clapboard[0] + 0.2; h < nf.clapboard[1]; h += 0.2) g.line([[0, h], [7.7, h]]);
    g.rect([nf.windows.y[0] - 0.12, nf.windows.y[1] + 0.12], [nf.windows.h[0] - 0.12, nf.windows.h[1] + 0.12], 'cornice');
    const sum = nf.windows.cols.reduce((s, v) => s + v), wide = nf.windows.y[1] - nf.windows.y[0]; let a = nf.windows.y[0];
    for (const c of nf.windows.cols) { const w = (c / sum) * wide; g.rect([a + 0.04, a + w - 0.04], nf.windows.h, 'glass'); a += w; }
    g.rect([0, 7.7], [nf.sign[0], nf.cornice[0]], 'cornice');
    g.rect([-0.05, 7.6], [nf.sign[0] + 0.05, nf.sign[1] - 0.05], 'awning');
    g.poly([[-0.12, nf.cornice[0]], [7.82, nf.cornice[0]], [7.95, H.northTop - 0.2], [-0.25, H.northTop - 0.2]], 'cornice');
    g.rect([-0.3, 8], [H.northTop - 0.2, H.northTop], 'cornice');
    for (let i = 0; i < 5; i++) g.rect([0.15 + i * 1.5, 1.45 + i * 1.5], [8.83, 9.12], null, 't');
    g.poly([[-0.05, aw.h[0]], [7.65, aw.h[0]], [7.7, aw.h[1]], [0, aw.h[1]]], 'awning');
    g.rect([-0.05, 7.65], [aw.h[0] - 0.2, aw.h[0]], 'navy');
  });
  g.group('ground', () => {
    const d = W.blueDeck;
    g.rect(d.y, [0, d.h], 'boardMid'); g.line([[d.y[0], 0.15], [d.y[1], 0.15]]); g.line([[d.y[0], 0.3], [d.y[1], 0.3]]);
    g.rect(d.step.y, [0, d.h / 2], 'boardDark');
    g.poly([[W.ramp.y[0], 0], [W.ramp.y[1], 0], [W.ramp.y[1] - 0.1, C], [W.ramp.y[0] + 0.1, C]], 'tile');
    [0.1, 0.2, 0.3].forEach((h) => g.line([[W.ramp.y[0] + h / 4, h], [W.ramp.y[1] - h / 4, h]]));
    g.rect([W.ramp.y[1], W.ramp.y[1] + 0.18], [0, 1.1], 'awning');
    for (let i = 0; i < 3; i++) { g.rect(W.steps.y, [(C * i) / 3, (C * (i + 1)) / 3], 'tile'); }
    for (let y = W.steps.y[0] + 0.33; y < W.steps.y[1]; y += 0.33) g.line([[y, 0], [y, C]]);
  });
  g.group('south-shop', () => {
    g.poly([[16.5, 0], ...tw.front, [sl.y[0], sl.h[0]], [sl.y[1], sl.h[1]], [22, 0]], 'stucco', 'a');
    const cap = tw.front.map(([y, h], i, l) => [i ? (i === l.length - 1 ? y + 0.14 : y) : y - 0.14, h]);
    g.poly([...cap, ...cap.map(([y, h]) => [y, h + 0.26]).reverse()], 'stucco');
    const mid = (di.h[0] + di.h[1]) / 2;
    for (const k of [1, 0.8]) g.line([[di.y, mid + (di.h[1] - mid) * k], [di.y + di.half * k, mid], [di.y, mid - (mid - di.h[0]) * k], [di.y - di.half * k, mid], [di.y, mid + (di.h[1] - mid) * k]], k === 1 ? 'o' : 't');
    for (let i = 0; i < 4; i++) { const w = (W.umigohanWindows.y[1] - W.umigohanWindows.y[0]) / 4, a = W.umigohanWindows.y[0] + w * i; g.rect([a + 0.03, a + w - 0.03], W.umigohanWindows.h, 'glass'); }
    g.rect(W.umigohanSign.y, W.umigohanSign.h, 'signCream');
    g.text(17.22, 4.72, '沼津魚健', 11, { dy: 4 }); g.text(19.8, 4.72, '海ごはん食堂', 23, { dy: 9, bold: true });
    g.rect([16.5, 22], [0, W.canopy.h[0]], 'mortar');
    g.rect(W.umigohanDoor.y, W.umigohanDoor.h, 'opening'); g.line([[18.32, 0], [18.32, 2.5]]);
    g.rect(W.umigohanWindow.y, W.umigohanWindow.h, 'opening'); g.line([[20.62, 0.7], [20.62, 2.3]]);
    g.rect([17.35, 19.7], [2.56, 2.98], 'signCream');
    g.poly([[W.canopy.y[0], W.canopy.h[0]], [W.canopy.y[1] + 0.05, W.canopy.h[0]], [W.canopy.y[1] - 0.15, W.canopy.h[1]], [W.canopy.y[0], W.canopy.h[1]]], 'awning');
    g.line([[W.canopy.y[0], W.canopy.h[0] + 0.15], [W.canopy.y[1] + 0.03, W.canopy.h[0] + 0.15]]);
    for (const y of [W.canopy.y[0] + 0.02, W.canopy.y[1] - 0.1]) g.rect([y, y + 0.1], [0, W.canopy.h[0]], 'darkWood', 't');
  });
  g.line([[-1, 0], [D + 0.2, 0]], 'g');
  g.raw('<g class="re-dims" data-part="dimensions">');
  const n = plan.units.find((u) => u.shop === 'pudding').rect, pass = unit(plan, 'west', 2, (u) => u.kind === 'passage').rect, s = unit(plan, 'west', 2, (u) => u.kind === 'stairs').rect, z = plan.units.find((u) => u.shop === 'umigohan').rect;
  const cuts = [n[1], n[1] + n[3], pass[1] + pass[3], s[1], s[1] + s[3], z[1] + z[3]];
  [['101号・201号'], ['2階の通路'], ['中庭'], ['階段'], ['屋台村']].forEach(([t], i) => g.text((cuts[i] + cuts[i + 1]) / 2, 0, t, 12, { dy: 24 }));
  g.dimX(cuts.slice(1).map((c, i) => [cuts[i], c]), 490);
  g.dimX([[0, D, `${D.toFixed(1)} m(目安)`]], 522);
  for (const [h, t] of [[0, '±0 道路'], [C, '約0.4 中庭'], [F, '約4.3 2階の床'], [H.towerPeak, '約9.2']]) g.level(h, t, end + 12, end + 32);
  g.raw('</g>');
  return g.end();
}

export function mainElevation(plan) {
  const D = plan.wings.main.d, L = 60, G = 470, top = H.mainTop, end = L + D * S;
  const g = sheet({ x: (y) => L + (D - y) * S, y: (h) => G - h * S, w: end + 135, h: 565, title: '本館 東側立面図', desc: NOTE });
  const cols = M.frame.columns, ys = 18.5, [py0] = main.passage.y;
  g.group('body', () => {
    g.rect([0, py0], [0, top], 'mainWall'); g.rect([py0, 18.3], [0, top - 0.05], 'mainWall');
    for (const h of [6.6, 8.3]) g.line([[0.95, h], [18.3, h]]);
    for (const y of [2.8, 9.1]) g.line([[y, H.creamTop], [y, top]]);
    for (const [a, c, lo, hi] of M.windows2f.list) { g.rect([a, c], [lo, hi], 'glass'); }
    g.rect([13.4, 14.3], [6.2, 7], 'glass');
  });
  g.group('shopfront', () => {
    g.rect([5.7, 11.6], [0, 3], 'opening'); g.rect([0.95, 5.7], [0.95, 3], 'opening');
    g.rect([12.3, 17.4], [0, 3], 'opening');
    const t = plan.units.find((u) => u.shop === 'tsuboimo').rect;
    g.rect([t[1], 17.4], [0, 3], 'knotWood'); g.rect([t[1] + 0.2, 17.2], [0.9, 2.2], 'opening'); g.rect([t[1] + 0.1, t[1] + 1.3], [2.35, 2.9], 'signCream');
    g.rect(M.creamWall.y, M.creamWall.h, 'mainCream'); g.line([[M.creamWall.y[0], 4.95], [M.creamWall.y[1], 4.95]]);
    g.rect(M.greenSign.y, M.greenSign.h, 'signCream');
    g.text(9.7, 3.35, 'ふわふわ', 18, { dy: 7, bold: true, space: 0.2 });
  });
  g.group('yellow-stairs', () => {
    g.rect([ys, D], [0, H.mainFloor2], 'stairTile');
    for (let i = 1; i < 18; i++) g.line([[ys, (H.mainFloor2 * i) / 18], [D, (H.mainFloor2 * i) / 18]]);
    g.poly([[D, 0], [D + 0.2, 0], [D + 0.2, H.mainFloor2 + 1.1], [ys, H.mainFloor2 + 1.1], [ys, H.mainFloor2], [D, H.mainFloor2]], 'yellow');
  });
  g.group('low-wall', () => {
    const { y, h, rail } = M.yellowLow;
    g.rect(y, [0, h], 'yellowLow'); g.rail([y[0], h], [y[1], h], 3, rail - h, 7);
  });
  g.group('frame', () => {
    g.rect([cols[0][0], cols[3][1]], [H.frameBeam, top], 'frame', 'a');
    for (const c of cols) g.rect(c, [0, H.frameBeam], 'frame', 'a');
    for (const c of cols) for (const y of c) g.line([[y, H.frameBeam], [y, top]]);
  });
  g.group('arch', () => {
    const [a, c] = M.arch.y, m = (a + c) / 2, half = (c - a) / 2, up = H.archTop - H.archSpring, x = (y) => f(L + (D - y) * S), y = (h) => f(G - h * S);
    g.rect([a - 0.05, c + 0.05], [H.archBase, H.archSpring], 'archWave');
    g.rect([a + 0.1, a + 3.3], [H.archBase + 0.08, H.archSpring - 0.05], 'archCream', 't');
    const arc = `A${f(half * S)} ${f(up * S)} 0 0 1 ${x(a)} ${y(H.archSpring)}`;
    g.raw(`<path class="re-o re-f c-archCream" d="M${x(c)} ${y(H.archSpring)}${arc}Z"/>`);
    g.raw(`<path class="re-t re-f c-archWave" d="M${x(c)} ${y(H.archSpring)}C${x(c - 0.6)} ${y(4.12)} ${x(c - 1.2)} ${y(3.75)} ${x(m + 0.6)} ${y(3.98)}S${x(m - 1.2)} ${y(4.9)} ${x(a + 0.42)} ${y(4.72)}A${f(half * S)} ${f(up * S)} 0 0 1 ${x(a)} ${y(H.archSpring)}Z"/>`);
    g.text(m, 4.62, '潮さい市場', 22, { fill: 'archText', bold: true, space: 0.06 });
    g.text(m - 1, 3.84, 'SHIOSAI ICHIBA', 11.5, { space: 0.04, fill: 'archCream' });
    const w = M.wheel;
    for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4 + 0.2; g.line([[w.y + Math.cos(t) * w.r * 0.7, w.h + Math.sin(t) * w.r * 0.7], [w.y + Math.cos(t) * w.r * 1.3, w.h + Math.sin(t) * w.r * 1.3]], 'a'); }
    g.circle(w.y, w.h, w.r, 'darkWood'); g.circle(w.y, w.h, w.r * 0.72, 'archCream', 't');
  });
  g.group('movable', () => { const { container: c, disc: d } = M; const [a, b] = c.y, [lo, hi] = c.h; g.line([[a, lo], [b, lo], [b, hi], [a, hi], [a, lo]], 'o', ' re-dash'); g.raw(`<ellipse class="re-o re-n re-dash" cx="${f(L + (D - d.y) * S)}" cy="${f(G - d.h * S)}" rx="${f(d.r[0] * S)}" ry="${f(d.r[1] * S)}"/>`); });
  g.line([[D + 1.2, 0], [-0.2, 0]], 'g');
  g.raw('<g class="re-dims" data-part="dimensions">');
  g.text((ys + D) / 2, 0, '黄色い階段', 12, { dy: 24 }); g.text(15, 0, '通路・壺いもとバター', 12, { dy: 24 }); g.text(6.1, 0, 'ふわふわ', 12, { dy: 24 });
  g.dimX([[D, py0], [py0, 0]], 515); g.dimX([[D, 0, `${D.toFixed(1)} m(目安)`]], 545);
  for (const [h, t] of [[0, '±0'], [H.mainFloor2, '約3.8 2階の床'], [top, '約10 格子の枠']]) g.level(h, t, end + 12, end + 32);
  g.raw('</g>');
  return g.end();
}

export function westSection(plan, look = 'n') {
  const X = plan.wings.west.w, road = 4, L = 50, G = 460, C = H.court, F = H.floor2, R = H.roofWest, north = look === 'n';
  const end = L + (road + X) * S, st = west.stairs, rs = west.roofStairs;
  const g = sheet({ x: (x) => (north ? L + (x + road) * S : L + (X - x) * S), y: (h) => G - h * S, w: end + 130, h: 590, title: `西館 断面図(${north ? '北' : '南'}を見る)`, desc: `道路から3段、中庭、木の階段、2階のデッキ、屋上への階段。${NOTE}` });
  g.group('beyond', () => {
    if (north) {
      const n2 = W.north2f, b = W.boardWall;
      g.rect([4, X], [F, n2.cornice[0]], 'redBrown'); g.rect([4, X], [n2.cornice[0], H.northTop], 'cornice');
      for (let x = 4.3; x < 16; x += 1.6) g.rect([x, x + 1.3], [8.5, 9], null, 't');
      g.boards([4, 16.9], b.h);
      for (const o of [b.signWindow, b.opening, b.door, b.cornerDoor]) g.rect(o.x, o.h, o === b.opening || o === b.cornerDoor ? 'opening' : o === b.door ? 'boardMid' : 'navy');
      for (const o of [n2.glass, n2.glass2]) { g.rect(o.x, o.h, 'glass'); [1, 2].forEach((i) => { const x = o.x[0] + ((o.x[1] - o.x[0]) * i) / 3; g.line([[x, o.h[0]], [x, o.h[1]]]); }); }
      g.rect([7.1, 15.7], [6.95, 7.2], 'darkWood', 't');
      g.rect([4, 16.9], [H.deckUnder, F], 'redBrown');
      for (const x of W.deckPosts) g.rect([x - 0.08, x + 0.08], [C, H.deckUnder], 'awning');
      g.rail([4.06, F], [14.6, F]);
      for (const x of W.pergola.x) g.line([[x, F], [x, 6.7]], 'a'); g.line([[3.9, 6.8], [10.4, 6.8]], 'a'); g.line([[3.9, 7.15], [10.4, 7.15]], 'a');
      for (const x of [11.9, 12.4]) g.rect([x - 0.14, x + 0.14], [7.3, 9.6], 'steel', 't');
      g.poly([[W.awning.x[0], W.awning.h[0]], [W.awning.x[1], W.awning.h[1]], [4, W.awning.h[1] - 0.2], [W.awning.x[0], W.awning.h[0] - 0.2]], 'awning');
      g.rect(W.blueDeck.x, [0, W.blueDeck.h], 'boardMid'); g.rect(W.blueDeck.step.x, [0, W.blueDeck.h / 2], 'boardDark');
    } else {
      g.rect([4.6, X], [0, H.towerEave], 'stucco'); g.rect([4.45, X], [H.towerEave, H.towerEave + 0.14], 'stucco');
      const { x, h } = W.wallText;
      g.text(x, h[1], 'SHIOSAI ICHIBA', 26, { anchor: 'start', rotate: 90, fill: 'stuccoText', long: h[1] - h[0] });
      g.poly([[W.canopy.x[0], W.canopy.h[0]], [W.canopy.x[1], W.canopy.h[1]], [W.canopy.x[1], W.canopy.h[1] - 0.12], [W.canopy.x[0], W.canopy.h[0] - 0.2]], 'awning');
      g.rect([W.canopy.x[0], W.canopy.x[0] + 0.1], [0, W.canopy.h[0] - 0.1], 'darkWood');
    }
  });
  g.group('east-block', () => {
    g.rect([16.9, X], [0, F], 'unseen'); g.text((16.9 + X) / 2, 2, '102号', 12);
    g.rect([16.9, X], [F, R], 'pinkPanel');
    for (const h of [5.7, 7.1]) g.line([[16.9, h], [X, h]]); for (const x of [18.6, 20.5, 22.4]) g.line([[x, F], [x, R]]);
    const t = treads({ units: [] }, { up: 'east', rect: [rs.xEst[0], 0, rs.xEst[1] - rs.xEst[0], 1] }, rs.stepsEst).flatMap(({ rect, h }) => [[rect[0], F + (R - F) * h], [rect[2], F + (R - F) * h]]);
    g.poly([[rs.xEst[0], F], ...t, [X, R], [X, R - 0.25], [rs.xEst[1] + 0.1, R - 0.25], [rs.xEst[0] + 0.5, F]], 'concrete', 'a');
    g.rail([rs.xEst[0], F], [rs.xEst[1], R], 2);
    g.rect([16.9, 17.1], [west.roofOpeningEst.h[1], H.eastTop], 'greyWall', 'a');
    g.rect([X - 0.25, X], [R, H.northTop], 'parapet', 'a');
    g.rect([16.9, X], [F - 0.25, F], 'concrete', 'a');
  });
  g.group('deck', () => g.rect([14.6, 16.9], [F - 0.3, F], 'deck', 'a'));
  g.group('stairs', () => {
    const s = woodStairs(), land = s.find((t) => t.landing), [x0, x1] = st.x;
    const c = plan.units.find((u) => u.shop === 'crepe').rect;
    g.rect([c[0] + 0.2, c[0] + c[2]], [C, 2.2], 'mainCream'); g.rect([c[0] + 0.6, c[0] + c[2] - 0.4], [1.35, 1.95], 'glass', 't');
    for (const [[a, ha], [b, hb]] of [[[x0, C], [land.rect[0], land.h]], [[land.rect[0], land.h], [land.rect[2], land.h]], [[land.rect[2], land.h], [x1, F]]]) { g.poly([[a, ha - 0.32], [b, hb - 0.32], [b, hb - 0.08], [a, ha - 0.08]], 'stringer', 't'); g.rail([a, ha], [b, hb]); }
    for (const t of s) g.rect([t.rect[0], t.rect[2]], [t.h - 0.07, t.h], 'tread');
  });
  g.group('ground', () => {
    const x = W.steps.x;
    g.poly([[-road, -0.25], [-road, 0], [x[0], 0], ...x.flatMap((v, i) => [[v, (C * (i + 1)) / 3], [x[i + 1] ?? 16.9, (C * (i + 1)) / 3]]), [16.9, 0], [X, 0], [X, -0.25]], 'concrete');
    g.line([[-road, 0], [x[0], 0], ...x.flatMap((v, i) => [[v, (C * (i + 1)) / 3], [x[i + 1] ?? 16.9, (C * (i + 1)) / 3]])], 'g');
  });
  g.raw('<g class="re-dims" data-part="dimensions">');
  for (const [x, t] of [[-2, '道路'], [2, 'タイルの前庭'], [5.2, '3段'], [10.7, '木の階段(下に クレープ)'], [15.75, 'デッキ'], [20.6, '屋上への階段']]) g.text(x, 0, t, 12, { dy: 30 });
  const s = unit(plan, 'west', 2, (u) => u.kind === 'stairs').rect;
  g.dimX([[s[0], s[0] + s[2]], [s[0] + s[2], 16.9], [16.9, X]], 522); g.dimX([[0, X, `${X} m(目安)`]], 552);
  for (const [h, t] of [[0, '±0 道路'], [C, '約0.4 中庭'], [F, '約4.3 2階の床'], [R, '約8.8 屋上']]) g.level(h, t, end + 12, end + 32);
  g.raw('</g>');
  return g.end();
}

export function sitePlan(plan, floor = 1, { shopName = {} } = {}) {
  const w = plan.wings, off = w.main.offsetX, L = 40, T = 80, west0 = -5, east1 = off + w.main.w + 5;
  const X = (x) => L + (x - west0) * S, bottom = T + w.west.d * S;
  const g = sheet({ x: X, y: (y) => T + y * S, w: X(east1) + 40, h: bottom + 120, title: `潮さい市場 配置図 ${floor}階`, desc: '別紙の店舗配置図と現地の映像をもとにした見取り図。寸法は目安です。' });
  const span = (u) => { const [x, y, a, d] = u.rect, o = w[u.wing].offsetX; return [[o + x, o + x + a], [y, y + d]]; };
  const paint = { court: 'tile', passage: floor > 1 ? 'deck' : 'concrete', stairs: null, staff: 'unseen', vacant: 'awning', shop: 'awning' };
  g.group('street', () => {
    g.rect([west0, 0], [-0.8, w.west.d + 0.6], 'asphalt', 't'); g.text(-2.5, 11, '道路', 24, { rotate: -90, space: 0.4 });
    g.rect([off + w.main.w, east1], [-0.8, w.west.d + 0.6], 'paving', 't'); g.text(east1 - 2.2, 10, '歩行者の通り', 24, { rotate: 90, space: 0.3 });
  });
  if (floor === 1) g.group('base', () => {
    g.rect([0, w.west.w], [0, w.west.d], 'tile', 't'); g.rect([off, off + w.main.w], [0, w.main.d], 'concrete', 't');
    g.rect(linkRoofEst.x, linkRoofEst.y, 'membrane', 't');
    [0, 1, 2, 3, 4].forEach((i) => { const x = linkRoofEst.x[0] + i; g.line([[x, linkRoofEst.y[0]], [x, linkRoofEst.y[1]]], 't', ' re-dash'); });
  });
  else g.group('below', () => { for (const [k, v] of Object.entries(w)) g.line([[v.offsetX, 0], [v.offsetX + v.w, 0], [v.offsetX + v.w, v.d], [v.offsetX, v.d], [v.offsetX, 0]], 't', ' re-dash'); });
  const mine = plan.units.filter((u) => u.floor === floor), solid = (u) => ['shop', 'vacant', 'staff'].includes(u.kind);
  g.group('floor', () => {
    for (const u of mine.filter((v) => !solid(v) && v.kind !== 'stairs')) g.rect(...span(u), paint[u.kind], 't');
    if (floor === 1) {
      const { steps, ramp, blueDeck } = W;
      for (let x = 5.4; x < 16.9; x += 0.7) g.line([[x, 7.7], [x, 14.4]]); for (let y = 8.4; y < 14.4; y += 0.7) g.line([[4.9, y], [16.9, y]]);
      g.rect(blueDeck.x, blueDeck.y, 'boardMid', 't'); for (let y = 0.4; y < 7.6; y += 0.4) g.line([[blueDeck.x[0], y], [blueDeck.x[1], y]]);
      g.rect(ramp.x, ramp.y, 'tile'); g.line([[0.6, 9.15], [4.2, 9.15]], 'o'); g.line([[3.8, 8.9], [4.2, 9.15], [3.8, 9.4]], 'o'); g.text(2.4, 8.55, 'スロープ', 18, { dy: -2, halo: 'tile' });
      for (const x of steps.x) g.line([[x, steps.y[0]], [x, steps.y[1]]], 'o'); g.text(2.8, 13.6, '3段', 20);
    } else for (const u of mine.filter((v) => v.wing === 'west' && v.kind === 'passage')) { const [[a, c], [b, d]] = span(u); for (let y = b + 0.4; y < d; y += 0.4) g.line([[a, y], [c, y]]); }
  });
  g.group('stairs', () => { for (const u of mine.filter((v) => v.kind === 'stairs')) {
    const o = w[u.wing].offsetX, list = u.wing === 'west' ? woodStairs().filter((t) => t.rect[2] <= u.rect[0] + u.rect[2] + 0.01) : treads(plan, u, 16);
    g.rect(...span(u), u.wing === 'west' ? 'tread' : u.up === 'west' ? 'stairTile' : 'concrete');
    for (const { rect: r } of list) g.rect([o + r[0], o + r[2]], [r[1], r[3]], null, 't');
    const [x, y, a, d] = u.rect, my = y + d / 2;
    if (u.up !== 'turn') { const [p, q] = u.up === 'east' ? [o + x + 0.3, o + x + a - 0.3] : [o + x + a - 0.3, o + x + 0.3], k = Math.sign(q - p) * 0.35; g.line([[p, my], [q, my]], 'a'); g.line([[q - k, my - 0.25], [q, my], [q - k, my + 0.25]], 'a'); }
  } });
  if (floor === 2) g.group('roof-stairs', () => { const y = west.roofStairs.yEst, u = unit(plan, 'west', 2, (v) => v.kind === 'staff'); g.rect(...span(u), 'pinkPanel'); for (const { rect: r } of treads({ units: [] }, { up: 'east', rect: [west.roofStairs.xEst[0], y[0], 5, y[1] - y[0]] }, 16)) g.rect([r[0], r[2]], [r[1], r[3]], null, 't'); });
  g.group('rooms', () => { for (const u of mine.filter((v) => solid(v) && !(floor === 2 && v.kind === 'staff'))) {
    const [[a, c], [b, d]] = span(u);
    g.rect([a, c], [b, d], paint[u.kind], 'a');
    if (u.part) { const prev = mine[mine.indexOf(u) - 1], [[pa, pc], [, pd]] = span(prev); g.raw(`<path class="re-n" stroke-width="4.5" style="stroke:var(--re-${paint[u.kind]},${colors[paint[u.kind]].sun})" data-join d="M${f(X(Math.max(a, pa)) + 2)} ${f(T + pd * S)}H${f(X(Math.min(c, pc)) - 2)}"/>`); }
  } });
  if (floor === 1) g.group('frame', () => { const { columns, front } = M.frame; for (const c of columns) g.raw(`<rect class="re-cut" x="${f(X(off + front[0]))}" y="${f(T + c[0] * S)}" width="${f((front[1] - front[0]) * S)}" height="${f((c[1] - c[0]) * S)}"/>`); g.line([[off + front[0], 0.95], [off + front[0], 17.4]], 't', ' re-dash'); g.line([[off + front[1], 0.95], [off + front[1], 17.4]], 't', ' re-dash'); });
  g.group('labels', () => { for (const u of mine) {
    if (u.part || (!u.label && !u.shop)) continue;
    const [[a, c], [b, d]] = span(u), s = u.shop ? shopName[u.shop] ?? '' : u.kind === 'court' && u.label === 'テラス席' ? 'テラス席' : u.label, lines = [s, u.shop ? u.label : u.kind === 'vacant' && '空き区画'].filter(Boolean);
    if (u.kind === 'stairs' || !lines.length || (u.kind === 'staff' && floor === 2)) continue;
    const tall = c - a < 5 && d - b > 5, size = Math.min(25, ((tall ? d - b : c - a) * S * 0.9) / Math.max(...lines.map((v) => v.length)));
    lines.forEach((v, i) => g.text((a + c) / 2, u.label === '中庭' ? b + 1.6 : (b + d) / 2, v, i ? 18 : size, { dy: 8 + (i - (lines.length - 1) / 2) * 27, halo: paint[u.kind] ?? '' }));
  } });
  g.group('compass', () => { const x = X(off - 2), y = 44; g.raw(`<path class="re-o re-n" d="M${x} ${y + 24}V${y - 22}"/><path class="re-cut" d="M${x} ${y - 26}l7 18l-7 -5z"/><path class="re-t re-n" d="M${x} ${y - 26}l-7 18l7 -5z"/><text x="${x + 14}" y="${y - 10}" style="font-size:calc(22px*var(--re-text,1))">北</text>`); });
  g.text(w.west.w / 2, 0, '西館', 28, { dy: -26, bold: true, space: 0.3 }); g.text(off + w.main.w / 2, 0, '本館', 28, { dy: -26, bold: true, space: 0.3 });
  g.raw('<g class="re-dims" data-part="dimensions">');
  g.dimX([[0, w.west.w], [w.west.w, off], [off, off + w.main.w]], bottom + 62, 21);
  g.text(west0, w.west.d, '寸法(m)は目安', 19, { anchor: 'start', dy: 104 });
  g.raw('</g>');
  return g.end();
}
