import * as THREE from '../../vendor/three/three.module.min.js';
import { plan } from '../../data.js';
import { buildReal } from '../../real/building-real.js';
import { heightsEst as H, mainEst, westEst } from '../../real/facts.js';

export { THREE };
const M = plan.wings.main.offsetX;
const D2R = Math.PI / 180;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

const LAMPS = {
  pudding: [{ at: [2.7, 2.3, 3.8], power: 15, halo: 7 }, { at: [6.7, 2.3, 8.5], power: 6, halo: 3.6 }, { at: [13.4, 2.4, 8.7], power: 9, halo: 4.6 }],
  zin: [{ at: [15.6, 2.7, 11.6], power: 15, halo: 6 }],
  umigohan: [{ at: [3.3, 2.3, 19.2], power: 15, halo: 6.5 }],
  fuwafuwa: [{ at: [M + 14.4, 2.6, 7.6], power: 20, halo: 7 }],
  tsuboimo: [{ at: [M + 15.6, 2, 17], power: 10, halo: 4 }],
  gotetsu: [{ at: [M + 7, 2.2, 15.3], power: 10, halo: 4 }],
  crepe: [{ at: [12.6, 1.8, 14], power: 6, halo: 3 }],
};
const LAMP = '#ff9f38', GLOW_LOW = '#e8892c', GLOW_CORE = '#ffe3a6';

export const CUT = { 1: 2.5, 2: 7.2 };

function pattern(size, metres, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), x = c.getContext('2d');
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  x.fillStyle = '#fff';
  x.fillRect(0, 0, size, size);
  draw(x, size, rnd);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metres, 1 / metres);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const mottle = (a, n, r) => (x, s, rnd) => {
  for (let i = 0; i < n; i++) {
    const cx = rnd() * s, cy = rnd() * s, w = s * r * (0.3 + rnd()), g = (dx, dy) => { const k = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, w); k.addColorStop(0, `rgba(40,30,25,${a * rnd()})`); k.addColorStop(1, 'rgba(40,30,25,0)'); x.fillStyle = k; x.fillRect(0, 0, s, s); };
    const back = seedless(cx, cy, w, s);
    for (const [dx, dy] of back) g(dx, dy);
  }
};
const seedless = (cx, cy, w, s) => [-s, 0, s].flatMap((dx) => [-s, 0, s].map((dy) => [dx, dy])).filter(([dx, dy]) => cx + dx + w > 0 && cx + dx - w < s && cy + dy + w > 0 && cy + dy - w < s);
const blocks = (nx, ny, joint, spread, half) => (x, s, rnd) => {
  const w = s / nx, h = s / ny;
  for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) {
    const v = 255 - Math.round(rnd() * spread);
    x.fillStyle = `rgb(${v},${v - Math.round(rnd() * spread * 0.25)},${v - Math.round(rnd() * spread * 0.4)})`;
    x.fillRect((i - (half && j % 2 ? 0.5 : 0)) * w, j * h, w, h);
  }
  x.fillStyle = joint;
  const t = Math.max(2, s * 0.008);
  for (let j = 0; j < ny; j++) { x.fillRect(0, j * h, s, t); for (let i = 0; i <= nx; i++) x.fillRect((i - (half && j % 2 ? 0.5 : 0)) * w, j * h, t, h); }
};

const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, k) => a + (b - a) * k;

export async function createStage(host, { onFrame, onLost, props = true } = {}) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  await Promise.race([document.fonts.load('600 20px "IBM Plex Sans JP"', '潮さい市場ふわ沼津魚健海ごはん食堂鮮丼工房尽'), new Promise((r) => { setTimeout(r, 1200); })]).catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.3, 400);
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 40), planes = [plane];

  const real = buildReal(plan, { props });
  const plaster = pattern(512, 5, mottle(0.07, 46, 0.2)), rough = pattern(512, 3.4, mottle(0.13, 90, 0.09));
  const maps = {
    tile: pattern(512, 1.6, blocks(4, 4, 'rgba(96,74,60,.75)', 34)), paving: pattern(512, 2.4, blocks(6, 12, 'rgba(70,66,64,.55)', 46, true)), stairTile: pattern(256, 1.2, blocks(4, 4, 'rgba(30,30,30,.5)', 26)),
    asphalt: rough, concrete: rough, mortar: rough, roof: rough, tread: rough, deck: rough,
    stucco: plaster, mainWall: plaster, frame: plaster, greyWall: plaster, redBrown: plaster, pinkPanel: plaster, mainCream: plaster, clapboard: plaster, yellow: plaster, parapet: plaster, cornice: plaster,
  };
  real.repaint((name, hex) => new THREE.MeshLambertMaterial({ color: name === 'glass' ? '#5d7684' : name === 'unseen' ? '#a9a59f' : hex, map: maps[name] ?? null, side: THREE.DoubleSide, clippingPlanes: planes, clipShadows: true }));
  const span = [-7, M + plan.wings.main.w + 6, -2, plan.wings.west.d + 2];
  for (const m of real.layers.site.children) if (['asphalt', 'paving', 'concrete'].includes(m.userData.material)) {
    m.material = m.material.clone();
    m.material.transparent = true;
    m.material.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
        .replace('#include <opaque_fragment>', `diffuseColor.a *= smoothstep(${span[0].toFixed(1)}, ${(span[0] + 4.5).toFixed(1)}, vAt.x) * smoothstep(${span[1].toFixed(1)}, ${(span[1] - 4).toFixed(1)}, vAt.x) * smoothstep(${span[2].toFixed(1)}, ${(span[2] + 2).toFixed(1)}, vAt.z) * smoothstep(${span[3].toFixed(1)}, ${(span[3] - 2).toFixed(1)}, vAt.z);\n#include <opaque_fragment>`);
    };
  }
  scene.add(real.group);
  const groundBox = [span[0] + 3, 0, span[1] - 3, plan.wings.west.d];

  const rooms = new Map();
  for (const s of new Set(real.meshes.map((m) => m.userData.shop).filter((id) => id && !id.includes('/')))) rooms.set(s, { lit: 0, hot: 0, to: 0, uLit: { value: 0 }, uHot: { value: 0 }, lights: [], halos: [] });
  for (const m of real.meshes) {
    const room = rooms.get(m.userData.shop);
    if (!room || !['glass', 'opening', 'navy'].includes(m.userData.material)) continue;
    m.geometry.computeBoundingBox();
    const { min, max } = m.geometry.boundingBox;
    m.material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, clipping: true, clippingPlanes: planes,
      uniforms: { uOff: { value: new THREE.Color(m.userData.material === 'glass' ? '#3f5866' : m.userData.material === 'navy' ? '#14294a' : '#1b1c22') }, uLow: { value: new THREE.Color(GLOW_LOW) }, uCore: { value: new THREE.Color(GLOW_CORE) }, uY: { value: new THREE.Vector2(min.y, max.y) }, uLit: room.uLit, uHot: room.uHot },
      vertexShader: `varying vec3 vAt;
#include <clipping_planes_pars_vertex>
void main() { vAt = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <clipping_planes_vertex>
}`,
      fragmentShader: `uniform vec3 uOff, uLow, uCore; uniform vec2 uY; uniform float uLit, uHot; varying vec3 vAt;
#include <clipping_planes_pars_fragment>
void main() {
#include <clipping_planes_fragment>
  float k = clamp((vAt.y - uY.x) / (uY.y - uY.x), 0.0, 1.0), a = vAt.x + vAt.z;
  float pool = 0.5 + 0.5 * cos(a * 2.6);
  vec3 on = mix(uLow, uCore, smoothstep(0.0, 0.95, k * 0.75 + pool * 0.35)) * mix(0.72, 1.18, k);
  gl_FragColor = vec4(mix(uOff * (0.55 + 0.45 * k), on, uLit) * (1.0 + uHot * 0.45) + uHot * 0.05, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    });
  }
  const haloMap = (() => {
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [k, a] of [[0, 0.6], [0.2, 0.34], [0.5, 0.1], [1, 0]]) g.addColorStop(k, `rgba(255,178,84,${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  for (const [id, list] of Object.entries(LAMPS)) for (const { at, power, halo } of list) {
    const room = rooms.get(id);
    if (!room) continue;
    const light = new THREE.PointLight(LAMP, 0, 11, 1.7);
    light.position.set(...at);
    scene.add(light);
    room.lights.push([light, power]);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, clippingPlanes: planes }));
    s.position.set(...at);
    s.scale.setScalar(halo);
    scene.add(s);
    room.halos.push(s);
  }

  scene.add(new THREE.HemisphereLight('#c9d5e6', '#6e6259', 1.45));
  const sun = (from, color, power) => { const l = new THREE.DirectionalLight(color, power); l.position.set(24 + from[0], from[1], 10 + from[2]); l.target.position.set(24, 0, 10); scene.add(l, l.target); return l; };
  const key = sun([-46, 40, 30], '#ffe2c4', 1.7);
  sun([50, 26, 14], '#f3e6d8', 1.4);
  sun([-14, 20, -46], '#f0e2d6', 0.75);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -34, right: 34, top: 24, bottom: -24, near: 5, far: 130 });
  key.shadow.normalBias = 0.05;
  key.shadow.bias = -0.0006;
  for (const m of real.meshes) { m.castShadow = m.userData.layer !== 'site'; m.receiveShadow = true; }

  function sign([w, h], pos, turn, draw) {
    const s = 150, c = Object.assign(document.createElement('canvas'), { width: Math.round(w * s), height: Math.round(h * s) }), x = c.getContext('2d');
    x.scale(s, s);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    draw(x, w, h);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, clippingPlanes: planes }));
    m.position.set(...pos);
    m.rotation.y = turn * D2R;
    m.receiveShadow = true;
    scene.add(m);
  }
  const face = (px, bold = 600) => `${bold} ${px}px "IBM Plex Sans JP", "Yu Gothic", sans-serif`;
  function lettering() {
    const u = westEst.umigohanSign, z = westEst.zin.sign, a = mainEst.arch, g = mainEst.greenSign, t = westEst.wallText;
    sign([u.y[1] - u.y[0], u.h[1] - u.h[0]], [4.42, (u.h[0] + u.h[1]) / 2, (u.y[0] + u.y[1]) / 2], -90, (x, w, h) => { x.fillStyle = '#4b473d'; x.font = face(0.29); x.fillText('沼津魚健', 0.8, h / 2); x.font = face(0.56); x.fillText('海ごはん食堂', 3.28, h / 2 + 0.02, 3.3); });
    sign([z.y[1] - z.y[0], z.h[1] - z.h[0]], [14.5, (z.h[0] + z.h[1]) / 2, (z.y[0] + z.y[1]) / 2], -90, (x, w, h) => { x.fillStyle = '#4a2f2b'; x.font = face(0.4); x.fillText('海鮮丼工房 尽', w / 2, h / 2 + 0.02); });
    sign([a.y[1] - a.y[0], H.archTop - H.archSpring], [M + a.x + 0.16, (H.archTop + H.archSpring) / 2, (a.y[0] + a.y[1]) / 2], 90, (x, w) => { x.fillStyle = '#48507c'; x.font = face(0.62); x.fillText('潮さい市場', w * 0.46, 0.72); x.fillStyle = '#f3f2e6'; x.font = face(0.27, 500); x.fillText('SHIOSAI ICHIBA', w * 0.72, 1.62); });
    sign([4, 0.6], [M + mainEst.creamWall.x + 0.43, (g.h[0] + g.h[1]) / 2, 9.3], 90, (x, w, h) => { x.fillStyle = '#48507c'; x.font = face(0.46); x.fillText('ふ わ ふ わ', w / 2, h / 2 + 0.02); });
    sign([0.9, t.h[1] - t.h[0]], [t.x + 0.2, (t.h[0] + t.h[1]) / 2, 16.47], 180, (x, w, h) => { x.translate(w / 2, h / 2); x.rotate(Math.PI / 2); x.fillStyle = '#7d5a4c'; x.font = face(0.66, 500); x.fillText('SHIOSAI ICHIBA', 0, 0, h - 0.1); });
  }
  lettering();

  let size = [1, 1];
  const dirOf = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  function solve(p) {
    if (p.eye) {
      const d = new THREE.Vector3(...p.eye).sub(new THREE.Vector3(...p.look)), dist = d.length();
      const aspect = size[0] / size[1], fov = aspect > 1.5 ? p.fov : Math.min(84, (2 * Math.atan(Math.tan((p.fov * D2R) / 2) * (1.5 / aspect) ** 0.7)) / D2R);
      return { at: new THREE.Vector3(...p.look), az: Math.atan2(d.x, d.z), el: Math.asin(d.y / dist), dist, fov, sx: 0, sy: 0 };
    }
    const az = p.az * D2R, el = p.el * D2R, dir = dirOf(az, el), right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = new THREE.Vector3().crossVectors(dir, right);
    const tv = Math.tan((p.fov * D2R) / 2), th = (tv * size[0]) / size[1], pad = p.pad ?? [0.04, 0.04, 0.04, 0.04];
    const pts = p.fit.map((q) => { const v = new THREE.Vector3(...q); return [v.dot(right), v.dot(up), v.dot(dir)]; });
    const zs = pts.map((q) => q[2]), mid = (Math.min(...zs) + Math.max(...zs)) / 2;
    let cx = 0, cy = 0, dist = 90;
    for (let i = 0; i < 24; i++) {
      const s = pts.map(([x, y, z]) => [(x - cx) / (dist + mid - z) / th, (y - cy) / (dist + mid - z) / tv]), xs = s.map((q) => q[0]), ys = s.map((q) => q[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const zoom = Math.max((x1 - x0) / (2 - 2 * (pad[1] + pad[3])), (y1 - y0) / (2 - 2 * (pad[0] + pad[2])));
      cx += ((x0 + x1) / 2 - (pad[3] - pad[1])) * th * dist * 0.9;
      cy += ((y0 + y1) / 2 - (pad[2] - pad[0])) * tv * dist * 0.9;
      dist *= 1 + (zoom - 1) * 0.8;
    }
    const at = new THREE.Vector3().addScaledVector(right, cx).addScaledVector(up, cy).addScaledVector(dir, mid);
    return { at, az, el, dist, fov: p.fov };
  }
  let pose = null, now = null, move = null;
  const tilt = { az: 0, el: 0 }, want = { az: 0, el: 0 };
  function place() {
    const az = now.az + tilt.az, el = Math.min(1.5, now.el + tilt.el), dir = dirOf(az, el);
    if (pose.eye && !move) { const eye = now.at.clone().addScaledVector(dirOf(now.az, now.el), now.dist); cam.position.copy(eye); cam.lookAt(eye.clone().sub(dir)); } else if (tilt.az || tilt.el) {
      const hub = new THREE.Vector3(...(pose.hub ?? now.at.toArray())), back = now.at.clone().sub(hub), r0 = new THREE.Vector3(Math.cos(now.az), 0, -Math.sin(now.az)), r1 = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
      const d0 = dirOf(now.az, now.el), u0 = new THREE.Vector3().crossVectors(d0, r0), u1 = new THREE.Vector3().crossVectors(dir, r1);
      const at = hub.clone().addScaledVector(r1, back.dot(r0)).addScaledVector(u1, back.dot(u0)).addScaledVector(dir, back.dot(d0));
      cam.position.copy(at).addScaledVector(dir, now.dist);
      cam.lookAt(at);
    } else { cam.position.copy(now.at).addScaledVector(dir, now.dist); cam.lookAt(now.at); }
    cam.fov = now.fov;
    cam.aspect = size[0] / size[1];
    cam.near = Math.max(0.15, now.dist < 40 ? 0.15 : now.dist * 0.2);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  let raf = 0, last = 0, visible = true, seen = false, dead = false, cut = 40, cutTo = 40, bake = true, drawn = 0;
  const redraw = () => { if (!dead && visible && now) raf ||= requestAnimationFrame(draw); };
  function draw(t) {
    raf = 0;
    if (dead || !now) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    let busy = false;
    const go = (a, b, k) => { if (calm.matches || Math.abs(b - a) < 0.002) return b; busy = true; return a + (b - a) * (1 - Math.exp(-k * dt)); };
    if (move) {
      move.t = Math.min(1, move.t + dt / move.dur);
      const k = smooth(smooth(move.t)) * 0.35 + smooth(move.t) * 0.65, hop = Math.sin(Math.PI * k), { from: a, to: b } = move;
      now = { at: a.at.clone().lerp(b.at, k), az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k) + hop * move.lift, dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), k)), fov: lerp(a.fov, b.fov, k) };
      if (move.t >= 1) { now = b; move = null; }
      busy = true;
    }
    tilt.az = go(tilt.az, want.az, 7);
    tilt.el = go(tilt.el, want.el, 7);
    const before = cut;
    cut = Math.abs(cutTo - cut) < 0.02 ? cutTo : go(cut, cutTo, 4.5);
    plane.constant = cut;
    if (cut !== before) bake = true;
    for (const r of rooms.values()) {
      r.lit = go(r.lit, r.to, 7);
      r.hot = go(r.hot, r.hotTo ?? 0, 12);
      r.uLit.value = r.lit;
      r.uHot.value = r.hot;
      for (const [l, p] of r.lights) l.intensity = p * r.lit * (1 + r.hot * 0.5);
      for (const s of r.halos) s.material.opacity = r.lit * (0.62 + r.hot * 0.2);
    }
    place();
    onFrame?.(go);
    if (bake) { renderer.shadowMap.needsUpdate = true; bake = false; }
    renderer.render(scene, cam);
    drawn++;
    last = busy ? t : 0;
    if (busy) redraw();
  }
  function measure() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    size = [w, h];
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    if (pose) { const to = solve(pose); if (move) move.to = { ...to, az: to.az + Math.round((move.to.az - to.az) / (2 * Math.PI)) * 2 * Math.PI }; else now = to; }
    redraw();
  }
  const ro = new ResizeObserver(measure);
  ro.observe(host);
  let onSeen = null;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) return; if (!seen) { seen = true; onSeen?.(); } redraw(); });
  io.observe(host);
  const stop = () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); canvas.remove(); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (dead) return; stop(); onLost?.(); });
  measure();

  const ray = new THREE.Raycaster(), v = new THREE.Vector3();
  return {
    scene, layers: real.layers, cam, canvas, rooms, renderer, planes, groundBox, redraw, size: () => size, drawn: () => drawn,
    onSeen(f) { if (seen) f(); else onSeen = f; },
    go(next, sec = 0, { lift = 0, turn = 0 } = {}) {
      pose = next;
      want.az = want.el = 0;
      const to = solve(next);
      if (!sec || calm.matches || !now) { now = to; move = null; tilt.az = tilt.el = 0; place(); redraw(); return; }
      const eye = cam.position.clone(), from = { ...now, az: now.az + tilt.az, el: now.el + tilt.el };
      from.at = eye.clone().addScaledVector(dirOf(from.az, from.el), -now.dist);
      tilt.az = tilt.el = 0;
      let d = ((to.az - from.az + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      if (turn > 0 && d < 0) d += Math.PI * 2;
      if (turn < 0 && d > 0) d -= Math.PI * 2;
      move = { from, to: { ...to, az: from.az + d }, t: 0, dur: sec, lift };
      redraw();
    },
    get moving() { return !!move; },
    get pose() { return pose; },
    tilt(az, el = want.el) { want.az = az; want.el = el; redraw(); },
    get want() { return want; },
    cut(h, sudden) { cutTo = h; if (sudden || calm.matches) cut = h; bake = true; redraw(); },
    get cutAt() { return cut; },
    light(id, on) { const r = rooms.get(id); if (r && r.to !== (on ? 1 : 0)) { r.to = on ? 1 : 0; redraw(); } },
    heat(id) { for (const [k, r] of rooms) r.hotTo = k === id ? 1 : 0; redraw(); },
    project(x, y, z) { v.set(x, y, z).project(cam); return v.z > 1 ? null : [((v.x + 1) / 2) * size[0], ((1 - v.y) / 2) * size[1]]; },
    hit(px, py, extra = []) {
      ray.setFromCamera(new THREE.Vector2((px / size[0]) * 2 - 1, 1 - (py / size[1]) * 2), cam);
      return ray.intersectObjects([...real.meshes, ...extra], false).find((h) => h.object.visible && h.point.y <= cut + (extra.includes(h.object) ? 0.2 : 0.02)) ?? null;
    },
    dispose() { stop(); real.dispose(); renderer.dispose(); },
  };
}

export function shopAt({ x, y, z }) {
  const inside = (u) => { const [a, b, w, d] = u.rect, o = plan.wings[u.wing].offsetX; return x > o + a - 0.7 && x < o + a + w + 0.3 && z > b - 0.3 && z < b + d + 0.3; };
  const upper = y > (x > M - 2 ? H.mainFloor2 : H.floor2) + 0.05, at = plan.units.filter(inside);
  const own = at.filter((u) => u.floor === (upper ? 2 : 1));
  return (own.find((u) => u.kind === 'shop') ?? (own.length ? null : at.find((u) => u.kind === 'shop')))?.shop ?? null;
}
