import { shops } from '../data.js';
import { esc, wingName } from '../shared.js';
import { heightsEst as H, mainEst as ME, westEst as WE } from '../real/facts.js';
import { glOk, program, quad, reduced } from './night.js';

const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const P = { plain: 0, blue: 1, board: 2, tile: 3, deck: 4, stucco: 5, glass: 6, pave: 7, rainbow: 8, ivy: 9, panel: 10, road: 11, glow: 12, sign: 13, cloth: 15 };

function builder() {
  const v = [], solid = [], lights = [];
  const tri = (a, b, c, n, col, pat, em, ua, ub, uc) => { for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) v.push(...p, ...n, ...col, pat, em, ...(u ?? [0, 0])); };
  const norm = (a, b, c) => { const u = [0, 1, 2].map((i) => b[i] - a[i]), w = [0, 1, 2].map((i) => c[i] - a[i]); const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return n.map((k) => k / l); };
  const face = (a, b, c, d, hex, pat = 0, em = 0, uv = [0, 0, 1, 1]) => { const n = norm(a, b, c), col = lin(hex), [u0, v0, u1, v1] = uv; tri(a, b, c, n, col, pat, em, [u0, v0], [u0, v1], [u1, v1]); tri(a, c, d, n, col, pat, em, [u0, v0], [u1, v1], [u1, v0]); };
  const box = (x0, y0, z0, x1, y1, z1, hex, pat = 0, { occ = false, em = 0 } = {}) => {
    const q = (...p) => face(...p, hex, pat, em);
    q([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]); q([x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]);
    q([x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1]); q([x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0]);
    q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]); q([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]);
    if (occ) solid.push([x0, y0, z0, x1, y1, z1]);
 };
  const bar = (a, b, t, h, hex) => {
    const d = [0, 1, 2].map((i) => b[i] - a[i]), l = Math.hypot(d[0], d[2]) || 1, s = Math.abs(d[0]) + Math.abs(d[2]) < 1e-6 ? [t / 2, 0, 0] : [(-d[2] / l) * t / 2, 0, (d[0] / l) * t / 2];
    const pt = (p, i, j) => [p[0] + s[0] * i, p[1] + (h / 2) * j, p[2] + s[2] * i];
    for (const [i, j, k, m] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) face(pt(a, i, j), pt(b, i, j), pt(b, k, m), pt(a, k, m), hex);
 };
  const post = (x, z, y0, y1, t, hex) => box(x - t / 2, y0, z - t / 2, x + t / 2, y1, z + t / 2, hex);
  const rail = (a, b, hex = '#5a453f') => { for (const h of [0.28, 0.52, 0.76]) bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.05, 0.07, hex); bar([a[0], a[1] + 1.02, a[2]], [b[0], b[1] + 1.02, b[2]], 0.12, 0.08, hex);
    const n = Math.max(1, Math.round(Math.hypot(...[0, 1, 2].map((i) => b[i] - a[i])) / 1.7)); for (let i = 0; i <= n; i++) { const p = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n); post(p[0], p[2], p[1] - 0.1, p[1] + 1, 0.11, hex); } };
  const slice = (pts, x0, x1, hex, pat = 0) => { const c = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]; const col = lin(hex);
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (const [x, n] of [[x0, -1], [x1, 1]]) tri([x, c[1], c[0]], [x, p[1], p[0]], [x, q[1], q[0]], [n, 0, 0], col, pat, 0); face([x0, p[1], p[0]], [x0, q[1], q[0]], [x1, q[1], q[0]], [x1, p[1], p[0]], hex, pat); }); };
  const lathe = (x, z, prof, hex, em = 0) => { const n = 14; for (let i = 1; i < prof.length; i++) for (let k = 0; k < n; k++) { const A = (j) => (j / n) * Math.PI * 2, f = ([r, y], j) => [x + Math.cos(A(j)) * r, y, z + Math.sin(A(j)) * r]; face(f(prof[i], k), f(prof[i - 1], k), f(prof[i - 1], k + 1), f(prof[i], k + 1), hex, 0, em); } };
  const light = (x, y, z, power, hex = '#ffb066', shop = null) => lights.push({ p: [x, y, z], c: lin(hex).map((k) => k * power), shop });
  return { v, solid, lights, face, box, bar, post, rail, slice, lathe, light };
}

const SIGNS = {
  umi: [0, 0, 1060, 200], zin: [0, 210, 760, 160], pudding: [0, 380, 900, 230], wall: [0, 620, 1000, 120], arch: [1070, 0, 960, 440], wheel: [1070, 450, 260, 260], disc: [1340, 450, 380, 380], fuwa: [0, 750, 1060, 90], board: [0, 850, 700, 170], umi2: [770, 210, 290, 60],
 };
const uvOf = (k) => { const [x, y, w, h] = SIGNS[k]; return [(x + 1) / 2048, (y + 1) / 1024, (x + w - 1) / 2048, (y + h - 1) / 1024]; };
async function signs() {
  const sans = '"Zen Kaku Gothic New", "Yu Gothic", sans-serif', roman = '"Newsreader", "Times New Roman", serif';
  await Promise.race([Promise.all([document.fonts.load(`900 40px ${sans}`, '海ごはん食堂鮮丼工房尽沼津深プリ潮さい市場ふわ'), document.fonts.load(`400 40px ${roman}`, 'SHIOSAI')]), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  const on = (k, draw) => { const [x, y, w, h] = SIGNS[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); };
  const say = (t, x, y, size, color, font = `900 ${size}px ${sans}`, max) => { g.font = font; g.fillStyle = color; g.fillText(t, x, y, max); };
  const fill = (color, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); };
  on('umi', (w, h) => { fill('#ded5ae', w, h); say('沼津', 110, 62, 62, '#2c2a26'); say('魚健', 110, 138, 62, '#2c2a26'); say('海ごはん食堂', 590, 104, 124, '#2c2a26', undefined, 730); });
  on('umi2', (w, h) => { fill('#ded5ae', w, h); say('海ごはん食堂', w / 2, h / 2 + 2, 40, '#2c2a26'); });
  on('zin', (w, h) => { fill('#ea8f68', w, h); say('海鮮丼工房 尽', 300, h / 2 + 4, 78, '#2a1d1a'); });
  on('pudding', (w, h) => { fill('#13284d', w, h); g.fillStyle = '#d5e1e6'; g.beginPath(); g.moveTo(210, 0); g.lineTo(w, 0); g.lineTo(w, 96); for (let x = w; x >= 210; x -= 10) g.lineTo(x, 100 + Math.sin(x * 0.03) * 7); g.fill(); say('沼津深海プリン工房', 560, 54, 50, '#1b3a68'); });
  on('wall', (w, h) => { g.save(); g.scale(1, 1.05); say('SHIOSAI ICHIBA', w / 2, h / 2, 104, '#6c3a2a', `400 104px ${roman}`, w - 20); g.lineWidth = 5; g.strokeStyle = '#6c3a2a'; g.strokeText('SHIOSAI ICHIBA', w / 2, h / 2, w - 20); g.restore(); });
  on('arch', (w, h) => { g.beginPath(); g.ellipse(w / 2, h, w / 2 - 4, h - 6, 0, Math.PI, 0); g.closePath(); g.clip(); fill('#e6e3cd', w, h);
    g.fillStyle = '#0a83b2'; g.beginPath(); g.moveTo(0, h * 0.86); g.bezierCurveTo(w * 0.3, h * 1.1, w * 0.46, h * 0.86, w * 0.6, h * 0.62); g.bezierCurveTo(w * 0.72, h * 0.42, w * 0.86, h * 0.46, w, h * 0.72); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    [['潮', 330, 220, 118], ['さ', 440, 178, 84], ['い', 530, 236, 76], ['市', 622, 176, 104], ['場', 728, 214, 92]].forEach(([t, x, y, s], i) => say(t, x, y, s, i > 3 ? '#7f93c4' : '#2b2f86', `900 ${s}px "Hiragino Mincho ProN", "Yu Mincho", ${sans}`));
    say('SHIOSAI ICHIBA', 680, h - 50, 56, '#eef3f2', `400 56px ${roman}`); g.strokeStyle = '#8b8472'; g.lineWidth = 10; g.beginPath(); g.ellipse(w / 2, h, w / 2 - 8, h - 10, 0, Math.PI, 0); g.stroke(); });
  on('wheel', (w) => { g.translate(w / 2, w / 2); g.strokeStyle = '#3f3a35'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.lineWidth = 7; g.beginPath(); g.moveTo(0, 60); g.lineTo(0, 122); g.stroke(); } g.fillStyle = '#c9b49a'; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.fill(); g.lineWidth = 18; g.stroke(); });
  on('disc', (w, h) => { g.fillStyle = '#b9c3c6'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 16, 0, 0, 7); g.fill(); g.strokeStyle = '#79b7cf'; g.lineWidth = 26; for (const [y, a] of [[h * 0.66, 0.2], [h * 0.34, 1.2]]) { g.beginPath(); g.ellipse(w / 2, y, w * 0.36, h * 0.2, 0, Math.PI * a, Math.PI * (a + 0.6)); g.stroke(); } });
  on('fuwa', (w, h) => { fill('#c6cc72', w, h); say('ふわふわ', 300, h / 2 + 2, 66, '#d2703a'); });
  on('board', (w, h) => { fill('#d8e4e3', w, h); say('ふわふわ', w / 2, h / 2, 96, '#2b2b2f'); });
  return c;
}

function west(b) {
  const { box, face, bar, post, rail, slice, lathe, light } = b, C = H.court, ST = WE.steps, RP = WE.ramp, BD = WE.blueDeck, AW = WE.awning, CP = WE.canopy, F2 = H.floor2, NF = WE.northFront, SW = WE.boardWall.signWindow;
  box(-30, -0.3, -30, 60, 0, 50, '#5f5e5b', P.road, { occ: true });
  box(0.2, 0, 10.6, ST.x[0] + 0.1, 0.03, 16.5, '#c9a58c', P.tile); ST.x.slice(0, 2).forEach((x, i) => box(x, 0, ST.y[0], ST.x[2] + 0.1, (C * (i + 1)) / 3, ST.y[1], '#c9a58c', P.tile));
  box(ST.x[2], 0, 10.4, 16.9, C, 16.5, '#d2ac92', P.tile, { occ: true }); box(RP.x[1], 0, 7.7, 16.9, C, 10.4, '#d2ac92', P.tile, { occ: true });
  face([RP.x[0] + 0.05, 0.01, RP.y[0]], [RP.x[0] + 0.05, 0.01, RP.y[1]], [RP.x[1], C + 0.01, RP.y[1]], [RP.x[1], C + 0.01, RP.y[0]], '#c2a48e', P.tile); box(0.3, 0, 10.38, 4.1, 0.72, 10.58, '#b5aea4', P.stucco);
  for (const x of [0.7, 1.7, 2.7, 3.7]) { bar([x, 0.7, 10.48], [x, 2.9, 10.48], 0.04, 0.04, '#c9cdd0'); face([x + 0.03, 2.85, 10.48], [x + 0.03, 1.05, 10.48], [x + 0.62, 1.05, 10.48], [x + 0.62, 2.85, 10.48], '#a8727e', P.cloth); }
  box(4, 0, 0, 16.9, 3.4, 7.7, '#ffffff', P.blue, { occ: true });
  box(BD.x[0], 0, BD.y[0], 4, BD.h, BD.y[1], '#6f8c9c', P.deck, { occ: true }); box(BD.step.x[0], 0, BD.step.y[0], BD.step.x[1], BD.h / 2, BD.step.y[1], '#46607f', P.deck);
  face([3.97, 2.75, 1.4], [3.97, 1, 1.4], [3.97, 1, 4.2], [3.97, 2.75, 4.2], '#ffcf94', P.glow, 1); face([3.97, 2.75, 4.35], [3.97, C, 4.35], [3.97, C, 6.5], [3.97, 2.75, 6.5], '#ffcf94', P.glow, 1.2);
  face([4.05, AW.h[1], 0.05], [AW.x[0], AW.h[0] + 0.18, 0.05], [AW.x[0], AW.h[0] + 0.18, 7.6], [4.05, AW.h[1], 7.6], '#e9e9e4', P.cloth); face([AW.x[0], AW.h[0] + 0.18, 0.05], [AW.x[0], AW.h[0], 0.05], [AW.x[0], AW.h[0], 7.6], [AW.x[0], AW.h[0] + 0.18, 7.6], '#2f4468', P.cloth);
  box(3.88, 3.4, -0.05, 4.02, F2, 7.7, '#a9c0cc', P.board);
  face([5.2, 2.6, 7.73], [5.2, C, 7.73], [8, C, 7.73], [8, 2.6, 7.73], '#ffcf94', P.glow, 0.8); box(SW.x[0] - 0.12, SW.h[0] - 0.1, 7.7, SW.x[1] + 0.12, SW.h[1] + 0.1, 7.76, '#4a3d34'); face([SW.x[0], SW.h[1], 7.78], [SW.x[0], SW.h[0], 7.78], [SW.x[1], SW.h[0], 7.78], [SW.x[1], SW.h[1], 7.78], '#ffffff', P.sign, 0, uvOf('pudding'));
  box(4, F2, 0, 24.6, 8.6, 7.7, '#654c48', P.stucco, { occ: true }); box(3.9, F2, 0, 4, NF.sign[0], 7.7, '#6b5550', P.board);
  box(3.84, NF.windows.h[0] - 0.12, 1.45, 3.9, NF.windows.h[1] + 0.12, 6.45, '#c9c9c4'); for (let i = 0; i < 4; i++) face([3.82, NF.windows.h[1], 1.55 + i * 1.22], [3.82, NF.windows.h[0], 1.55 + i * 1.22], [3.82, NF.windows.h[0], 2.68 + i * 1.22], [3.82, NF.windows.h[1], 2.68 + i * 1.22], '#26343d', P.glass);
  box(3.7, NF.sign[0], -0.1, 3.95, NF.sign[1], 7.55, '#d9d7cf', P.plain, { occ: true });
  const crown = (x0, z0, x1, z1) => { box(x0 - 0.12, NF.cornice[0], z0 - 0.12, x1 + 0.12, 9.08, z1 + 0.12, '#cfd2d0'); box(x0 - 0.3, 9.08, z0 - 0.3, x1 + 0.3, H.northTop, z1 + 0.3, '#d6d9d9'); };
  crown(3.95, 0, 4.25, 7.7); crown(4.25, 7.45, 16.9, 7.7); box(4.2, 8.6, 0, 24.6, 8.75, 7.5, '#8b9394', P.road);
  for (const [x0, x1] of [WE.north2f.glass.x, WE.north2f.glass2.x]) { box(x0 - 0.1, F2 + 0.1, 7.7, x1 + 0.1, 6.95, 7.74, '#3d302d'); face([x0, 6.8, 7.77], [x0, F2 + 0.2, 7.77], [x1, F2 + 0.2, 7.77], [x1, 6.8, 7.77], '#2a3841', P.glass); }
  for (const x of [6.2, 6.75, 11.9]) lathe(x, 8.05, [[0.17, 6.2], [0.17, 9.9]], '#a4abae');
  box(16.9, F2, 7.7, 24.6, 8.9, 14.4, '#54545a', P.stucco, { occ: true }); box(16.7, 8.9, 7.7, 24.6, 9.3, 16.5, '#cfd2d0'); box(16.55, 9.3, 7.7, 24.6, H.eastTop, 16.6, '#d6d9d9', P.plain, { occ: true });
  for (const [z0, z1] of [WE.east2f.glass.y, WE.east2f.door.y]) { box(16.84, F2 + 0.05, z0 - 0.1, 16.9, 6.85, z1 + 0.1, '#8e959a'); face([16.82, 6.75, z0], [16.82, F2 + 0.12, z0], [16.82, F2 + 0.12, z1], [16.82, 6.75, z1], '#2a3841', P.glass); }
  box(16.9, 7.35, 14.4, 17.3, 8.9, 16.5, '#54545a', P.stucco, { occ: true }); face([16.95, 7.4, 14.43], [16.95, F2, 14.43], [23, F2, 14.43], [23, 7.4, 14.43], '#c48d78', P.panel); box(22.8, F2, 14.4, 23, 8.9, 16.5, '#c48d78', P.panel, { occ: true });
  box(16.9, 3.4, 14.4, 24.6, F2, 16.5, '#c48d78', P.panel, { occ: true }); for (let i = 0; i < 14; i++) box(17.4 + i * 0.32, F2, 14.5, 17.75 + i * 0.32, F2 + (i + 1) * 0.18, 16.45, '#b5765c');
  box(16.9, 0, 4.6, 24.6, 3.4, 16.4, '#4d5055', P.stucco, { occ: true }); face([16.87, 2.75, 8], [16.87, C, 8], [16.87, C, 14.3], [16.87, 2.75, 14.3], '#ffc98a', P.glow, 1.15);
  face([16.6, 2.72, 10.4], [16.6, 2.1, 10.4], [16.6, 2.1, 12.9], [16.6, 2.72, 12.9], '#e6e4de', P.cloth); post(16.7, 8, C, 3.4, 0.24, '#2c3f86'); post(16.7, 14.2, C, 3.4, 0.24, '#2c3f86');
  box(4, 3.4, 7.7, 16.9, F2, 10.2, '#5b433e', P.board, { occ: true }); box(14.6, 3.4, 10.2, 16.9, F2, 16.5, '#5b433e', P.board, { occ: true });
  box(4.02, 3.36, 7.7, 16.88, 3.4, 10.18, '#c9c5bd'); box(14.62, 3.36, 10.2, 16.88, 3.4, 16.4, '#c9c5bd'); box(4, F2, 7.75, 16.85, F2 + 0.03, 10.2, '#8d817a', P.deck); box(14.6, F2, 10.2, 16.85, F2 + 0.03, 16.5, '#8d817a', P.deck);
  rail([4.08, F2, 7.8], [4.08, F2, 10.12]); rail([4.08, F2, 10.12], [14.66, F2, 10.12]); rail([14.66, F2, 10.12], [14.66, F2, 14.35]);
  face([14.56, 4.24, 10.35], [14.56, 3.46, 10.35], [14.56, 3.46, 14.05], [14.56, 4.24, 14.05], '#ffffff', P.sign, 0, uvOf('zin'));
  for (const x of [4.2, 8.4, 12.6]) post(x, 10.02, 0, 3.4, 0.15, '#ccd6da');
  for (const x of [4.3, 7.3, 10.3]) post(x, 10.05, F2, 6.8, 0.14, '#544748'); bar([4, 6.85, 10.05], [10.6, 6.85, 10.05], 0.14, 0.16, '#544748'); for (let i = 0; i < 8; i++) bar([4.2 + i * 0.88, 7.5, 7.7], [4.2 + i * 0.88, 6.85, 10.3], 0.07, 0.12, '#544748');
  const N = 22, X = 6.9, W = 7.7; for (let i = 0; i < N; i++) box(X + (i * W) / N, C + ((i + 1) * 3.9) / N - 0.06, 14.5, X + ((i + 1.12) * W) / N, C + ((i + 1) * 3.9) / N, 16.4, '#5d4f4b', P.deck);
  for (const z of [14.75, 15.45, 16.15]) bar([X, C, z], [X + W, F2 - 0.2, z], 0.08, 0.2, '#a98387'); rail([X, C + 0.1, 14.46], [X + W, F2, 14.46]); rail([X, C + 0.1, 16.36], [X + W, F2, 16.36]);
  box(11.3, C, 14.62, 14.6, 2.45, 16.4, '#b7a98c', P.board, { occ: true }); face([12, 2.0, 14.58], [12, 1.2, 14.58], [13.7, 1.2, 14.58], [13.7, 2.0, 14.58], '#2a3841', P.glass); box(11.6, 2.12, 14.5, 14.3, 2.42, 14.6, '#c56c80');
  lathe(11, 12.3, [[0.24, C], [0.24, C + 0.05], [0.05, C + 0.07], [0.09, C + 0.12], [0.2, C + 0.8], [0.22, C + 0.84]], '#b98550'); lathe(11, 12.3, [[0.24, C + 0.84], [0.27, C + 0.98], [0.2, C + 1.08], [0.22, C + 1.18], [0.12, C + 1.3], [0.12, C + 1.38], [0, C + 1.52]], '#e8e6df');
  box(4.6, 0, 16.5, 24.6, 8.2, 16.85, '#b08f7b', P.stucco, { occ: true }); box(4.6, 0, 16.5, 6.2, 8.4, 19.5, '#b08f7b', P.stucco, { occ: true });
  slice([[19.5, 5.85], [22, 5], [22, 0], [19.5, 0]], 4.6, 24, '#ab8b78', P.stucco); b.solid.push([4.6, 0, 16.85, 24, 5, 22]); box(6.2, 4.95, 16.85, 24, 5.1, 19.5, '#6f7475', P.road);
  const cap = (y, out) => slice([[16.4 - out, y], [16.4 - out, y + 0.2], [17, y + 0.24], [18, y + 0.72], [19, y + 0.24], [19.6 + out, y + 0.2], [19.6 + out, y]], 4.5 - out, 6.3 + out, '#a98975', P.stucco); cap(8.3, 0); cap(8.5, 0.12);
  for (const [a, k] of [[1.05, 0.05], [0.8, 0.03]]) { const p = [[18, 6.75 + a * 1.2], [18 + a * 0.72, 6.75], [18, 6.75 - a * 1.2], [18 - a * 0.72, 6.75]]; p.forEach((q, i) => { const r = p[(i + 1) % 4]; bar([4.57, q[1], q[0]], [4.57, r[1], r[0]], k * 2, 0.07, '#8f7160'); }); }
  face([5.0, 7.9, 16.47], [5.6, 7.9, 16.47], [5.6, 2.9, 16.47], [5.0, 2.9, 16.47], '#ffffff', P.sign, 0, uvOf('wall'));
  box(4.5, 0, 16.6, 4.6, 3.1, 22, '#7f7c75', P.stucco); box(4.36, 4.32, 16.62, 4.5, 5.3, 21.75, '#8a8366'); face([4.34, 5.27, 16.66], [4.34, 4.35, 16.66], [4.34, 4.35, 21.7], [4.34, 5.27, 21.7], '#ffffff', P.sign, 0, uvOf('umi'));
  for (let i = 0; i < 4; i++) face([4.56, 4.22, 17.2 + i * 1.15], [4.56, 3.74, 17.2 + i * 1.15], [4.56, 3.74, 18.2 + i * 1.15], [4.56, 4.22, 18.2 + i * 1.15], '#2a3841', P.glass);
  face([4.62, CP.h[1], CP.y[0]], [CP.x[0], CP.h[0], CP.y[0]], [CP.x[0], CP.h[0], CP.y[1]], [4.62, CP.h[1], CP.y[1]], '#dfddd3', P.cloth); face([CP.x[0], CP.h[0], CP.y[0]], [CP.x[0], CP.h[0] - 0.16, CP.y[0]], [CP.x[0], CP.h[0] - 0.16, CP.y[1]], [CP.x[0], CP.h[0], CP.y[1]], '#cfccc0', P.cloth);
  box(0.9, 0, 16.9, 4.6, 0.09, 22.1, '#4f4038', P.deck); for (const z of [16.85, 22]) post(CP.x[0] + 0.08, z, 0, 3, 0.1, '#3b3f44');
  box(4.4, 0.1, 17.3, 4.5, 2.5, 19.2, '#8b5a3c'); face([4.38, 2.42, 17.4], [4.38, 0.14, 17.4], [4.38, 0.14, 19.1], [4.38, 2.42, 19.1], '#ffc07c', P.glow, 1.05); box(4.4, 0.8, 19.95, 4.5, 2.4, 21.35, '#8b5a3c'); face([4.38, 2.3, 20.05], [4.38, 0.9, 20.05], [4.38, 0.9, 21.25], [4.38, 2.3, 21.25], '#ffc07c', P.glow, 1.05);
  box(4.3, 2.55, 17.3, 4.42, 2.97, 19.4, '#8a8366'); face([4.28, 2.95, 17.32], [4.28, 2.57, 17.32], [4.28, 2.57, 19.38], [4.28, 2.95, 19.38], '#ffffff', P.sign, 0, uvOf('umi2'));
  for (const z of [20.1, 21.3]) { box(2, 0.42, z - 0.2, 3.6, 0.47, z + 0.2, '#7d5a42'); } box(2, 0.68, 20.45, 3.6, 0.74, 20.98, '#7d5a42');
  light(2.6, 2.3, 1.6, 3.4, undefined, 'pudding'); light(2.6, 2.3, 4, 4, undefined, 'pudding'); light(2.6, 2.3, 6.4, 3.4, undefined, 'pudding'); light(6.6, 3.15, 9.1, 5, undefined, 'pudding'); light(11.4, 3.15, 9.1, 6, undefined, 'pudding');
  light(15.7, 3.1, 9.6, 7, '#ffbf80', 'zin'); light(15.6, 3.1, 12.8, 8, '#ffbf80', 'zin'); light(13.6, 4.5, 12.2, 2.4, '#ffd09a', 'zin');
  light(3, 2.6, 18.2, 4.6, '#ffab5c', 'umigohan'); light(3, 2.6, 20.8, 4, '#ffab5c', 'umigohan'); light(3.3, 5.7, 18, 2.6, '#ffc684', 'umigohan'); light(3.3, 5.7, 20.6, 2.6, '#ffc684', 'umigohan');
  light(6.2, 3.4, 16, 3, '#ffb87a'); light(8.6, 5.3, 15.4, 2.2, '#ffb87a');
}

function mainWing(b) {
  const { box, face, bar, post, lathe, light } = b, PINK = '#c0a18b';
  const { frame: { front: [f0, f1], columns, backX }, arch, wheel, creamWall, greenSign, yellowLow, windows2f, tsuboFrontX: T, container: K, disc } = ME, TOP = H.mainTop, F2 = H.mainFloor2, E = f1 + 0.03;
  const east = (x, [z0, z1], [y0, y1], hex, pat, em = 0, uv) => face([x, y1, z1], [x, y0, z1], [x, y0, z0], [x, y1, z0], hex, pat, em, uv);
  box(-40, -0.3, -30, 19.2, 0, 50, '#827d74', P.road, { occ: true }); box(19.2, -0.3, -30, 60, 0.005, 50, '#a3988a', P.pave, { occ: true });
  box(0, 0, 0, 12.7, F2, 12.2, PINK, P.panel, { occ: true }); box(0, F2, 0, 12.7, TOP - 0.1, 12.2, PINK, P.panel, { occ: true }); box(0, F2, 12.2, 6.3, TOP - 0.1, 18.3, PINK, P.panel, { occ: true });
  for (const [z0, z1, y0, y1] of windows2f.list) { box(12.7, y0 - 0.07, z0 - 0.07, 12.76, y1 + 0.07, z1 + 0.07, '#4c4744'); east(12.79, [z0, z1], [y0, y1], '#2a3841', P.glass); }
  box(12.7, 0, 0, 16.4, 3.1, 5.7, PINK, P.panel, { occ: true }); box(12.7, 3.1, 0, 17.3, 3.4, 12.2, '#a08a78', P.plain, { occ: true });
  box(creamWall.x - 0.3, 3.1, creamWall.y[0], creamWall.x, creamWall.h[1], creamWall.y[1], '#d3cbb2', P.stucco, { occ: true });
  east(12.75, [5.8, 12.1], [0, 3.05], '#ffb56a', P.glow, 0.75); box(12.8, 0, 7.6, 13.9, 1, 10, '#5b4334', P.board); face([12.8, 3.08, 5.74], [12.8, 0, 5.74], [16.4, 0, 5.74], [16.4, 3.08, 5.74], '#9d6d42', P.board);
  box(16.4, 1, 3.9, 16.46, 2.6, 5.5, '#3d302b'); east(16.48, [4, 5.4], [1.1, 2.5], '#ffc48a', P.glow, 0.7); for (let i = 0; i < 9; i++) box(16.4, 1 + i * 0.2, 1, 16.46, 1.13 + i * 0.2, 3.5, '#c6c5bf');
  box(f0 + 0.3, greenSign.h[0], greenSign.y[0], f1 - 0.1, greenSign.h[1], greenSign.y[1], '#aeb25f', P.plain, { occ: true }); east(f1 - 0.08, [5.9, greenSign.y[1]], greenSign.h, '#ffffff', P.sign, 0, uvOf('fuwa')); 
  box(E - 0.2, 0, yellowLow.y[0], E, yellowLow.h, yellowLow.y[1], '#d9b80f', P.stucco, { occ: true }); box(16.5, 0, yellowLow.y[1] - 0.15, E, yellowLow.h, yellowLow.y[1], '#d9b80f', P.stucco); for (const y of [1.05, 1.26, 1.47]) box(E - 0.16, y, yellowLow.y[0], E - 0.04, y + 0.13, yellowLow.y[1], '#4d3a30'); for (let i = 0; i < 5; i++) post(E - 0.1, 0.75 + i * 1.03, 0.95, yellowLow.rail, 0.12, '#4d3a30');
  east(E + 0.1, [disc.y - disc.r[0], disc.y + disc.r[0]], [disc.h - disc.r[1], disc.h + disc.r[1]], '#ffffff', P.sign, 0, uvOf('disc'));
  for (const [z0, z1] of columns) { box(f0, 0, z0, f1, TOP, z1, PINK, P.panel, { occ: true }); box(12.7, H.frameBeam, z0 + 0.1, f0, TOP, z1 - 0.1, PINK, P.panel, { occ: true }); }
  box(f0, H.frameBeam, 0, f1, TOP, 18.3, PINK, P.panel, { occ: true }); { const [z0, z1] = columns.at(-1); box(backX[0], 0, z0 + 0.05, backX[1], TOP, z1 - 0.05, PINK, P.panel, { occ: true }); box(backX[0], 7.6, 12.3, backX[1], 8.4, z0, PINK, P.panel, { occ: true }); }
  box(0, 3.05, 12.2, 9, 3.4, 16.1, '#6d6a66', P.plain, { occ: true }); face([9, 3.38, 12.2], [9, 3.38, 17.6], [17, 3.38, 17.6], [17, 3.38, 12.2], '#cfc4a0', P.cloth); face([6.1, 3.1, 12.23], [6.1, 0, 12.23], [17.4, 0, 12.23], [17.4, 3.1, 12.23], '#a87a50', P.board); east(0.1, [12.2, 16.1], [0, 3.05], '#d9dfe0', P.glow, 0.12);
  box(0, 0, 16.1, 12, 3.05, 18.5, '#c9c6be', P.stucco, { occ: true }); box(8.6, 0, 15.6, 11, 2.6, 16.1, '#49342b', P.board); box(8.3, 2.6, 15.3, 11.3, 2.78, 16.1, '#5d6266');
  box(12.4, 0, 16, T, 3.05, 18.3, '#4a3a32', P.board, { occ: true }); east(T + 0.04, [16.2, 18.1], [0.95, 2.35], '#ffc68c', P.glow, 1.15); box(T, 0.8, 16.1, T + 0.4, 0.92, 18.2, '#8b6648'); box(T + 0.03, 2.45, 16.3, T + 0.1, 2.95, 17.8, '#d8d0b2');
  box(f1 - 0.35, H.archBase, arch.y[0], f1 - 0.02, H.archSpring, arch.y[1], '#2f87ab', P.plain, { occ: true }); box(f1 - 0.02, H.archBase + 0.05, arch.y[0] + 0.05, f1, H.archSpring - 0.05, 15.6, '#cfd3cf'); box(14, 2.88, 12.3, f1 - 0.35, H.archBase, 17.4, '#a08a78');
  east(f1, arch.y, [H.archSpring, H.archTop], '#ffffff', P.sign, 0, uvOf('arch')); east(f1 + 0.08, [wheel.y - wheel.r - 0.15, wheel.y + wheel.r + 0.15], [wheel.h - wheel.r - 0.15, wheel.h + wheel.r + 0.15], '#ffffff', P.sign, 0, uvOf('wheel'));
  for (let i = 0; i < 10; i++) { const y = 2.74 - Math.sin(((i % 5) / 4) * Math.PI) * 0.07; box(17.2, y, 12.7 + i * 0.5, 17.28, y + 0.08, 12.78 + i * 0.5, '#ffca86', P.plain, { em: 5 }); }
  const lamp = (x, y, z, hex, em) => lathe(x, z, [[0.05, y - 0.22], [0.17, y - 0.1], [0.2, y], [0.17, y + 0.1], [0.05, y + 0.22]], hex, em); lamp(16, 2.5, 14.2, '#bfe0ea', 0.9); lamp(16, 2.5, 15.8, '#bfe0ea', 0.9); lamp(17, 2.45, 12.8, '#d8402c', 0.8);
  box(14.8, 0, 15.6, 17.4, 0.025, 18.2, '#46583a', P.ivy); for (const z of [16.3, 17.5]) { box(15.4, 0.68, z - 0.3, 16.9, 0.75, z + 0.3, '#7b4438'); for (const s of [-0.55, 0.55]) box(15.4, 0.4, z + s - 0.12, 16.9, 0.45, z + s + 0.12, '#7b4438'); for (const x of [15.6, 16.7]) box(x - 0.05, 0, z - 0.5, x + 0.05, 0.68, z + 0.5, '#6a3a30'); }
  for (let i = 0; i < 18; i++) box(8 + ((17 - i) * 4) / 18, 0, 18.5, 8 + ((18 - i) * 4) / 18, ((i + 1) * F2) / 18, 19.75, '#6b6864'); for (const z of [19.76, 19.95]) face([8, 4.8, z], [8, 0, z], [12.6, 0, z], [12.6, 1.1, z], '#d8aa24', P.stucco); face([8, 4.8, 19.76], [12.6, 1.1, 19.76], [12.6, 1.1, 19.95], [8, 4.8, 19.95], '#d8aa24');
  { const [x0, x1] = K.x, [z0, z1] = K.y, [y0, y1] = K.h; box(x0, y0, z0, x1, y1, z1, '#1d1d20', P.plain, { occ: true }); east(x1 + 0.02, [z0 + 0.1, z1 - 0.1], [y0 + 0.1, y1 - 0.1], '#ffffff', P.rainbow); face([x0 + 0.1, y1 - 0.1, z0 - 0.02], [x0 + 0.1, y0 + 0.1, z0 - 0.02], [x1 - 0.1, y0 + 0.1, z0 - 0.02], [x1 - 0.1, y1 - 0.1, z0 - 0.02], '#ffffff', P.rainbow);
    box(x1 + 0.02, 1.15, z0 + 0.45, x1 + 0.07, 2.55, z1 - 0.45, '#d0dcdb'); east(x1 + 0.09, [z0 + 0.5, z1 - 0.5], [1.5, 2.45], '#ffffff', P.sign, 0, uvOf('board')); for (const z of [z0 + 0.4, z1 - 0.4]) for (const x of [x0 + 0.3, x1 - 0.3]) box(x - 0.2, 0, z - 0.2, x + 0.2, y0, z + 0.2, '#8f8c86'); }
  box(3, 0, 21.3, 18.6, 5, 21.7, '#4a5a34', P.ivy, { occ: true }); box(3, 0, -2.9, 16, 8.4, -2.5, '#4a5a34', P.ivy, { occ: true });
  light(17, 2.55, 13.8, 6, '#ffbd7c'); light(16.6, 2.6, 16.6, 5, '#ffbd7c', 'tsuboimo'); light(15.3, 2.3, 17.2, 4, '#ffb066', 'tsuboimo'); light(12, 2.8, 14.1, 6, '#ffd3a0'); light(5, 2.8, 14.1, 4, '#e6edf0');
  light(20.8, 4.4, 16.6, 5, '#ffd9ac'); light(20.8, 4.4, 13.6, 4, '#ffd9ac'); light(14.8, 2.8, 9.4, 8, '#ffb066', 'fuwafuwa'); light(17, 2.8, 7.4, 5, '#ffb066', 'fuwafuwa'); light(17.2, 2.7, 3, 6, '#ffbd7c', 'fuwafuwa'); light(20.4, 4.4, 5.4, 5, '#ffd9ac', 'fuwafuwa'); light(10, 5.2, 19.1, 5, '#ffc070', 'fuwafuwa'); light(15.2, 6.2, 9, 3.4, '#ffb27a'); light(15.2, 6.2, 3.2, 3.4, '#ffb27a');
}

const WINGS = {
  west: { build: west, dir: -1, floor: 0.4, box: [[0.4, 0, 0], [16.9, 9.6, 22]], az: 0.13, el: 0.19, range: [-0.42, 0.62], pins: { pudding: [3, 3.4, 5.4], zin: [15.4, 4.3, 12.2], crepe: [12.8, 2.4, 14.6], umigohan: [4.4, 5.3, 19.4] }, vacant: [['201号 空き区画', [4, 8.5, 1.8]], ['202号 空き区画', [16.8, 6.8, 10]]], alt: '西館の外観の模型。道路の側から見たところ。左にプリン工房、奥に中庭と木の階段、右に海ごはん食堂' },
  main: { build: mainWing, dir: 1, floor: 0, box: [[12.7, 0, 0], [20, 10, 19]], az: 0.26, el: 0.13, range: [-0.5, 0.5], pins: { tsuboimo: [16.2, 2.3, 17], gotetsu: [11, 1.2, 15.4], fuwafuwa: [18.4, 5.2, 5.9] }, vacant: [], alt: '本館の外観の模型。歩道の側から見たところ。コンクリートの柱と梁の枠の左下に、潮さい市場の丸い看板' },
 };
const SPARE = { zin: [16.8, 2, 13], tsuboimo: [16.2, 0.75, 16.3] };
const CLOSE = {
  court: { box: [[4, 0, 5.4], [16.9, 7.6, 21.6]], az: 0.02, el: 0.05, all: true },
  pudding: { box: [[0.4, 0, -0.4], [4, 4.6, 8.4]], az: -0.34, el: 0.14 }, zin: { box: [[13, 0.3, 10.1], [17, 4.7, 14.5]], az: -0.03, el: 0.06, range: [-0.2, 0.1] }, crepe: { box: [[10.8, 0.3, 14.2], [14.8, 3.6, 16.5]], az: 0.42, el: 0.03, range: [0.2, 0.48] }, umigohan: { box: [[0.8, 0, 16.2], [5, 6.2, 22.4]], az: 0.32, el: 0.1 },
  tsuboimo: { box: [[15, 0, 12.4], [18.3, 5.7, 18.4]], az: 0.14, el: 0.04 }, gotetsu: { box: [[10, 0, 13], [15, 3.1, 16.8]], az: 0.02, el: 0.03, range: [-0.12, 0.2], tilt: [0.03, 0.1] }, fuwafuwa: { box: [[17, 0, 0], [20, 8, 12.4]], az: -0.24, el: 0.1 },
 };

const VERT = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec2 aM; layout(location=4) in vec2 aU;
uniform mat4 uVP; uniform float uMir,uFl; out vec3 P,N,C; flat out vec2 M; out vec2 U;
void main(){ P=aP; N=aN; C=aC; M=aM; U=aU; vec3 q=aP; if(uMir>.5) q.y=2.*uFl-q.y; gl_Position=uVP*vec4(q,1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 P,N,C; flat in vec2 M; in vec2 U; out vec4 o;
uniform vec3 uEye; uniform float uMir,uFl,uSeed,uSoft; uniform int uBN,uLN; uniform vec2 uRes; uniform vec3 uMid;
uniform vec3 uLP[20],uLC[20]; uniform sampler2D uBox,uSign,uRef;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float gap(float v,float w){float f=fwidth(v);return (1.-smoothstep(w,w+f*1.5,abs(fract(v-.5)-.5)))*clamp(.35/max(f,1e-4),0.,1.);}
vec4 rnd(float k){vec2 s=gl_FragCoord.xy+uSeed*vec2(37.7,17.3)+k*vec2(11.3,71.9);return vec4(h1(s),h1(s+19.19),h1(s+47.7),h1(s+91.1));}
bool hit(vec3 a,vec3 d,float far){ vec3 iv=1./(d+vec3(1e-5)); for(int i=0;i<uBN;i++){ vec3 l=texelFetch(uBox,ivec2(i,0),0).xyz,h=texelFetch(uBox,ivec2(i,1),0).xyz; vec3 p=(l-a)*iv,q=(h-a)*iv,mn=min(p,q),mx=max(p,q); float t0=max(max(mn.x,mn.y),mn.z),t1=min(min(mx.x,mx.y),mx.z); if(t1>max(t0,.0)&&t0<far&&t1>.001) return true; } return false; }
void main(){
  if(uMir>.5&&P.y<uFl+.01) discard;
  vec3 V=normalize(uEye-P),n=normalize(N); if(dot(n,V)<0.&&uMir<.5) n=-n; if(uMir>.5){ vec3 e=uEye; e.y=2.*uFl-e.y; if(dot(n,e-P)<0.) n=-n; }
  int pat=int(M.x+.5); vec3 c=C; float em=M.y,wet=0.; vec3 glow=vec3(0.);
  float s=abs(n.x)>.5?P.z:P.x; vec2 w=abs(n.y)>.5?P.xz:vec2(s,P.y);
  float tone=ns(w*1.7)*.6+ns(w*6.3)*.4; c*=.9+.2*tone;
  if(pat==1){ float r=floor(P.y/.17),k=h1(vec2(r,3.)); c=k<.34?vec3(.05,.12,.18):k<.66?vec3(.12,.23,.31):k<.88?vec3(.08,.2,.36):vec3(.42,.47,.5); c*=(.85+.3*ns(vec2(s*3.,r*7.)))*(1.-.5*gap(P.y/.17,.05)); }
  if(pat==2){ c*=1.-.45*gap(P.y/.19,.05); c*=.85+.3*ns(vec2(s*2.,floor(P.y/.19)*5.)); }
  if(pat==3){ vec2 t=n.y>.5?P.xz:vec2(s,P.y+.13); vec2 id=floor(t/.33); c*=.72+.5*h1(id); c=mix(c,c*vec3(1.08,.86,.76),h1(id+7.)); c*=1.-.62*max(gap(t.x/.33,.03),gap(t.y/.33,.03)); wet=n.y>.5?.55:0.; }
  if(pat==4){ float r=floor(P.x/.14); if(n.y>.5||n.y<-.5) c*=(.75+.45*h1(vec2(r,1.)))*(1.-.6*gap(P.x/.14,.05)); }
  if(pat==5){ c*=.86+.24*ns(w*14.); c*=mix(.8,1.,smoothstep(0.,1.4,P.y)); c*=1.-.16*smoothstep(.55,.9,ns(vec2(s*2.4,P.y*.35))); }
  if(pat==6){ c=vec3(.012,.02,.028); }
  if(pat==7){ vec2 t=P.xz/vec2(.6,.3); t.x+=.5*mod(floor(t.y),2.); vec2 id=floor(t); c*=.6+.6*h1(id); c*=1.-.45*max(gap(t.x,.02),gap(t.y,.03)); wet=.4; }
  if(pat==8){ float r=floor(s/.2),k=mod(r,7.); c=k<1.?vec3(.5,.02,.03):k<2.?vec3(.75,.2,.02):k<3.?vec3(.8,.6,.03):k<4.?vec3(.05,.35,.05):k<5.?vec3(.2,.5,.7):k<6.?vec3(.01,.13,.42):vec3(.22,.1,.35); c*=1.-.8*gap(s/.2,.1); }
  if(pat==9){ c*=.35+1.3*ns(w*7.)*ns(w*2.3+4.); }
  if(pat==10){ c*=1.-.16*max(gap(P.y/1.15,.008),gap(s/2.9,.004)); c*=1.-.14*smoothstep(.5,.9,ns(vec2(s*2.,P.y*.3))); }
  if(pat==11){ c*=.8+.35*ns(P.xz*9.); wet=.22; }
  if(pat==12){
    vec2 g=vec2(U.x,1.-U.y); float sh=.55+.45*ns(vec2(s*3.1,P.y*2.2)); float low=smoothstep(.05,.62,g.y+.25*(ns(vec2(s*4.,1.))-.5)); vec3 warm=C*mix(.16,1.,low)*sh;
    warm*=1.-.75*gap(s/.92,.028); warm*=1.-.6*(1.-smoothstep(.0,.02,abs(g.y-.72))); glow=warm*em*1.15; c*=.12; em=0.; }
  if(pat==13){ vec4 t=texture(uSign,U); if(t.a<.3) discard; c=pow(t.rgb,vec3(2.2)); }
  vec3 a=P+n*.02,L=vec3(0.); vec4 R=rnd(1.);
  float ao=.55; if(uSoft>.5){ float z=1.-2.*R.x,t=6.2831*R.y; vec3 d=normalize(n+vec3(sqrt(1.-z*z)*vec2(cos(t),sin(t)),z)*.995); ao=hit(a,d,14.)?.16:.4+.6*max(d.y,0.); }
  L+=vec3(.05,.078,.125)*ao;
  vec3 md=normalize(vec3(sign(uEye.x-uMid.x)*.62,.72,-.42)); if(uSoft>.5) md=normalize(md+(R.xyz-.5)*.08); float mn=dot(n,md); if(mn>0.&&!hit(a,md,40.)) L+=vec3(.06,.09,.14)*mn;
  for(int i=0;i<uLN;i++){ if(dot(uLC[i],vec3(1.))<.001) continue; vec3 q=uLP[i]; if(uSoft>.5) q+=(rnd(2.+float(i)).xyz-.5)*.42; vec3 d=q-a; float r2=dot(d,d),r=sqrt(r2),nl=dot(n,d)/r;
    if(pat==15) nl=max(nl*.62,.16*abs(nl)+.03); if(nl<=0.) continue; float k=nl/(r2+.35)*pow(clamp(1.-r2/90.,0.,1.),2.); if(k*max(uLC[i].r,uLC[i].g)<.0012) continue; if(pat!=15&&hit(a,d/r,r)) continue; L+=uLC[i]*k; }
  vec3 col=c*L*1.5+glow+C*(pat==12?0.:em);
  if(pat==6){ float f=.05+.95*pow(1.-max(dot(n,V),0.),4.); col+=vec3(.05,.08,.12)*f*(.5+.8*ns(vec2(s*.8,P.y*.5)))+vec3(.012,.018,.026); col*=1.-.6*gap(s/1.15,.02); }
  if(wet>0.&&n.y>.5&&uMir<.5){
    float pd=smoothstep(.35,.75,ns(P.xz*.55)*.7+ns(P.xz*1.9)*.3); vec2 j=(rnd(7.).xy+rnd(8.).xy-1.); j*=mix(vec2(.016,.07),vec2(.004,.018),pd); j+=(vec2(ns(P.xz*5.),ns(P.xz*5.+9.))-.5)*.008;
    float f=mix(.16,1.,pow(1.-max(dot(n,V),0.),3.)); vec3 rf=texture(uRef,gl_FragCoord.xy/uRes+j).rgb; col=col*mix(.85,.55,pd*wet)+min(rf,vec3(3.))*f*wet*mix(.55,1.05,pd); }
  float al=1.; if(P.y<.02&&n.y>.5){ float d=length((P.xz-uMid.xz)*vec2(1.,.82)); al=1.-smoothstep(15.,25.,d); }
  if(pat==9) al=.92;
  o=vec4(col*al,al);
}`;
const SHOW = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec3 uBg; uniform vec2 uPx;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 far(vec2 p,float l){vec2 e=uPx*exp2(l)*.5; return (textureLod(t,p+e,l).rgb+textureLod(t,p-e,l).rgb+textureLod(t,p+vec2(e.x,-e.y),l).rgb+textureLod(t,p+vec2(-e.x,e.y),l).rgb)*.25;}
void main(){ vec2 p=vec2(v.x,1.-v.y); vec4 a=textureLod(t,p,0.); vec3 c=a.rgb+(far(p,3.)*.05+far(p,4.)*.05+far(p,5.)*.045+far(p,6.)*.03); c*=1.25;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c+=uBg*(1.-a.a); c+=(h1(gl_FragCoord.xy)-.5)/255.; o=vec4(c,1.); }`;

const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
function camera(eye, at, fov, aspect, shift, jit) {
  const f = unit(sub(at, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), k = 1 / Math.tan(fov / 2), n = 0.5, z = 160;
  const row = [[...r, -dot(r, eye)], [...u, -dot(u, eye)], [...f, -dot(f, eye)]];
  const X = row[0].map((v, i) => (v * k) / aspect + row[2][i] * (shift[0] + jit[0])), Y = row[1].map((v, i) => v * k + row[2][i] * (shift[1] + jit[1])), Z = row[2].map((v, i) => (v * (z + n)) / (z - n) - (i === 3 ? (2 * z * n) / (z - n) : 0));
  return [0, 1, 2, 3].flatMap((i) => [X[i], Y[i], Z[i], row[2][i]]);
}
const project = (m, p) => { const g = (i) => m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2] + m[i + 12], w = g(3); return [g(0) / w, g(1) / w, w]; };

export const extHtml = (wing, note = '') => `<figure class="ext${glOk ? ' has-3d' : ''}" data-wing="${wing}"><div class="ext-view"><img src="real/${wing}-night.webp" alt="${esc(WINGS[wing].alt)}" width="1200" height="750" loading="lazy" decoding="async"></div>
  <figcaption class="cap">${note}現地の映像をもとに起こした${esc(wingName(wing))}の模型です。寸法は目安、夜の明かりとぬれた床は演出です。</figcaption></figure>`;

export function mountExterior(fig, { shop = null } = {}) {
  const host = fig.querySelector('.ext-view');
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(host, fig.dataset.wing, shop).catch((e) => console.warn(e)).finally(() => { if (!host.querySelector('canvas')) fig.classList.remove('has-3d'); }); } }, { rootMargin: '300px 0px' });
  io.observe(host);
}

async function start(host, wing, shopId) {
  if (navigator.connection?.saveData) return;
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;
  const def = WINGS[wing], near = shopId && CLOSE[shopId], b = builder(); def.build(b);
  const sheet = await signs();
  const A = program(gl, FRAG, VERT), S = program(gl, SHOW);
  const mesh = gl.createVertexArray(), full = gl.createVertexArray(); gl.bindVertexArray(full); quad(gl);
  gl.bindVertexArray(mesh); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(b.v), gl.STATIC_DRAW);
  [3, 3, 3, 2, 2].reduce((at, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, at * 4); return at + n; }, 0);
  const count = b.v.length / 13;
  const tex = (unitNo, set) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unitNo); gl.bindTexture(gl.TEXTURE_2D, t); set(); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  const near2 = () => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); };
  const boxes = new Float32Array(b.solid.length * 8); b.solid.forEach((q, i) => { boxes.set(q.slice(0, 3), i * 4); boxes.set(q.slice(3), (b.solid.length + i) * 4); });
  tex(1, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, b.solid.length, 2, 0, gl.RGBA, gl.FLOAT, boxes); near2(); });
  tex(2, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); });
  const target = (unitNo, depth, mip) => { const f = gl.createFramebuffer(); let t = null, d = null; return { f, set(w, h) { if (t) gl.deleteTexture(t); if (d) gl.deleteRenderbuffer(d); t = tex(unitNo, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
    this.w = w; this.h = h; } }; };
  const R = target(3, true), F = target(4, true), G = target(5, false, true);
  const COPY = program(gl, '#version 300 es\nprecision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform float a; void main(){ vec4 c=min(texture(t,vec2(v.x,1.-v.y)),vec4(24.)); o=vec4(c.rgb*a,c.a*a); }');
  gl.useProgram(A.p); const u = A.u; const mid = [0, 1, 2].map((i) => (def.box[0][i] + def.box[1][i]) / 2);
  gl.uniform1i(u.uBox, 1); gl.uniform1i(u.uSign, 2); gl.uniform1i(u.uRef, 3); gl.uniform1i(u.uBN, b.solid.length); gl.uniform1i(u.uLN, b.lights.length); gl.uniform1f(u.uFl, def.floor); gl.uniform3fv(u.uMid, mid);
  gl.uniform3fv(u.uLP, b.lights.flatMap((l) => l.p)); gl.uniform3fv(u.uLC, b.lights.flatMap((l) => l.c.map((k) => k * (near && !near.all && l.shop && l.shop !== shopId ? 0.4 : 1))));

  const tags = document.createElement('div'); tags.className = near ? 'ext-tags is-near' : 'ext-tags';
  const list = [...Object.entries(def.pins).filter(([id]) => !near || id === shopId).map(([id, at]) => { const s = shops.find((v) => v.id === id); return { at, spare: SPARE[id], html: `<${near ? 'span' : `a href="shop.html?id=${id}"`}${s.paused ? ' class="off"' : ''}>${esc(s.name)}${s.paused ? '<small>休業中</small>' : ''}</${near ? 'span' : 'a'}>` }; }), ...(near ? [] : def.vacant).map(([t, at]) => ({ at, html: `<span>${t}</span>`, minor: true }))];
  tags.innerHTML = list.map((t) => `<div class="ext-tag${t.minor ? ' minor' : ''}">${t.html}<i></i></div>`).join(''); list.forEach((t, i) => { t.el = tags.children[i]; });

  const v0 = near ?? def, view = { az: v0.az, el: v0.el }, goal = { ...view }; let W = 0, H = 0, n = 0, raf = 0, lanes = 1, moving = false, seen = false, dead = false, last = 0, slow = 0, scale = 1, cam = null;
  const [lo, hi] = v0.box, corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]), at = [0, 1, 2].map((i) => (lo[i] + hi[i]) / 2), fov = 0.5;
  const lane = () => 44;
  const aim = () => {
    const d = [def.dir * Math.cos(view.az) * Math.cos(view.el), Math.sin(view.el), def.dir * Math.sin(view.az) * Math.cos(view.el)], top = 0.97 - (2 * (4 + lanes * lane())) / H, side = 0.95; let a = 4, z = 160, best;
    for (let i = 0; i < 22; i++) { const m = (a + z) / 2, eye = at.map((k, j) => k + d[j] * m), M0 = camera(eye, at, fov, W / H, [0, 0], [0, 0]), pts = corners.map((p) => project(M0, p)), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const ok = pts.every((p) => p[2] > 1) && x1 - x0 < side * 2 && y1 - y0 < top + 0.84; if (ok) { z = m; best = { eye, shift: [-(x0 + x1) / 2, (top - 0.84) / 2 - (y0 + y1) / 2] }; } else a = m; }
    cam = best; n = 0; };
  const matrix = (j) => camera(cam.eye, at, fov, W / H, cam.shift, j);
  const paint = () => {
    const soft = !moving; const k = n + 1, hal = (i, base) => { let f = 1, r = 0; while (i) { f /= base; r += f * (i % base); i = Math.floor(i / base); } return r; };
    const vp = matrix(soft ? [((hal(k, 2) - 0.5) * 2) / F.w, ((hal(k, 3) - 0.5) * 2) / F.h] : [0, 0]);
    gl.useProgram(A.p); gl.bindVertexArray(mesh); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform1f(u.uSeed, soft ? k : 0); gl.uniform1f(u.uSoft, soft ? 1 : 0);
    gl.activeTexture(gl.TEXTURE3); const ref = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.uniform1f(u.uMir, 1); gl.uniform2f(u.uRes, R.w, R.h); gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.viewport(0, 0, R.w, R.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.bindTexture(gl.TEXTURE_2D, ref); gl.uniform1f(u.uMir, 0); gl.uniform2f(u.uRes, F.w, F.h); gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, F.w, F.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(full); gl.useProgram(COPY.p); gl.uniform1i(COPY.u.t, 4); gl.uniform1f(COPY.u.a, soft ? 1 / k : 1); gl.bindFramebuffer(gl.FRAMEBUFFER, G.f);
    if (soft && n) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 - 1 / k); gl.blendFunc(gl.ONE, gl.CONSTANT_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE5); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(S.p); gl.uniform1i(S.u.t, 5); gl.uniform3f(S.u.uBg, 11 / 255, 22 / 255, 32 / 255); gl.uniform2f(S.u.uPx, 1 / F.w, 1 / F.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    n = soft ? k : 0; };
  const place = (items) => { let best = null;
    const attempt = (order) => { const rows = []; let bad = 0;
      for (const i of order) { const half = i.w / 2, fit = (x) => Math.min(W - half - 4, Math.max(half + 4, x)); let hit = null;
        const find = (strict) => { for (let r = 0; r < 6 && !hit; r++) for (const o of [0, -0.5, 0.5, -0.9, 0.9, -1.12, 1.12]) { const x = fit(i.x + o * half);
          if ((rows[r] ?? []).some((q) => x - half - 10 < q.b && x + half + 10 > q.a)) continue;
          if (strict && rows.some((row, k) => k !== r && row?.some((q) => (k < r ? q.x > x - half - 5 && q.x < x + half + 5 : i.x > q.a - 5 && i.x < q.b + 5)))) continue; hit = { r, o, x }; break; } };
        find(true); if (!hit) { bad++; find(false); } if (!hit) return; i.r = hit.r; i.o = hit.o; (rows[hit.r] ??= []).push({ a: hit.x - half, b: hit.x + half, x: i.x }); }
      const cost = bad * 100 + rows.length * 10 + order.reduce((t, i) => t + Math.abs(i.o), 0); if (!best || cost < best.cost) best = { cost, rows: rows.length, at: new Map(order.map((i) => [i.t, { r: i.r, o: i.o }])) }; };
    const walk = (done, rest) => { if (!rest.length) attempt(done); rest.forEach((q, k) => walk([...done, q], rest.filter((_, j) => j !== k))); }; walk([], items); return best; };
  const { x: tx, h: th, y: ty } = WE.canopy, cover = wing === 'west' ? [...b.solid, [tx[0], th[0], ty[0], tx[1], th[1], ty[1]]] : b.solid;
  const behind = (p) => { const d = sub(p, cam.eye), far = Math.hypot(...d); return cover.some((q) => { let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const m = (q[i] - cam.eye[i]) / d[i], k = (q[i + 3] - cam.eye[i]) / d[i]; t0 = Math.max(t0, Math.min(m, k)); t1 = Math.min(t1, Math.max(m, k)); } return t1 > t0 && (1 - t1) * far > 1; }); };
  let spots = null;
  const measure = () => { const m = matrix([0, 0]); return list.filter((t) => { t.el.hidden = Boolean(t.minor) && (W < 700 || H < 360); return !t.el.hidden; }).map((t) => { const seenAt = [t.at, t.spare].find((q) => q && !behind(q)), p = project(m, seenAt ?? t.at), b2 = t.el.firstElementChild; return { t, off: !seenAt, x: ((p[0] + 1) / 2) * W, y: ((1 - p[1]) / 2) * H, w: b2.offsetWidth, h: b2.offsetHeight }; }); };
  const label = (again) => { let items = measure(); if (!items.length) return;
    if (again || !spots) for (let k = 0; ; k++) { spots = place(items); if (spots.rows === lanes || k > 3 || (k && spots.rows < lanes)) break; lanes = spots.rows; aim(); items = measure(); }
    for (const i of items) { i.t.el.classList.toggle('is-behind', i.off); const { r, o } = spots.at.get(i.t), half = i.w / 2, cx = Math.min(W - half - 4, Math.max(half + 4, i.x + o * half)), y = 9 + r * lane(); i.t.el.style.transform = `translate(${cx.toFixed(1)}px,${y}px)`; const line = i.t.el.lastElementChild; line.style.height = `${Math.max(0, i.y - y - i.h - 2).toFixed(1)}px`; line.style.top = `${i.h}px`; line.style.left = `${(i.x - cx).toFixed(1)}px`; } };
  const SAMPLES = matchMedia('(pointer: coarse)').matches ? 36 : 64;
  const frame = (now) => { raf = 0; if (dead || !seen || !W) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); if (last && now - last > 70 && now - last < 600 && ++slow > 8 && scale > 0.6) { scale *= 0.75; slow = 0; size(true); } last = now;
    const go = Math.abs(goal.az - view.az) + Math.abs(goal.el - view.el) > 0.0008; const was = moving; moving = go || Boolean(drag?.on);
    if (go) { const s = reduced.matches ? 1 : 1 - Math.exp(-dt * 12); view.az += (goal.az - view.az) * s; view.el += (goal.el - view.el) * s; } if (go || !cam) { aim(); label(!go); } if (was !== moving) n = 0;
    if (moving || n < SAMPLES) paint(); if (!host.classList.contains('is-on')) host.classList.add('is-on');
    if (!go && was && !drag?.on) label(true); if (go || (n < SAMPLES && !drag?.on)) raf ||= requestAnimationFrame(frame); else last = 0; };
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const size = (force) => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h || (!force && w === W && h === H)) return; W = w; H = h; const d = Math.min(devicePixelRatio, w < 560 ? 2 : 1.5) * scale; cv.width = Math.round(w * d); cv.height = Math.round(h * d); F.set(cv.width, cv.height); G.set(cv.width, cv.height); R.set(cv.width >> 1, cv.height >> 1); n = 0; spots = null; aim(); label(true); wake(); };
  let drag = null;
  host.addEventListener('pointerdown', (e) => { if (e.isPrimary && !e.button) drag = { x: e.clientX, y: e.clientY, az: goal.az, el: goal.el, on: false, id: e.pointerId, mouse: e.pointerType === 'mouse' }; });
  let mute = 0;
  host.addEventListener('click', (e) => { if (performance.now() < mute) { e.preventDefault(); e.stopPropagation(); } mute = 0; }, true);
  host.addEventListener('dragstart', (e) => e.preventDefault());
  host.addEventListener('pointermove', (e) => { if (drag?.id !== e.pointerId) return; if (drag.mouse && !e.buttons) { drag = null; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && (drag.mouse ? Math.abs(dx) + Math.abs(dy) > 6 : Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy))) { drag.on = true; host.setPointerCapture(e.pointerId); host.classList.add('is-drag'); }
    if (drag.on) { const c = (k, a, z) => Math.min(z, Math.max(a, k)); goal.az = c(drag.az + dx * 0.004, ...(v0.range ?? def.range)); if (drag.mouse) goal.el = c(drag.el + dy * 0.003, ...(v0.tilt ?? [0.04, 0.6])); wake(); } });
  const end = (e) => { if (drag?.id !== e.pointerId) return; const { on, mouse } = drag; drag = null; if (!on) return; if (mouse && e.type === 'pointerup') mute = performance.now() + 80; host.classList.remove('is-drag'); n = 0; wake(); };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  cv.addEventListener('webglcontextlost', () => { dead = true; cancelAnimationFrame(raf); host.classList.remove('is-on'); cv.remove(); tags.remove(); host.parentNode.classList.remove('has-3d'); });
  host.append(cv, tags); new ResizeObserver(() => size()).observe(host);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(host); size();
}
