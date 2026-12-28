import { DYE, H, W, flagSvgFile, groundOf, lettering, letterColor } from './flags.js';

const THREE = window.AFRAME.THREE;
export const DISPLAY = '"Kaisei Tokumin", "Yu Mincho", "Hiragino Mincho ProN", serif';
export const TEXT = '"BIZ UDPGothic", "Yu Gothic", "Hiragino Sans", sans-serif';

export class Batch {
  pos = []; nor = []; col = []; uv = []; idx = []; edges = [];
  quad(a, b, c, d, n, color, uv, shade = [1, 1, 1, 1]) {
    const i = this.pos.length / 3, k = new THREE.Color(color);
    [a, b, c, d].forEach((v, j) => { this.pos.push(...v); this.nor.push(...n); this.col.push(k.r * shade[j], k.g * shade[j], k.b * shade[j]); this.uv.push(...uv[j]); });
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  box([x0, y0, z0, x1, y1, z1], color, { edge = false, ground = 0.12, uv = 0.25 } = {}) {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    if (z1 < z0) [z0, z1] = [z1, z0];
    const lo = 1 - ground, s = [lo, lo, 1, 1], T = (u, v) => [u * uv, v * uv];
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], color, [T(x0, y0), T(x1, y0), T(x1, y1), T(x0, y1)], s);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], color, [T(x1, y0), T(x0, y0), T(x0, y1), T(x1, y1)], s);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], color, [T(z1, y0), T(z0, y0), T(z0, y1), T(z1, y1)], s);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], color, [T(z0, y0), T(z1, y0), T(z1, y1), T(z0, y1)], s);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], color, [T(x0, z1), T(x1, z1), T(x1, z0), T(x0, z0)]);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], color, [T(x0, z0), T(x1, z0), T(x1, z1), T(x0, z1)]);
    if (edge) {
      const p = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) this.edges.push(...p[a], ...p[b]);
    }
  }
  poly(pts, color, { uv = 1, v = uv } = {}) {
    const [a, b, c] = pts.slice(0, 3).map((p) => new THREE.Vector3(...p)), n = b.sub(a).cross(c.sub(a)).normalize(), i = this.pos.length / 3, k = new THREE.Color(color), up = Math.abs(n.y) > 0.7, foot = !up && Math.min(...pts.map((p) => p[1])) < 0.5;
    for (const p of pts) {
      const s = foot ? 0.84 + 0.16 * Math.min(1, p[1] / 1.4) : 1, [x, y] = up ? [p[0], -p[2]] : Math.abs(n.x) > Math.abs(n.z) ? [p[2] * -Math.sign(n.x), p[1]] : [p[0] * Math.sign(n.z), p[1]];
      this.pos.push(...p); this.nor.push(n.x, n.y, n.z); this.col.push(k.r * s, k.g * s, k.b * s); this.uv.push(x * uv, y * v);
    }
    for (let j = 1; j < pts.length - 1; j++) this.idx.push(i, i + j, i + j + 1);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
  mesh(material, lineMaterial) {
    const g = this.geometry();
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    if (this.edges.length && lineMaterial) {
      const e = new THREE.BufferGeometry();
      e.setAttribute('position', new THREE.Float32BufferAttribute(this.edges, 3));
      m.add(new THREE.LineSegments(e, lineMaterial));
    }
    return m;
  }
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  draw(c.getContext('2d'), c.width, c.height);
  return c;
}
export function texture(c, { repeat = false, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

const loadImage = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export const loadFlag = (id) => loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(flagSvgFile(id))}`);

function name(g, shop, k) {
  const t = lettering(shop.name), [fill, edge] = letterColor(shop.id);
  g.font = `800 ${t.size * k}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge) { g.strokeStyle = edge; g.lineWidth = 16 * k; g.strokeText(shop.name, t.x * k, t.y * k); }
  g.fillStyle = fill; g.fillText(shop.name, t.x * k, t.y * k);
}
function weave(g, w, h) {
  g.globalAlpha = 0.05; g.fillStyle = '#000';
  for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  g.globalAlpha = 1;
}
export const flagCanvas = (shop, img, w) => canvas(w, (w * H) / W, (g, cw, ch) => {
  g.fillStyle = groundOf(shop.id); g.fillRect(0, 0, cw, ch);
  if (img) g.drawImage(img, 0, 0, cw, ch);
  name(g, shop, cw / W); weave(g, cw, ch);
});
export const norenCanvas = (shop, img, aspect) => canvas(768, 768 / aspect, (g, w, h) => {
  g.fillStyle = groundOf(shop.id); g.fillRect(0, 0, w, h);
  if (img) { const sw = W - 70, sh = sw / aspect; g.drawImage(img, 70, H - sh, sw, sh, 0, 0, w, h); }
  g.fillStyle = 'rgb(0 0 0 / .18)'; g.fillRect(0, 0, w, 10); weave(g, w, h);
});
export const noboriCanvas = (shop, img) => canvas(320, 1032, (g, w, h) => {
  g.fillStyle = groundOf(shop.id); g.fillRect(0, 0, w, h);
  if (img) { const sw = (H * w) / (h * 0.36); g.drawImage(img, W - sw - 6, 0, sw, H, 0, h * 0.64, w, h * 0.36); }
  g.fillStyle = DYE.ki; g.fillRect(0, 0, w, 16); g.fillRect(0, 0, 12, h);
  const t = [...shop.name.replace(/\s/g, '')], [fill] = letterColor(shop.id), step = Math.min(150, (h * 0.6) / t.length);
  g.fillStyle = fill; g.font = `800 ${step * 0.94}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  t.forEach((ch, i) => { g.save(); g.translate(w / 2 + 6, 34 + step * (i + 0.5)); if (ch === 'ー') g.rotate(Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); });
  weave(g, w, h);
});
export const signCanvas = (text, aspect, bg, fg) => canvas(1024, 1024 / aspect, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = 0.5; g.lineWidth = h * 0.03; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88); g.globalAlpha = 1;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  let size = h * 0.66;
  do { g.font = `800 ${size}px ${DISPLAY}`; size -= 2; } while (g.measureText(text).width > w - h * 0.4);
  g.fillText(text, w / 2, h * 0.53);
});
export const discCanvas = (shop, img) => canvas(720, 640, (g, w, h) => { g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, 7); g.clip(); g.fillStyle = groundOf(shop.id); g.fillRect(0, 0, w, h); if (img) g.drawImage(img, w * 0.5 - (h * W) / H / 2 - 20, 0, (h * W) / H, h); g.lineWidth = 26; g.strokeStyle = DYE.ki; g.stroke(); });
export const wallCanvas = (text, color) => canvas(160, 1020, (g, w, h) => {
  g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `400 118px ${DISPLAY}`; g.scale(Math.min(1.15, (h - 20) / g.measureText(text).width), 1); g.fillText(text, 0, 4);
});
export const archCanvas = (name, roman, aspect, color) => canvas(1400, 1400 / aspect, (g, w, h) => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `800 ${h * 0.31}px ${DISPLAY}`; g.fillText(name, w * 0.53, h * 0.34);
  g.fillStyle = '#f4f1e4'; g.font = `400 ${h * 0.125}px ${DISPLAY}`; g.fillText(roman, w * 0.71, h * 0.79);
});
export const lightFall = () => canvas(8, 256, (g, w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#fff'); a.addColorStop(0.45, '#f1ece4'); a.addColorStop(1, '#a89c90'); g.fillStyle = a; g.fillRect(0, 0, w, h); });

export const UV = { tile: 1 / 2.8, blocks: 1 / 3.2, planks: 1 / 2, panel: 1 / 4, plaster: 1 / 5 };
const speck = (g, w, n, seed, a = 0.07) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.4 ? `rgb(60 45 35 / ${a})` : `rgb(255 255 255 / ${a * 2})`; g.fillRect(r() * w, r() * w, 1 + r() * 3, 1 + r() * 3); } };
const stain = (g, w, n, seed, a) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * w, q = 30 + r() * 110, c = r() > 0.5 ? '90 66 50' : '255 255 255', k = a * (0.5 + r()); for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) { const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); f.addColorStop(0, `rgb(${c} / ${k})`); f.addColorStop(1, `rgb(${c} / 0)`); g.fillStyle = f; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } } };
const square = (draw, base = '#f4f2ee') => () => canvas(512, 512, (g, w) => { g.fillStyle = base; g.fillRect(0, 0, w, w); draw(g, w); });
export const grain = {
  tile: square((g, w) => { const r = rng(17), n = 8, c = w / n; g.fillStyle = '#8f8379'; g.fillRect(0, 0, w, w); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = r(); g.fillStyle = k < 0.3 ? '#fbf3ef' : k < 0.55 ? '#f3dcd2' : k < 0.8 ? '#e9e2da' : '#dcc8be'; g.fillRect(x * c + 1.5, y * c + 1.5, c - 3, c - 3); } speck(g, w, 1600, 3); }),
  blocks: square((g, w) => { const r = rng(9), n = 10, c = w / n; g.fillStyle = '#a9a39b'; g.fillRect(0, 0, w, w); for (let y = 0; y < n; y++) for (let x = 0; x < 5; x++) { const k = r(); g.fillStyle = k < 0.35 ? '#ffffff' : k < 0.7 ? '#efe9e2' : '#dcd6d2'; const X = x * c * 2 + (y % 2) * c; for (const d of [0, -w]) g.fillRect(X + d + 1.2, y * c + 1.2, c * 2 - 2.4, c - 2.4); } speck(g, w, 1400, 5); }),
  planks: square((g, w) => { const r = rng(23), n = 8, c = w / n; for (let i = 0; i < n; i++) { const v = 222 + r() * 33; g.fillStyle = `rgb(${v} ${v * 0.985} ${v * 0.96})`; g.fillRect(0, i * c, w, c); g.fillStyle = 'rgb(60 40 25 / .4)'; g.fillRect(0, i * c, w, 1.5); for (let j = 0; j < 7; j++) { g.fillStyle = `rgb(80 52 30 / ${0.05 + r() * 0.09})`; g.fillRect(r() * w * 0.6, i * c + r() * c, w * (0.2 + r() * 0.5), 1 + r()); } if (r() > 0.4) { g.fillStyle = 'rgb(90 50 22 / .5)'; g.beginPath(); g.ellipse(r() * w, i * c + c * (0.3 + r() * 0.4), 5, 3.5, 0, 0, 7); g.fill(); } } }),
  panel: square((g, w) => { stain(g, w, 16, 31, 0.05); speck(g, w, 1500, 7, 0.05); g.fillStyle = 'rgb(70 45 35 / .38)'; g.fillRect(0, 0, w, 2); g.fillRect(0, w / 2, w, 2); g.fillRect(0, 0, 2, w); }),
  plaster: square((g, w) => { stain(g, w, 34, 13, 0.075); speck(g, w, 5200, 11, 0.05); }),
};
export const floorText = (text, color = DYE.ai) => canvas(1024, 300, (g, w, h) => {
  g.fillStyle = color; g.font = `800 200px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6);
});
export const plateCanvas = (text, bg, fg) => canvas(256, 256 * text.length * 0.92 + 60, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32);
  g.fillStyle = fg; g.font = `800 176px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...text].forEach((ch, i) => g.fillText(ch, w / 2, 148 + i * 236));
});
export const hatch = (color) => canvas(128, 128, (g, w) => {
  g.fillStyle = color; g.fillRect(0, 0, w, w); g.strokeStyle = DYE.ki; g.lineWidth = w * 0.26;
  for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(k * w - 20, w + 20); g.lineTo((k + 1) * w + 20, -20); g.stroke(); }
});
export const glow = () => canvas(256, 256, (g) => {
  const a = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  a.addColorStop(0, 'rgb(255 255 255 / 1)'); a.addColorStop(0.35, 'rgb(255 255 255 / .42)'); a.addColorStop(0.7, 'rgb(255 255 255 / .09)'); a.addColorStop(1, 'rgb(255 255 255 / 0)');
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
});
export const cloud = (seed) => canvas(1024, 256, (g) => {
  const r = rng(seed), bars = [[210, 150, 600], [90, 108, 560], [330, 66, 420], [420, 192, 470]].map(([x, y, w]) => [x + r() * 70 - 35, y, w + r() * 90 - 45]);
  const shape = (grow) => { for (const [x, y, w] of bars) { g.beginPath(); g.roundRect(x - grow, y - 21 - grow, w + grow * 2, 42 + grow * 2, 40); g.fill(); } };
  g.fillStyle = '#ffffff'; shape(5);
  g.globalCompositeOperation = 'destination-out'; shape(0);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgb(255 255 255 / .5)'; shape(0);
});
