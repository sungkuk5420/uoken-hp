import { facility, plan, shops } from '../data.js';
import { colorOf, colors, heightsEst, mainEst, westEst } from '../real/facts.js';
import { hoursText, live, placeText } from '../shared.js';
import { list as faceList, names } from './faces.js';
import { DYE, groundOf } from './flags.js';
import * as S from './space.js';
import { Batch, DISPLAY, TEXT, UV, archCanvas, canvas, cloud, discCanvas, flagCanvas, floorText, glow, grain, hatch, lightFall, loadFlag, noboriCanvas, norenCanvas, plateCanvas, rng, signCanvas, texture, wallCanvas } from './paint.js';

const { AFRAME } = window;
const { THREE } = AFRAME;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const maxX = Math.max(...Object.values(plan.wings).map((w) => w.offsetX + w.w));
const SEA = -1.25;

AFRAME.registerSystem('market', {
  init() { this.listeners = []; this.hour = null; this.wind = 1; this.sky = S.skyAt(12); },
  setHour(hour, now = new Date()) {
    this.hour = hour;
    const h = hour ?? S.hourOf(now), at = hour === null ? now : S.dateAt(hour, now);
    this.sky = S.skyAt(h); this.sun = S.sunAt(h);
    this.open = Object.fromEntries(shops.map((s) => [s.id, live(s, at).status === 'open']));
    for (const f of this.listeners) f(this);
  },
  on(f) { this.listeners.push(f); if (this.sun) f(this); },
});

const NOISE = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }`;

AFRAME.registerComponent('harbour-sky', {
  init() {
    const root = this.el.object3D;
    const uniforms = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 top, mid, low; varying vec3 d; ${NOISE}
        void main(){
          float h = normalize(d).y; vec2 q = vec2(atan(d.x, -d.z) * 5., h * 9.);
          h += (noise(q) - .5) * .035 + (noise(q * 3.1) - .5) * .012;
          vec3 c = mix(low, mid, smoothstep(-.02, .3, h)); c = mix(c, top, smoothstep(.15, .5, h));
          c += (hash(gl_FragCoord.xy) - .5) / 700.;
          gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        }`,
    }));
    dome.renderOrder = -10;
    root.add(dome);
    const at = (deg, y, r) => [Math.sin((deg * Math.PI) / 180) * r, y, -Math.cos((deg * Math.PI) / 180) * r];
    const basic = (o = {}) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...o });
    const mats = { fuji: basic(), snow: basic(), hill: basic(), far: basic(), line: basic(), cloud: basic({ transparent: true, depthWrite: false, opacity: 0.8 }) };
    const strip = (pts, r, mat, bottom) => {
      const pos = [], idx = [];
      pts.forEach(([a, y], i) => { const b = Array.isArray(bottom) ? bottom[i] : [a, bottom]; pos.push(...at(a, y, r), ...at(b[0], b[1], r)); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); root.add(m); return m;
    };
    const outline = (pts, r, w) => strip(pts, r, mats.line, pts.map(([a, y]) => [a, y - w]));
    const PEAK = -20, top = 150, half = 30;
    const slope = (t) => top * (1 - t) ** 1.75 + 4;
    const body = [];
    for (let i = -120; i <= 120; i++) { const t = Math.abs(i) / 120, a = PEAK + (i / 120) * half; body.push([a, t < 0.045 ? top - 9 + Math.sin(i * 0.9) * 1.6 : slope(t - 0.02)]); }
    strip(body, 780, mats.fuji, -12); outline(body, 779, 3);
    const cap = body.filter(([a]) => Math.abs(a - PEAK) < 9);
    const teeth = cap.map(([a, y], i) => { const k = Math.abs(Math.sin(i * 0.26 + 0.6)); return [a, Math.min(y - 1, 108 - 16 * k ** 1.2 - 10 * Math.sin(i * 0.19) ** 2)]; });
    strip(cap, 777, mats.snow, teeth);
    const ridge = (from, to, base, amp, seed) => { const r = rng(seed), k = r() * 6; const pts = []; for (let a = from; a <= to; a += 1.5) { const edge = Math.min(1, (a - from) / 12, (to - a) / 12); pts.push([a, 2 + edge * (base + Math.sin(a * 0.13 + k) * amp + Math.sin(a * 0.37 + k * 2) * amp * 0.35 + r() * 1.5)]); } return pts; };
    const back = ridge(-34, 74, 46, 14, 11); strip(back, 700, mats.far, -12); outline(back, 699, 2);
    const front = ridge(-120, 128, 20, 8, 23); strip(front, 620, mats.hill, -12); outline(front, 619, 1.6);
    const west = ridge(196, 262, 26, 9, 31); strip(west, 640, mats.far, -12); outline(west, 639, 1.6);
    const clouds = [[14, 172, 330, 3], [48, 120, 300, 8], [98, 104, 280, 5], [-46, 200, 300, 12], [150, 170, 320, 4], [225, 200, 300, 9]].map(([a, y, w, seed]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), mats.cloud.clone());
      m.material.map = texture(cloud(seed)); m.position.set(...at(a, y, 600)); m.lookAt(0, y, 0); m.userData.a = a; root.add(m); return m;
    });
    const r = rng(5), stars = [];
    for (let i = 0; i < 420; i++) { const y = 0.16 + r() * 0.8, a = r() * 6.283, q = Math.sqrt(1 - y * y); stars.push(Math.sin(a) * q * 850, y * 850, Math.cos(a) * q * 850); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    const star = new THREE.PointsMaterial({ color: DYE.ki, size: 1.8, sizeAttenuation: false, transparent: true, depthWrite: false });
    root.add(new THREE.Points(sg, star));
    this.system = this.el.sceneEl.systems.market;
    this.clouds = clouds;
    this.system.on(({ sky }) => {
      for (const k of ['top', 'mid', 'low']) uniforms[k].value.set(sky[k]);
      mats.fuji.color.set(sky.fuji); mats.snow.color.set(sky.snow); mats.hill.color.set(sky.hill);
      mats.far.color.set(sky.hill).lerp(new THREE.Color(sky.fuji), 0.6);
      mats.line.color.set(DYE.ki).lerp(new THREE.Color(sky.hill), 0.12 + sky.night * 0.5);
      for (const c of clouds) c.material.color.set(DYE.ki).lerp(new THREE.Color(sky.mid), 0.15 + sky.night * 0.55);
      star.opacity = clamp(sky.night * 3 - 2.1, 0, 0.9);
    });
  },
  tick(t, dt) { for (const c of this.clouds) c.position.x += Math.min(dt, 50) * 0.0006 * this.system.wind; },
});

AFRAME.registerComponent('every-frame', { tick() { this.el.sceneEl.onFrame?.(); } });

AFRAME.registerComponent('harbour-light', {
  init() {
    const sun = new THREE.DirectionalLight('#fff', 1), amb = new THREE.HemisphereLight('#fff', '#b79a78', 1);
    const c = V(maxX / 2 - 5, 0, 12);
    sun.castShadow = true;
    const size = AFRAME.utils.device.isMobile() ? 1024 : 2048;
    sun.shadow.mapSize.set(size, size); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 34, bottom: -34, near: 1, far: 160 });
    sun.target.position.copy(c);
    this.el.object3D.add(sun, sun.target, amb);
    this.el.sceneEl.systems.market.on(({ sky, sun: d }) => {
      sun.color.set(sky.sun); sun.intensity = sky.power; sun.position.set(c.x + d[0] * 70, d[1] * 70, c.z + d[2] * 70);
      amb.color.set(sky.amb); amb.groundColor.set(sky.amb).multiply(new THREE.Color('#d9b48c')); amb.intensity = sky.fill;
      if (this.el.sceneEl.renderer) this.el.sceneEl.renderer.shadowMap.needsUpdate = true;
    });
  },
});

AFRAME.registerComponent('harbour-sea', {
  init() {
    const sceneEl = this.el.sceneEl, market = sceneEl.systems.market;
    const small = AFRAME.utils.device.isMobile();
    const target = new THREE.WebGLRenderTarget(small ? 512 : 1024, small ? 512 : 1024, { type: THREE.HalfFloatType });
    const u = this.uniforms = {
      mirror: { value: target.texture }, matrix: { value: new THREE.Matrix4() }, time: { value: 0 }, on: { value: 0 },
      deep: { value: new THREE.Color() }, low: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, ink: { value: new THREE.Color(DYE.ki) }, night: { value: 0 },
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700), new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'uniform mat4 matrix; varying vec4 m; varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; m = matrix * p; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `uniform sampler2D mirror; uniform vec3 deep, low, mid, ink; uniform float time, on, night; varying vec4 m; varying vec3 w; ${NOISE}
        void main(){
          vec3 v = cameraPosition - w; float dist = length(v); float f = pow(1. - clamp(v.y / dist, 0., 1.), 3.);
          vec2 p = w.xz; float t = time;
          vec2 r = vec2(noise(p * .55 + vec2(t * .35, 0.)) - .5, noise(p * vec2(.35, 1.5) + vec2(0., t * .6)) - .5) * (1. - smoothstep(22., 90., dist));
          vec3 sky = mix(mid, low, .55);
          vec2 q = m.xy / m.w + r * vec2(.02, .06);
          vec4 s = texture2D(mirror, clamp(q, .002, .998));
          vec3 refl = mix(sky, s.rgb, on * s.a);
          vec3 c = mix(deep, refl, clamp(.2 + f * .72, 0., .88));
          float row = p.y * .42 + r.y * .5 + t * .05, i = floor(row);
          float x = p.x * .17 + mod(i, 2.) * .5 + (hash(vec2(i, 3.)) - .5) * .35;
          float arc = fract(row) - .30 - .42 * abs(sin(x * 3.14159));
          float wd = fwidth(arc) * 1.25;
          float ln = 1. - smoothstep(wd * .55, wd * 1.5, abs(arc));
          float patchy = smoothstep(.5, .66, noise(p * vec2(.055, .11) + vec2(t * .02, i * .17)));
          c = mix(c, ink, ln * patchy * (1. - smoothstep(30., 95., dist)) * mix(.75, .3, night));
          gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        }`,
    }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = SEA;
    this.el.object3D.add(mesh);
    const cam = new THREE.PerspectiveCamera(), clip = new THREE.Plane(V(0, 1, 0), -SEA);
    const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    mesh.onBeforeRender = (renderer, scene, camera) => {
      u.on.value = 0;
      if (renderer.xr.isPresenting || camera === cam || camera.isOrthographicCamera || !this.reflect) return;
      cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      const p = camera.getWorldPosition(V()), d = camera.getWorldDirection(V());
      cam.up.set(0, -1, 0); cam.position.set(p.x, 2 * SEA - p.y, p.z);
      cam.lookAt(cam.position.x + d.x, cam.position.y - d.y, cam.position.z + d.z);
      cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      u.matrix.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const before = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, planes = renderer.clippingPlanes;
      mesh.visible = false; renderer.shadowMap.autoUpdate = false; renderer.clippingPlanes = [clip];
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(before);
      mesh.visible = true; renderer.shadowMap.autoUpdate = auto; renderer.clippingPlanes = planes;
      u.on.value = 1;
    };
    this.reflect = true;
    market.on(({ sky }) => { u.deep.value.set(sky.sea); u.low.value.set(sky.low); u.mid.value.set(sky.mid); u.night.value = sky.night; });
    this.market = market;
  },
  tick(t, dt) { this.uniforms.time.value += (Math.min(dt, 50) / 1000) * (0.25 + 0.75 * this.market.wind); },
});

function cloth(w, h, map, { hang = false, seed = 0, soft = 1 } = {}) {
  const u = { map: { value: map }, time: { value: seed }, wind: { value: 1 }, amb: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: V(0, 1, 0) }, size: { value: new THREE.Vector2(w, h) }, soft: { value: soft } };
  const g = new THREE.PlaneGeometry(w, h, hang ? 8 : 30, hang ? 6 : 14);
  if (!hang) g.translate(w / 2, -h / 2, 0); else g.translate(0, -h / 2, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: u, defines: hang ? { HANG: 1 } : {},
    vertexShader: `uniform float time, wind, soft; uniform vec2 size; varying vec2 vu; varying vec3 vn; varying float fold;
      vec3 bend(vec2 p){
        #ifdef HANG
          float k = -p.y / size.y; float z = sin(p.x * 3.2 + time * 1.6) * .05 * k * wind + sin(time * .9 + p.x) * .035 * k * wind;
          return vec3(p, z);
        #else
          float k = p.x / size.x, a = k * (1.1 - .25 * k);
          float ph = p.x * 1.55 - time * 3.3 + p.y * .32;
          float z = sin(ph) * .36 * a * wind + sin(ph * 2.1 + p.y * .8 + 1.3) * .1 * a * wind + sin(p.x * 1.3 + p.y * .7) * .12 * a;
          float y = p.y - k * k * (.34 + .28 * (1. - wind)) + sin(ph * .8 + .6) * .1 * a * wind;
          return vec3(p.x * (1. - .035 * wind), mix(p.y, y, soft), z * soft);
        #endif
      }
      void main(){
        vu = uv; vec2 p = position.xy; vec3 o = bend(p), dx = bend(p + vec2(.05, 0.)) - o, dy = bend(p + vec2(0., .05)) - o;
        vn = normalize(mat3(modelMatrix) * cross(dx, dy)); fold = dx.z / .05;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.);
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 amb, sun, dir; varying vec2 vu; varying vec3 vn; varying float fold;
      void main(){
        #ifdef HANG
          float slit = abs(fract(vu.x * 4. + .5) - .5); if (vu.y < .74 && slit < .012 && vu.x > .03 && vu.x < .97) discard;
          vec2 q = vu;
        #else
          vec2 q = gl_FrontFacing ? vu : vec2(1. - vu.x, vu.y);
        #endif
        vec3 c = texture2D(map, q).rgb; float l = dot(normalize(vn), dir);
        float lit = .62 + .38 * abs(l);
        c *= amb + sun * lit; c *= 1. + clamp(fold, -1., 1.) * .2;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.userData.uniforms = u;
  return m;
}

AFRAME.registerComponent('flag-row', {
  init() {
    const { el } = this, market = this.market = el.sceneEl.systems.market;
    this.cloths = [];
    el.sceneEl.marketReady.push((async () => {
      const wood = new THREE.MeshLambertMaterial({ color: '#c79a5e' }), cap = new THREE.MeshLambertMaterial({ color: DYE.hi });
      const width = AFRAME.utils.device.isMobile() ? 768 : 1200;
      const gap = Math.min(5.9, 41.3 / (shops.length - 1));
      await Promise.all(shops.map(async (s, i) => {
        const img = await loadFlag(s.id), g = new THREE.Group();
        const z = -8 + i * gap, high = 10.4 + [0, 0.5, 0.1, 0.8, 0.2, 0.6, 0][i % 7];
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, high, 10), wood);
        pole.position.y = high / 2; pole.castShadow = true;
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), cap); knob.position.y = high + 0.1;
        const flag = cloth(5.7, 3.8, texture(flagCanvas(s, img, width), { aniso: 8 }), { seed: i * 2.7 });
        flag.position.set(0.09, high - 0.15, 0); flag.rotation.y = -2.05 + (i % 3) * 0.05;
        flag.userData.pick = { type: 'shop', id: s.id };
        g.add(pole, knob, flag); g.position.set(-12.6, 0, z); el.object3D.add(g);
        this.cloths.push(flag); el.sceneEl.picks.push(flag);
      }));
      market.on(({ sky, sun }) => this.cloths.forEach((c) => light(c, sky, sun)));
    })());
  },
  tick(t, dt) { for (const c of this.cloths) { const u = c.userData.uniforms; u.time.value += (Math.min(dt, 50) / 1000) * (0.12 + 0.88 * this.market.wind); u.wind.value = this.market.wind; } },
});
function light(c, sky, sun, lamp = 0) {
  const u = c.userData.uniforms;
  u.dir.value.set(...sun); u.sun.value.set(sky.sun).multiplyScalar(0.34 * Math.min(1, sky.power / 1.8));
  u.amb.value.set(sky.amb).multiplyScalar(0.78).lerp(new THREE.Color('#ffe9cb').multiplyScalar(0.86), sky.night * (0.8 + lamp * 0.2));
}

const GRAIN = { tile: 'tile', paving: 'blocks', knotWood: 'planks', deck: 'planks', tread: 'planks', pinkPanel: 'panel', mainWall: 'panel', stucco: 'plaster', greyWall: 'plaster', redBrown: 'plaster', frame: 'plaster', mainCream: 'plaster', yellow: 'plaster', concrete: 'plaster', mortar: 'plaster', stairTile: 'plaster' };
const OUTLINED = new Set(['stucco', 'greyWall', 'cornice', 'frame', 'mainWall', 'awning', 'signCream', 'redBrown', 'archCream', 'zinSign']);
const STRIPE = { stripeR: '#c4242e', stripeO: '#ef7d1f', stripeY: '#f2cf17', stripeG: '#4aa63c', stripeB: '#3b7fc0', stripeV: '#8a62ad' };
const toneOf = (name) => STRIPE[name] ?? (colors[name] && ['tread', 'deck'].includes(name) ? `#${new THREE.Color(colors[name].sun).lerp(new THREE.Color(colors[name].shade), name === 'tread' ? 1 : 0.45).getHexString()}` : colorOf(name));
const M = plan.wings.main.offsetX;
const SIGNS = {
  pudding: [{ wall: ['w', 3.93, [1.1, 6.6], [3.72, 4.43]], bg: '#1f406c', fg: '#f4efe2' }, { wall: ['s', 7.76, [11.5, 15.4], [1.75, 2.45]], bg: '#1f406c', fg: '#f4efe2' }],
  zin: [{ wall: ['w', 14.51, [10.45, 13.85], [3.53, 4.09]], bg: '#eeb9a6', fg: '#3a2620' }],
  umigohan: [{ wall: ['w', 4.44, [16.65, 21.65], [4.29, 5.16]], bg: '#d8d5c0', fg: '#33302a' }, { wall: ['w', 4.46, [17.4, 19.65], [2.62, 2.96]], bg: '#d8d5c0', fg: '#33302a' }],
  crepe: [{ wall: ['n', 14.1, [12.1, 14.3], [2.24, 2.66]], bg: '#e9a7b6', fg: '#5a2336' }],
  tsuboimo: [{ wall: ['e', M + 14.69, [16.2, 17.62], [2.56, 3.19]], bg: '#e9dfae', fg: '#4a2b1c' }],
  gotetsu: [{ wall: ['n', 16.02, [M + 8.42, M + 9.92], [1.55, 2.2]], bg: '#efe8d8', fg: '#33241d' }],
  fuwafuwa: [{ wall: ['e', M + 17.72, [1.05, 5.6], [3.05, 3.66]], bg: '#cfdc8d', fg: '#33402a' }, { wall: ['e', M + 21.07, [9.05, 12.65], [1.1, 2.45]], bg: '#f4f3ee', fg: '#33302a' }, { wall: ['s', 12.24, [M + 6.4, M + 7.6], [6.1, 6.5]], bg: '#cfdc8d', fg: '#33402a' }],
};
const NOREN = { pudding: ['w', 3.7, [4.15, 6.25], 2.76], zin: ['w', 16.7, [10.55, 12.4], 2.78], umigohan: ['w', 4.3, [17.45, 19.2], 2.5], tsuboimo: ['e', M + 14.9, [16.2, 17.9], 2.42] };
const SHUT = { crepe: ['n', 14.48, [11.9, 13.9], [1.42, 1.86]], gotetsu: ['n', 16.02, [M + 8.62, M + 9.72], [1.08, 1.43]] };
const NOBORI = { zin: [[0.7, 10.5], [2, 10.5], [3.3, 10.5], [4.6, 10.5]], pudding: [[0.7, 1.2], [0.7, 7.3]], umigohan: [[1.7, 16.9]], tsuboimo: [[M + 19, 18.1]] };

AFRAME.registerComponent('market-building', {
  init() {
    const { el } = this, scene = el.sceneEl, market = this.market = scene.systems.market;
    const G = scene.parts = Object.fromEntries(['land', 'ground', 'f1', 'f2', 'cover', 'tower', 'roof', 'lid1', 'lid2', 'deco'].map((k) => { const g = new THREE.Group(); el.object3D.add(g); return [k, g]; }));
    const mats = Object.fromEntries(['plain', 'tile', 'blocks', 'planks', 'panel', 'plaster'].map((k) => [k, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: k === 'plain' ? null : texture(grain[k](), { repeat: true, aniso: 12 }) })]));
    const edge = new THREE.LineBasicMaterial({ color: DYE.ki, transparent: true, opacity: 0.5 });
    this.cloths = []; this.lit = [];
    const aniso = 8, B = {};
    const batch = (g, k = 'plain') => ((B[g] ??= {})[k] ??= new Batch());

    const shopFaces = new Map(), lines = {};
    for (const [l, m, s, ...v] of faceList) {
      const layer = names[l], mat = names[m], shop = names[s], pts = []; for (let i = 0; i < v.length; i += 3) pts.push([v[i] / 100, v[i + 1] / 100, v[i + 2] / 100]);
      if (layer === 'site' && (mat === 'asphalt' || mat === 'paving')) continue;
      if (layer === 'props' && pts.length > 12) continue;
      if (layer === 'f1' && mat === 'awning' && pts.every((p) => p[0] > 16.7 && p[0] < 17)) continue;
      const low = Math.min(...pts.map((p) => p[1])), cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[2], 0) / pts.length;
      const up = layer === 'f2' || mat === 'frame';
      const g = layer === 'props' ? 'deco' : layer === 'site' ? 'ground' : layer === 'roof' ? 'roof' : layer === 'f1' && !up && (mat === 'membrane' || (cx > M && low > 2.95 && cx > M + 6)) ? 'cover' : up && cx < M && cz > 16.5 ? 'tower' : up && cx > M + 13.2 ? 'cover' : up ? 'f2' : layer;
      if (shop && mat !== 'darkWood' && mat !== 'cornice') { const key = [g, shop, mat].join('|'); if (!shopFaces.has(key)) shopFaces.set(key, { g, shop, mat, b: new Batch() }); shopFaces.get(key).b.poly(pts, '#ffffff', { uv: 1, v: 1 / 3.2 }); continue; }
      batch(g, GRAIN[mat]).poly(pts, toneOf(mat), { uv: UV[GRAIN[mat]] ?? 1 });
      if (OUTLINED.has(mat)) ((lines[g] ??= {})[mat] ??= new Batch()).poly(pts, '#ffffff');
    }
    for (const [g, all] of Object.entries(lines)) for (const b of Object.values(all)) G[g].add(new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry(), 24), edge));
    const inner = texture(lightFall(), { repeat: true });
    for (const { g, shop, mat, b } of shopFaces.values()) {
      const owner = shops.find((s) => S.seatOf(s.id) === shop), unit = plan.units.find((u) => u.shop === (owner?.id ?? shop) || `${u.wing}/${u.label}` === shop), who = unit?.shop ?? null, m = b.mesh(new THREE.MeshBasicMaterial({ map: inner, side: THREE.DoubleSide }));
      m.castShadow = false; G[g].add(m);
      this.lit.push({ m, who, base: toneOf(mat), lamp: mat === 'glass' ? '#ffd796' : '#f3b266', soft: true });
      if (unit && (who || unit.kind === 'vacant')) { m.userData.pick = who ? { type: 'shop', id: who } : { type: 'vacant', id: unit.label }; scene.picks.push(m); }
    }

    const place = (o, [side, at, a, h], out = 0) => { const mid = (a[0] + a[1]) / 2, y = Array.isArray(h) ? (h[0] + h[1]) / 2 : h, k = side === 'w' || side === 'n' ? -1 : 1; if (side === 'w' || side === 'e') o.position.set(at + out * k, y, mid); else o.position.set(mid, y, at + out * k); o.rotation.y = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[side]; return o; };
    const board = (wall, art, group, pick, { who = null, transparent = false } = {}) => {
      const [, , a, h] = wall, m = place(new THREE.Mesh(new THREE.PlaneGeometry(a[1] - a[0], h[1] - h[0]), new THREE.MeshBasicMaterial({ map: texture(art, { aniso }), transparent, depthWrite: !transparent })), wall, 0.03);
      group.add(m); this.lit.push({ m, who, sign: true }); if (pick) { m.userData.pick = pick; scene.picks.push(m); } return m;
    };
    const glowMap = texture(glow());
    const pool = (x, y, z, w, d, who) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: glowMap, color: '#ff9a42', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); G.deco.add(m); this.lit.push({ m, who, pool: true }); };
    const hang = (s, img, [side, at, a, top], high = 0.72) => {
      const w = a[1] - a[0], c = place(cloth(w, high, texture(norenCanvas(s, img, w / high), { aniso }), { hang: true, seed: s.name.length }), [side, at, a, top], 0.05);
      c.userData.pick = { type: 'shop', id: s.id }; scene.picks.push(c); G.deco.add(c); this.cloths.push({ cl: c, id: s.id });
    };

    const [qx0, , ,] = S.QUAY, FAR = 420, land = (k, r, color, y, o) => batch('land', k).box([r[0], y - 2.6, r[1], r[2], y, r[3]], color, { ground: 0.3, ...o });
    land('plaster', [qx0 + 0.3, -FAR, FAR, FAR], '#a8a297', -0.06, { uv: UV.plaster });
    land('blocks', [qx0, -FAR, -9, FAR], '#d3cbbb', -0.03, { uv: 0.35 });
    land('plaster', [-9, -FAR, 0, FAR], '#777672', -0.02, { uv: 0.35 });
    land('blocks', [M + 18.3, -FAR, M + 24.3, FAR], toneOf('paving'), -0.02, { uv: UV.blocks });
    land('plaster', [M + 24.3, -FAR, M + 33, FAR], '#777672', -0.02, { uv: 0.35 });
    const L = batch('land'); L.box([qx0 - 0.12, -0.2, -FAR, qx0 + 0.5, 0.13, FAR], '#e9e3d4', { edge: true });
    for (let z = -32; z < 60; z += 8) { L.box([qx0 + 0.1, 0.13, z - 0.16, qx0 + 0.42, 0.5, z + 0.16], DYE.aiDeep); L.box([qx0 + 0.05, 0.5, z - 0.27, qx0 + 0.47, 0.62, z + 0.27], DYE.aiDeep, { edge: true }); }
    const { north: nb, south: sb, ivy } = S.BLOCKS;
    batch('land', 'plaster').box([nb[0], 0, nb[1], nb[2], 4.4, nb[3]], '#bdb9ae', { uv: UV.plaster });
    { const mz = (nb[1] + nb[3]) / 2, green = '#76855a', [x0, x1] = [nb[0] - 0.25, nb[2] + 0.2], b = batch('land', 'plaster'), o = { uv: 0.5 };
      b.poly([[x0, 4.2, nb[3] + 0.3], [x1, 4.2, nb[3] + 0.3], [x1, 6.6, mz], [x0, 6.6, mz]], green, o); b.poly([[x1, 4.2, nb[1] - 0.3], [x0, 4.2, nb[1] - 0.3], [x0, 6.6, mz], [x1, 6.6, mz]], green, o);
      for (const x of [x0, x1]) b.poly([[x, 4.2, nb[1] - 0.3], [x, 4.2, nb[3] + 0.3], [x, 6.6, mz]], green, o); }
    for (const z of [-8.6, -6.4, -3.6]) { L.box([nb[0] - 0.05, 2.3, z, nb[0], 3.6, z + 1.7], '#d8d6cd'); L.box([nb[0] - 0.08, 2.4, z + 0.1, nb[0] - 0.04, 3.5, z + 1.6], '#59676c'); }
    batch('land', 'plaster').box([sb[0], 0, sb[1], sb[2], 6.4, sb[3]], '#a7abab', { uv: UV.plaster });
    batch('land', 'plaster').box([ivy[0], 0, ivy[1], ivy[2], 4.6, ivy[3]], '#7d8c5e', { uv: 0.5 });
    const town = new Batch(), r = rng(41); for (let i = 0; i < 90; i++) { const x = 62 + r() * 120, z = -150 + r() * 330, w = 7 + r() * 12; town.box([x, -0.1, z, x + w, 3.5 + r() * 6.5, z + 7 + r() * 9], '#ffffff', { ground: 0 }); }
    for (const [z0, z1] of [[-120, -20], [44, 150]]) for (let i = 0; i < 16; i++) { const x = 2 + r() * 48, z = z0 + r() * (z1 - z0); town.box([x, -0.1, z, x + 7 + r() * 9, 3.5 + r() * 5, z + 6 + r() * 8], '#ffffff', { ground: 0 }); }
    const haze = new THREE.MeshLambertMaterial({ color: '#fff' }), blocks = town.mesh(haze); blocks.castShadow = blocks.receiveShadow = false; G.land.add(blocks);
    market.on(({ sky }) => haze.color.set(sky.hill).lerp(new THREE.Color(sky.mid), 0.5));
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.3 })); shade.rotation.x = -Math.PI / 2; shade.position.y = -0.03; shade.receiveShadow = true; shade.visible = false; G.shade = shade; el.object3D.add(shade);
    const decal = (text, x, y, z, w, rot, color, g = G.ground) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.293), new THREE.MeshLambertMaterial({ map: texture(floorText(text, color), { aniso }), transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); };
    decal('西館', -5.6, 0.02, 11.4, 5, -Math.PI / 2, DYE.ki, G.land); decal('本館', M + 23, 0.02, 14.6, 4.4, Math.PI / 2, DYE.ai, G.land);
    decal('中庭', 8.2, S.groundAt(1, 8.4, 12) + 0.02, 12, 3, -Math.PI / 2, DYE.ai, G.land); decal('テラス席', 2.6, 0.47, 3.6, 3, -Math.PI / 2, DYE.ki, G.land);

    const D = batch('deco'), floor = S.groundAt(1, 8, 12), round = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.castShadow = true; G.deco.add(m); return m; };
    for (const x of [8.7, 10.9, 13.3]) { round(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20), '#a9adae', x, floor + 0.72, 9.2); D.box([x - 0.03, floor, 9.17, x + 0.03, floor + 0.7, 9.23], '#7d8182'); for (const d of [-0.68, 0.68]) { D.box([x + d - 0.2, floor + 0.42, 9, x + d + 0.2, floor + 0.46, 9.4], '#a3413c'); D.box([x + d * 1.27 - 0.02, floor + 0.42, 9, x + d * 1.27 + 0.02, floor + 0.86, 9.4], '#a3413c'); for (const e of [9.02, 9.36]) D.box([x + d - 0.17, floor, e, x + d + 0.17, floor + 0.42, e + 0.02], '#9a9d9e'); } }
    { const [x0, z0, x1, z1] = S.BLOCKS.cream, x = (x0 + x1) / 2, z = (z0 + z1) / 2; round(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 16), '#8d8a84', x, floor + 0.03, z); round(new THREE.CylinderGeometry(0.17, 0.07, 0.75, 16), '#d9a05a', x, floor + 0.44, z); [0.21, 0.175, 0.13, 0.08].forEach((q, i) => round(new THREE.SphereGeometry(q, 16, 10).scale(1, 0.62, 1), '#fbf7ec', x, floor + 0.88 + i * 0.14, z)); }
    for (const z of [17.4]) { const x = M + 16.6, red = '#7c4538'; D.box([x - 0.9, 0.7, z - 0.35, x + 0.9, 0.76, z + 0.35], red); for (const e of [-0.62, 0.5]) D.box([x - 0.9, 0.42, z + e, x + 0.9, 0.46, z + e + 0.14], red); for (const e of [-0.6, 0.5]) D.box([x + e, 0, z - 0.5, x + e + 0.1, 0.7, z + 0.5], red); }
    B.deco.plain.box([M + 5.1, 2.5, 15.2, M + 7.9, 2.6, 16.1], toneOf('darkWood')); B.deco.plain.box([M + 5, 2.6, 15.1, M + 8, 2.72, 16.1], '#8b929a', { edge: true }); for (let x = M + 5.1; x < M + 8; x += 0.25) D.box([x, 2.72, 15.12, x + 0.09, 2.77, 16.1], '#a4abb2'); for (const x of [M + 5.25, M + 7.65]) D.box([x, 0, 15.3, x + 0.12, 2.5, 15.42], toneOf('darkWood'));
    for (let i = 0; i < 5; i++) { const m = round(new THREE.IcosahedronGeometry(0.34 - i * 0.02, 0), '#a5a6a3', M + 8.05 + (i % 2) * 0.08, 0.2 + i * 0.5, 15.98); m.material.flatShading = true; m.rotation.set(i, i * 2, 0); m.scale.set(0.8, 1.1, 0.7); }
    batch('f2', 'plaster').box([M + 6.3, S.floorY(2, M), 13, M + 6.36, S.floorY(2, M) + 2.9, 18.5], toneOf('yellow'), { uv: UV.plaster });
    { const y = S.floorY(2, M), door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({ map: inner })); door.position.set(M + 7.02, y + 1.12, 12.23); G.f2.add(door); door.userData.pick = { type: 'shop', id: 'fuwafuwa' }; scene.picks.push(door); this.lit.push({ m: door, who: 'fuwafuwa', base: toneOf('opening'), lamp: '#f3b266', soft: true });
      batch('f2').box([M + 7.62, y, 12.25, M + 7.7, y + 1.05, 18.4], toneOf('darkWood')); }

    { const { x, h } = westEst.wallText; board(['n', 16.5, [x - 0.4, x + 0.4], h], wallCanvas('SHIOSAI ICHIBA', toneOf('stuccoText')), G.tower, null, { transparent: true }).userData.lift = true; }
    { const { y } = mainEst.arch; board(['e', M + mainEst.arch.x + 0.14, y, [heightsEst.archSpring, heightsEst.archTop]], archCanvas('潮さい市場', 'SHIOSAI ICHIBA', (y[1] - y[0]) / (heightsEst.archTop - heightsEst.archSpring), toneOf('archText')), G.cover, null, { transparent: true }); }

    for (const u of plan.units.filter(S.isSolid)) {
      const q = S.world(u), s = shops.find((o) => o.id === u.shop), y = S.topOf(u) + 0.03, lw = q[2] - q[0] - 0.12, ld = q[3] - q[1] - 0.12, skin = s?.paused ? { map: texture(hatch(groundOf(s.id)), { repeat: true, aniso }) } : { color: s ? groundOf(s.id) : u.kind === 'vacant' ? DYE.ki : '#b9ae98' };
      skin.map?.repeat.set(lw / 1.5, ld / 1.5);
      const lid = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), new THREE.MeshBasicMaterial(skin)); lid.rotation.x = -Math.PI / 2; lid.position.set((q[0] + q[2]) / 2, y, (q[1] + q[3]) / 2); G[`lid${u.floor}`].add(lid);
      if (q[2] > M + 13 && u.floor === 1) { const side = new THREE.Mesh(new THREE.BoxGeometry(lw, y - 0.06, ld), new THREE.MeshLambertMaterial({ color: groundOf(s?.id) })); side.position.set((q[0] + q[2]) / 2, y / 2, (q[1] + q[3]) / 2); G.lid1.add(side); }
      if (s || u.kind === 'vacant') { lid.userData.pick = s ? { type: 'shop', id: s.id } : { type: 'vacant', id: u.label }; scene.picks.push(lid); }
      if (u.floor === 2 && u.kind === 'vacant' && !u.part) board(u.label === '201号' ? ['s', 7.76, [11.62, 12.38], [5.2, 6.75]] : ['w', 16.84, [12.48, 12.86], [5.5, 6.55]], plateCanvas(u.label, DYE.ki, DYE.hi), G.f2, { type: 'vacant', id: u.label });
    }

    const hit = (x, y, z, w, h, d, to) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.pick = { type: 'stairs', id: `${to.floor}/${to.at}`, ...to }; G.f1.add(m); scene.picks.push(m); };
    hit(9, 1.8, 15.4, 4.2, 2.8, 2.1, { floor: 2, at: [15.75, 15], look: [15.2, 5.6, 7] });
    hit(M + 10, 1.7, 19.1, 4, 3.4, 1.4, { floor: 2, at: [M + 7, 17.4], look: [M + 6.9, 5.2, 12.2] });
    this.lights(G, glowMap);
    this.boat(G.deco);

    scene.marketReady.push((async () => {
      for (const s of shops) {
        const img = await loadFlag(s.id), pick = { type: 'shop', id: s.id };
        const seat = S.seatOf(s.id), signs = (SIGNS[seat] ?? [this.newSign(s)]).filter(Boolean);
        for (const { wall, bg = groundOf(s.id), fg = DYE.ki } of signs) board(wall, signCanvas(s.name, (wall[2][1] - wall[2][0]) / (wall[3][1] - wall[3][0]), bg, fg), wall[3][0] > 5.5 ? G.f2 : wall[1] > M + 17 ? G.cover : G.f1, pick, { who: s.id });
        if (s.paused) {
          const n = NOREN[seat], w = signs[0]?.wall, mid = (r) => (r[0] + r[1]) / 2;
          const at = SHUT[seat] ?? (n ? [n[0], n[1], [mid(n[2]) - 0.85, mid(n[2]) + 0.85], [n[3] - 0.5, n[3] - 0.06]] : w && [w[0], w[1], [mid(w[2]) - 0.85, mid(w[2]) + 0.85], [w[3][0] - 0.5, w[3][0] - 0.06]]);
          if (at) board(at, signCanvas('休業中', (at[2][1] - at[2][0]) / (at[3][1] - at[3][0]), DYE.ki, DYE.hiDeep), G.f1, pick, { who: s.id }); continue;
        }
        if (seat === 'fuwafuwa') { const { x, y, h, r: [a, b] } = mainEst.disc; board(['e', M + x + 0.36, [y - a, y + a], [h - b, h + b]], discCanvas(s, img), G.cover, pick, { who: s.id, transparent: true }); }
        if (NOREN[seat]) hang(s, img, NOREN[seat]);
        for (const [x, z] of NOBORI[seat] ?? []) {
          const y = S.groundAt(1, x, z), c = cloth(0.62, 2, texture(noboriCanvas(s, img), { aniso }), { seed: x * 3, soft: 0.16 }), face = x < 1 && seat === 'pudding' || x > M ? -Math.PI / 2 : -0.35;
          c.position.set(x + 0.03, y + 2.55, z); c.rotation.y = x > M ? Math.PI / 2 : face; c.userData.pick = pick; scene.picks.push(c); G.deco.add(c); this.cloths.push({ cl: c, id: s.id });
          D.box([x - 0.018, y, z - 0.018, x + 0.018, y + 2.62, z + 0.018], '#e8e6de'); D.box([x - 0.2, y, z - 0.2, x + 0.2, y + 0.12, z + 0.2], '#e8e6de');
        }
        const f = S.frontOf(s.id), gx = (f.at[0] + f.look[0]) / 2, gz = (f.at[1] + f.look[2]) / 2; if (f.floor === 1) pool(gx, S.groundAt(1, gx, gz) + 0.06, gz, 7, 6, s.id);
      }
      for (const [g, all] of Object.entries(B)) for (const [k, b] of Object.entries(all)) { const m = b.mesh(mats[k], edge); G[g].add(m); if (g !== 'deco') scene.walls.push(m); }
      market.on((state) => this.relight(state));
    })());
  },
  newSign(s) {
    const u = plan.units.find((o) => o.shop === s.id); if (!u) return null;
    const f = S.frontOf(s.id), key = S.facesOf(s.id)[0], q = S.world(u), y = S.floorY(f.floor, f.at[0]), c = key === 'w' || key === 'e' ? f.look[2] : f.look[0];
    return { wall: [key, { w: q[0], e: q[2], n: q[1], s: q[3] }[key] + (key === 'w' || key === 'n' ? -0.12 : 0.12), [c - 1.3, c + 1.3], [y + 2.1, y + 2.6]] };
  },
  lights(G, glowMap) {
    const F = S.floorY(2, 0), globes = [[6.95, F + 1.95, 7.98], [15.85, F + 1.95, 7.98]], under = [[6.6, 3.3, 9], [10.6, 3.3, 9], [14.4, 3.3, 9]], hall = [[M + 3, 3.4, 14.1], [M + 7, 3.4, 14.1], [M + 11, 3.4, 14.1], [M + 15.5, 3.3, 14.1]];
    const foot = []; for (let z = -28; z < 56; z += 8) foot.push([S.QUAY[0] + 0.26, 0.74, z]);
    const m4 = new THREE.Matrix4(), bulb = new THREE.MeshBasicMaterial({ color: '#ffe2a8' }), many = (geo, list) => { const m = new THREE.InstancedMesh(geo, bulb, list.length); list.forEach((p, i) => m.setMatrixAt(i, m4.makeTranslation(...p))); m.frustumCulled = false; G.deco.add(m); };
    many(new THREE.SphereGeometry(0.16, 16, 12), globes); many(new THREE.SphereGeometry(0.12, 12, 8), foot); many(new THREE.BoxGeometry(1.2, 0.05, 0.12), [...under, ...hall]);
    const halo = new THREE.BufferGeometry(); halo.setAttribute('position', new THREE.Float32BufferAttribute([...globes, ...foot, ...under, ...hall].flat(), 3));
    const pts = new THREE.Points(halo, new THREE.PointsMaterial({ map: glowMap, color: '#ff9c40', size: 1.8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); G.deco.add(pts);
    this.pools = [...foot.map(([x, , z]) => [x + 1.5, 0.02, z, 6]), ...under.map(([x, , z]) => [x, 0.45, z + 1, 6]), ...hall.map(([x, , z]) => [x, 0.05, z, 5])].map(([x, y, z, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.8), new THREE.MeshBasicMaterial({ map: glowMap, color: '#ff9a42', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); G.deco.add(m); return m; });
    this.lamps = { bulb, halo: pts };
  },
  boat(group) {
    const st = [[-5.6, 1.5, 1.35], [-4.4, 1.72, 1.3], [-1, 1.82, 1.25], [2, 1.7, 1.4], [4.2, 1.15, 1.75], [5.7, 0.5, 2.15], [6.6, 0.06, 2.45]];
    const pos = [], idx = [], col = [], band = [DYE.hi, DYE.ki, DYE.ki, DYE.ai];
    const ring = ([x, w, h], s) => [[x - 0.25, -0.5, 0.62 * w * s], [x, 0.12, 0.86 * w * s], [x, h - 0.55, 0.97 * w * s], [x + 0.08, h, w * s]];
    for (const s of [1, -1]) for (let i = 0; i < st.length - 1; i++) { const a = ring(st[i], s), b = ring(st[i + 1], s); for (let j = 0; j < 3; j++) { const k = pos.length / 3, c = new THREE.Color(band[j === 2 ? 3 : j]); pos.push(...a[j], ...b[j], ...b[j + 1], ...a[j + 1]); for (let n = 0; n < 4; n++) col.push(c.r, c.g, c.b); idx.push(...(s > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const hull = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    const b = new Batch();
    b.box([-5.6, 0.2, -1.5, -5.5, 1.35, 1.5], DYE.ai);
    for (let i = 0; i < st.length - 2; i++) b.box([st[i][0], 0.86, -Math.min(st[i][1], st[i + 1][1]) * 0.9, st[i + 1][0], 0.94, Math.min(st[i][1], st[i + 1][1]) * 0.9], '#c99860', { ground: 0 });
    b.box([-3.9, 0.94, -1, -1.1, 2.9, 1], '#f7efdd', { edge: true }); b.box([-4.15, 2.9, -1.2, -0.8, 3.05, 1.2], DYE.ai, { edge: true });
    b.box([-1.12, 1.95, -0.85, -1.07, 2.6, 0.85], DYE.aiDeep); for (const z of [-1.02, 1.0]) b.box([-3.5, 1.95, z, -1.6, 2.6, z + 0.03], DYE.aiDeep);
    b.box([-2.56, 3.05, -0.05, -2.46, 6.4, 0.05], '#d9b98a'); b.box([-2.5, 5.2, -1.1, -2.52, 5.27, 1.1], '#d9b98a');
    b.box([3.1, 0.94, -0.05, 3.2, 2.9, 0.05], '#d9b98a');
    const mesh = b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.LineBasicMaterial({ color: DYE.ki, transparent: true, opacity: 0.5 }));
    const boat = new THREE.Group(); boat.add(hull, mesh); hull.castShadow = true;
    const lines = [];
    const small = new Batch(); const tone = [DYE.hi, DYE.yama, DYE.asagi, DYE.ki, DYE.ai];
    const tri = (p, i) => { const k = small.pos.length / 3; small.quad(p, [p[0] + 0.34, p[1] - 0.05, p[2]], [p[0] + 0.17, p[1] - 0.46, p[2]], [p[0] + 0.17, p[1] - 0.46, p[2]], [0, 0, 1], tone[i % 5], [[0, 0], [1, 0], [1, 1], [0, 1]]); return k; };
    const rope = (a, c, n) => { let last; for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.25, 0]; if (last) lines.push(...last, ...p); last = p; if (i && i < n) tri(p, i); } };
    rope([-2.5, 6.35], [6.4, 2.6], 17); rope([-2.5, 6.35], [-5.5, 1.5], 9);
    const sm = small.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); sm.castShadow = false;
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    boat.add(sm, new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: DYE.ki })));
    boat.position.set(-18.2, SEA, 24); boat.rotation.y = Math.PI / 2 + 0.04; group.add(boat);
    this.boatObject = boat; boat.userData.base = boat.position.clone();
  },
  relight({ sky, sun, open }) {
    const day = new THREE.Color(sky.amb).multiplyScalar(0.4 + 0.34 * (1 - sky.night)), warm = new THREE.Color();
    for (const { m, who, base, lamp, soft, sign, pool } of this.lit) {
      const on = who ? open[who] : false, c = m.material.color;
      if (pool) { m.visible = on && sky.night > 0.08; m.material.opacity = 0.5 * sky.night; continue; }
      if (sign) { c.copy(day).multiplyScalar(1.25).lerp(warm.set('#ffe9c6'), sky.night * (on || !who ? 0.8 : 0.5)); continue; }
      if (soft) { c.set(base).multiply(day).multiplyScalar(1.3); if (on) c.lerp(warm.set(lamp), (base === '#3a3534' ? 0.07 : 0.2) + sky.night * 0.75); }
    }
    for (const { cl, id } of this.cloths) { light(cl, sky, sun, open[id] ? 1 : 0); cl.visible = open[id]; }
    const { bulb, halo } = this.lamps; bulb.color.set('#e9e6dc').lerp(warm.set('#ffe9bd'), clamp(sky.night * 2, 0, 1));
    halo.material.opacity = 0.7 * sky.night; halo.visible = sky.night > 0.05; for (const m of this.pools) { m.material.opacity = 0.4 * sky.night; m.visible = sky.night > 0.05; }
  },
  tick(t, dt) {
    const k = Math.min(dt, 50) / 1000, w = this.market.wind;
    this.clock = (this.clock ?? 0) + k * (0.2 + 0.8 * w);
    for (const { cl } of this.cloths) { const u = cl.userData.uniforms; u.time.value = this.clock; u.wind.value = 0.3 + 0.7 * w; }
    if (this.boatObject) { const b = this.boatObject; b.position.y = b.userData.base.y + Math.sin(this.clock * 0.9) * 0.05; b.rotation.z = Math.sin(this.clock * 0.7) * 0.012; b.rotation.x = Math.sin(this.clock * 0.55 + 1) * 0.02; }
  },
});

AFRAME.registerComponent('floor-marks', {
  init() {
    const scene = this.el.sceneEl, ring = new THREE.RingGeometry(0.34, 0.42, 48), dot = new THREE.CircleGeometry(0.09, 24);
    this.marks = Object.entries(S.SPOTS).flatMap(([f, list]) => list.map(([x, z]) => {
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: DYE.ki, transparent: true, opacity: 0.85, depthWrite: false });
      const hit = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), new THREE.MeshBasicMaterial({ visible: false }));
      g.add(new THREE.Mesh(ring, mat), new THREE.Mesh(dot, mat), hit); g.rotation.x = -Math.PI / 2; g.position.set(x, S.groundAt(Number(f), x, z) + 0.07, z);
      hit.userData.pick = { type: 'spot', id: `${f}/${x},${z}`, floor: Number(f), at: [x, z] };
      this.el.object3D.add(g); scene.picks.push(hit); return { g, mat, floor: Number(f), id: hit.userData.pick.id };
    }));
  },
});

AFRAME.registerComponent('visitor', {
  init() {
    this.cam = this.el.querySelector('[camera]');
    this.look = () => this.cam.components['look-controls'];
    this.view = 'hero'; this.floor = 1; this.keys = new Set(); this.vel = [0, 0]; this.drag = null; this.spin = [0, 0]; this.pointer = [0, 0]; this.eased = [0, 0];
    this.flight = null; this.orbit = 0.0; this.forward = 0; this.level = null;
  },
  camera() { return this.el.sceneEl.camera; },
  pose() { const c = this.camera(), e = new THREE.Euler().setFromQuaternion(this.cam.object3D.quaternion, 'YXZ'); return { p: this.el.object3D.position.clone().add(V(0, this.cam.object3D.position.y, 0)), yaw: e.y, pitch: e.x, fov: c.fov }; },
  put({ p, yaw, pitch, fov }) {
    this.el.object3D.position.set(p.x, p.y - S.EYE, p.z); this.cam.object3D.position.set(0, S.EYE, 0);
    this.cam.object3D.rotation.set(pitch, yaw, 0, 'YXZ');
    const lc = this.look(); if (lc) { lc.yawObject.rotation.y = yaw - lc.magicWindowDeltaEuler.y; lc.pitchObject.rotation.x = pitch - lc.magicWindowDeltaEuler.x; }
    const c = this.camera(); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
  },
  heroPose() {
    const a = this.aspect(), wide = clamp((a - 0.5) / 1.1, 0, 1), mix = (x, y) => x + (y - x) * wide;
    const p = V(mix(-33, -36), mix(2.6, 2.9), mix(-9, -6.5)), t = V(4, mix(-0.9, 5.1), mix(6.5, 13.7));
    const pose = { ...aim(p, t), fov: mix(56, 41) };
    if (a < 0.8 && this.el.sceneEl.canvas.clientHeight < 480) pose.pitch -= 0.05;
    return pose;
  },
  planPose() {
    const a = this.aspect(), c = V(maxX / 2 + 0.8, this.floor === 2 ? 5.4 : 2.4, 10.6), fov = 20;
    const halfW = (a < 1.1 ? 26.6 : 26.6) / Math.max(a, 0.2), need = Math.max(halfW, 13.5), dist = need / Math.tan((fov * Math.PI) / 360);
    const o = this.orbit, tilt = a < 1.1 ? 1.3 : 1.16;
    const p = V(c.x + Math.sin(o) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, c.z + Math.cos(o) * Math.cos(tilt) * dist);
    return { ...aim(p, c), fov };
  },
  aspect() { const c = this.el.sceneEl.canvas; return c.clientWidth / Math.max(1, c.clientHeight); },
  walkFov() { return this.aspect() < 0.8 ? 76 : 64; },
  standPose(at, look, floor) { const p = V(at[0], S.groundAt(floor, ...at) + S.EYE, at[1]); return { ...aim(p, V(...look)), fov: this.walkFov() }; },
  fly(to, ms, via = [], done, walk = false) {
    const from = this.pose(); let turn = to.yaw - from.yaw; turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
    if (!ms) { this.put(to); this.flight = null; done?.(); return; }
    this.flight = { walk, from, to: { ...to, yaw: from.yaw + turn }, t: 0, ms, path: walk ? strides([from.p, ...via, to.p]) : new THREE.CatmullRomCurve3([from.p, ...via, to.p], false, 'centripetal'), done };
  },
  walkTo(at, look, floor = this.floor, ms = 1500) {
    const here = this.pose(), keep = look ? null : here;
    const p = V(at[0], S.groundAt(floor, ...at) + S.EYE, at[1]);
    const to = keep ? { p, yaw: here.yaw, pitch: here.pitch, fov: this.walkFov() } : this.standPose(at, look, floor);
    const same = floor === this.floor, via = ms && same ? S.route(floor, [here.p.x, here.p.z], at) : [], y = S.groundAt(floor, ...at) + S.EYE;
    let far = 0, last = [here.p.x, here.p.z]; for (const q of [...via, at]) { far += Math.hypot(q[0] - last[0], q[1] - last[1]); last = q; }
    this.floor = floor; this.fly(to, ms && same ? clamp(far * 170, 700, 5200) : ms, via.map(([x, z]) => V(x, y, z)), () => this.el.emit('arrived'), true);
  },
  tick(t, delta) {
    const dt = Math.min(delta, 60) / 1000, scene = this.el.sceneEl;
    if (scene.is('vr-mode') && scene.renderer.xr.isPresenting) return;
    if (this.flight) {
      const f = this.flight; f.t = Math.min(1, f.t + (dt * 1000) / f.ms); const k = f.walk ? (1 - Math.cos(Math.PI * f.t)) / 2 : ease(f.t), r = clamp((k - 0.1) / 0.9, 0, 1), m = (a, b, x) => a + (b - a) * x;
      const p = f.path.getPoint(k); if (f.walk && f.t < 1) p.y = f.from.p.y + (S.groundAt(this.floor, p.x, p.z) + S.EYE - f.from.p.y) * Math.min(1, f.t * 6);
      if (f.walk && f.t < 1) p.y = this.level = this.level === null ? p.y : this.level + (p.y - this.level) * Math.min(1, dt * 12);
      this.put({ p, yaw: m(f.from.yaw, f.to.yaw, r), pitch: m(f.from.pitch, f.to.pitch, r), fov: m(f.from.fov, f.to.fov, k) });
      if (f.t >= 1) { this.flight = null; this.level = null; f.done?.(); }
      return;
    }
    this.eased = this.eased.map((v, i) => v + (this.pointer[i] - v) * Math.min(1, dt * 2.5));
    if (this.view === 'hero') {
      const h = this.heroPose(); h.p.x += this.eased[0] * 2.4; h.p.y += -this.eased[1] * 0.7; h.yaw -= this.eased[0] * 0.045; h.pitch -= this.eased[1] * 0.012; this.put(h); return;
    }
    if (this.view === 'plan') { this.put(this.planPose()); return; }
    const lc = this.look();
    if (!this.drag) { lc.yawObject.rotation.y += this.spin[0]; this.spin = this.spin.map((v) => (Math.abs(v) < 0.0002 ? 0 : v * 0.9)); }
    const K = this.keys, turn = (K.has('ArrowLeft') ? 1 : 0) - (K.has('ArrowRight') ? 1 : 0); lc.yawObject.rotation.y += turn * dt * 1.7;
    const ahead = (K.has('ArrowUp') || K.has('KeyW') ? 1 : 0) - (K.has('ArrowDown') || K.has('KeyS') ? 1 : 0) + this.forward, aside = (K.has('KeyD') ? 1 : 0) - (K.has('KeyA') ? 1 : 0);
    const yaw = this.pose().yaw, sp = 3.1, want = [(-Math.sin(yaw) * ahead + Math.cos(yaw) * aside) * sp, (-Math.cos(yaw) * ahead - Math.sin(yaw) * aside) * sp];
    this.vel = this.vel.map((v, i) => v + (want[i] - v) * Math.min(1, dt * 9));
    if (Math.hypot(...this.vel) > 0.02) { const o = this.el.object3D.position; const [x, z] = S.step(this.floor, [o.x, o.z], [this.vel[0] * dt, this.vel[1] * dt], [-Math.sin(yaw), -Math.cos(yaw)]); o.x = x; o.z = z; } else this.vel = [0, 0];
    { const o = this.el.object3D.position, y = S.groundAt(this.floor, o.x, o.z); this.rising = Math.abs(y - o.y) > 0.004; o.y = this.rising ? o.y + (y - o.y) * Math.min(1, dt * 12) : y; }
    const fov = this.walkFov(), c = this.camera(); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
  },
  moving() { return Boolean(this.flight || (this.view === 'walk' && this.rising) || this.drag || this.keys.size || this.forward || Math.hypot(...this.vel) > 0.02 || Math.abs(this.spin[0]) > 0.0002 || Math.hypot(this.eased[0] - this.pointer[0], this.eased[1] - this.pointer[1]) > 0.004); },
});
function strides(pts) { const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 1e-4) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); if (!c.curves.length) c.add(new THREE.LineCurve3(pts[0], pts[0])); return c; }
function aim(p, t) { const d = t.clone().sub(p); return { p, yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; }

AFRAME.registerComponent('vr-hands', {
  init() {
    const scene = this.el.sceneEl;
    this.ray = new THREE.Raycaster(); this.hands = [];
    scene.addEventListener('enter-vr', () => {
      if (!scene.renderer.xr.isPresenting || this.hands.length) return;
      for (const i of [0, 1]) {
        const c = scene.renderer.xr.getController(i), g = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, -8)]);
        const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: DYE.ki, transparent: true, opacity: 0.7 })); c.add(line); this.el.object3D.add(c);
        c.addEventListener('select', () => { const h = this.cast(c); if (h) scene.emit('market-pick', { pick: h.object.userData.pick, vr: true }, false); });
        this.hands.push(c);
      }
    });
  },
  cast(c) {
    const m = new THREE.Matrix4().extractRotation(c.matrixWorld);
    this.ray.ray.origin.setFromMatrixPosition(c.matrixWorld); this.ray.ray.direction.set(0, 0, -1).applyMatrix4(m);
    return pickAt(this.el.sceneEl, this.ray);
  },
});

const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
function pickAt(scene, ray, far = 90) {
  ray.far = far;
  const hits = ray.intersectObjects([...scene.picks.filter(shown), ...scene.walls.filter(shown)], false);
  const first = hits.find((h) => h.object.userData.pick), wall = hits.find((h) => !h.object.userData.pick);
  return first && (!wall || first.distance < wall.distance + 0.4) ? first : null;
}

AFRAME.registerComponent('vr-card', {
  init() {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshBasicMaterial({ toneMapped: false, depthTest: false })); this.mesh.renderOrder = 20; this.mesh.visible = false;
    const button = (x, pick) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.17), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(x, -0.375, 0.01); b.userData.pick = pick; this.mesh.add(b); this.el.sceneEl.picks.push(b); return b; };
    this.go = button(-0.36, null); this.close = button(0.36, { type: 'close', id: 'close' }); this.el.object3D.add(this.mesh);
  },
  show(shop, status) {
    const c = canvas(1200, 800, (g) => {
      g.fillStyle = DYE.ki; g.fillRect(0, 0, 1200, 800); g.fillStyle = groundOf(shop.id); g.fillRect(0, 0, 1200, 26);
      g.fillStyle = DYE.sumi; g.textBaseline = 'middle'; g.font = `400 40px ${TEXT}`; g.fillText(`${placeText(shop)}　${shop.category}`, 70, 110); g.textAlign = 'right'; g.fillText('デザイン案', 1130, 110); g.textAlign = 'left';
      g.font = `800 92px ${DISPLAY}`; g.fillText(shop.name, 70, 220, 1060);
      g.font = `700 50px ${TEXT}`; g.fillStyle = status.status === 'open' ? '#17654d' : DYE.hiDeep; g.fillText(status.label, 70, 340, 1060);
      g.fillStyle = DYE.sumi; g.font = `400 42px ${TEXT}`; g.fillText(`営業時間　${hoursText(shop)}`, 70, 425, 1060); g.fillText(shop.lead, 70, 500, 1060);
      for (const [x, t, bg, fg] of [[48, 'ページを開く', DYE.hi, DYE.ki], [624, '閉じる', DYE.ai, DYE.ki]]) { g.fillStyle = bg; g.fillRect(x, 632, 528, 136); g.fillStyle = fg; g.textAlign = 'center'; g.font = `700 46px ${TEXT}`; g.fillText(t, x + 264, 702); g.textAlign = 'left'; }
    });
    this.mesh.material.map?.dispose(); this.mesh.material.map = texture(c); this.mesh.material.needsUpdate = true;
    const cam = this.el.sceneEl.camera, p = cam.getWorldPosition(V()), d = cam.getWorldDirection(V()); d.y = 0; d.normalize();
    this.mesh.position.copy(p).addScaledVector(d, 1.9); this.mesh.lookAt(p); this.go.userData.pick = { type: 'open', id: shop.id }; this.mesh.visible = true;
  },
  hide() { this.mesh.visible = false; },
});

export async function build(host, { view, floor = 1, reduce = false, hour = null }) {
  host.addEventListener('touchmove', (e) => e.stopPropagation(), { capture: true, passive: true });
  const words = [...shops.map((s) => s.name), ...plan.units.map((u) => u.label ?? ''), ...facility.wings.map((w) => w.name), '休業中'].join('');
  await Promise.race([Promise.all([document.fonts.load(`800 60px ${DISPLAY}`, words), document.fonts.load(`400 40px ${TEXT}`, '写真はイメージ')]).catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
  const scene = document.createElement('a-scene');
  scene.picks = []; scene.walls = []; scene.marketReady = [];
  for (const [k, v] of Object.entries({
    embedded: '', 'loading-screen': 'enabled: false', 'xr-mode-ui': 'enabled: false', 'device-orientation-permission-ui': 'enabled: false', 'keyboard-shortcuts': 'enterVR: false', inspector: 'url: data:text/javascript,AFRAME.INSPECTOR={open(){},close(){}}',
   
    renderer: `antialias: true; colorManagement: true; highRefreshRate: false; maxCanvasWidth: 2560; maxCanvasHeight: 1600`, shadow: 'type: pcf',
  })) scene.setAttribute(k, v);
  scene.innerHTML = `
    <a-entity harbour-light></a-entity><a-entity harbour-sky></a-entity><a-entity harbour-sea></a-entity>
    <a-entity market-building></a-entity><a-entity flag-row></a-entity><a-entity floor-marks></a-entity><a-entity vr-card></a-entity><a-entity every-frame></a-entity>
    <a-entity id="visitor" visitor vr-hands><a-entity camera="near: 0.08; far: 1200; active: true" look-controls="enabled: false; mouseEnabled: false; touchEnabled: false; magicWindowTrackingEnabled: false" position="0 ${S.EYE} 0"></a-entity></a-entity>`;
  host.append(scene);
  if (!scene.hasLoaded) await new Promise((r, no) => { scene.addEventListener('loaded', r, { once: true }); setTimeout(() => no(new Error('A-Frame scene did not load')), 20000); });
  scene.removeAttribute('inspector');
  const el = (n) => scene.querySelector(`[${n}]`), part = (n) => el(n).components[n];
  const market = scene.systems.market, renderer = scene.renderer, visitor = part('visitor');
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true;
  const dpr = () => { if (!renderer.xr.isPresenting) { renderer.setPixelRatio(Math.min(devicePixelRatio, AFRAME.utils.device.isMobile() ? 1.75 : 1.5)); scene.resize(); } };
  dpr(); scene.addEventListener('exit-vr', () => setTimeout(dpr, 60));
  await Promise.all(scene.marketReady);
  market.setHour(hour);
  scene.setAttribute('shadow', 'autoUpdate', false);

  const deco = (v, f) => {
    const p = scene.parts, flat = v === 'plan';
    p.f2.visible = !flat || f === 2; p.roof.visible = p.cover.visible = p.tower.visible = p.land.visible = !flat; p.lid1.visible = p.shade.visible = flat; p.lid2.visible = flat && f === 2; p.deco.visible = !flat;
    el('flag-row').object3D.visible = !flat; el('floor-marks').object3D.visible = v === 'walk'; part('harbour-sea').reflect = !flat && v === 'hero';
    el('harbour-sky').object3D.visible = el('harbour-sea').object3D.visible = !flat; scene.object3D.background = flat ? new THREE.Color('#dccba4') : null;
    for (const m of part('floor-marks').marks) m.g.visible = m.floor === f;
    const lens = part('visitor').camera(); lens.near = flat ? 12 : 0.08; lens.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  };
  let until = 0, running = true, held = false, raf = 0;
  const stop = () => { if (running && !renderer.xr.isPresenting) { renderer.setAnimationLoop(null); running = false; } };
  const wake = (ms = 24000) => { until = Math.max(until, performance.now() + ms); if (!running && !held) { renderer.setAnimationLoop(scene.render); running = true; } };
  scene.onFrame = () => {
    const left = until - performance.now();
    market.wind = reduce ? 0.35 : clamp(market.wind + (left > 0 ? 0.02 : -0.012), 0, 1);
    if (renderer.xr.isPresenting) { until = performance.now() + 5000; market.wind = 1; return; }
    if ((reduce ? left < 0 : left < 0 && market.wind <= 0) && !visitor.moving()) stop();
  };

  const setView = (v, f = 1) => { visitor.view = v; visitor.floor = f; deco(v, f); el('camera').setAttribute('look-controls', 'enabled', v === 'walk'); };
  setView(view, floor);
  visitor.put(view === 'plan' ? visitor.planPose() : visitor.heroPose());
  wake(reduce ? 600 : 24000);

  const ray = new THREE.Raycaster(), box = () => scene.canvas.getBoundingClientRect();
  return {
    scene, market, visitor, wake, stop, THREE,
    hold(on) { held = on; if (on) stop(); else wake(reduce ? 400 : 12000); },
    setHour(h) { market.setHour(h); wake(reduce ? 200 : 6000); },
    setView,
    refit() { dpr(); if (visitor.view !== 'walk' && !visitor.flight) visitor.put(visitor.view === 'plan' ? visitor.planPose() : visitor.heroPose()); wake(400); },
    pick(x, y) { const b = box(); ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1), scene.camera); return pickAt(scene, ray, visitor.view === 'plan' ? 500 : 90)?.object.userData.pick ?? null; },
    gaze() { ray.setFromCamera(new THREE.Vector2(0, 0), scene.camera); return pickAt(scene, ray, 26)?.object.userData.pick ?? null; },
    focus(id) { for (const m of part('floor-marks').marks) { m.mat.opacity = m.id === id ? 1 : 0.7; m.mat.color.set(m.id === id ? DYE.yama : DYE.ki); m.g.scale.setScalar(m.id === id ? 1.25 : 1); } },
    project(x, y, z) { const v = V(x, y, z).project(scene.camera), b = box(); return [((v.x + 1) / 2) * b.width, ((1 - v.y) / 2) * b.height]; },
    card: part('vr-card'),
    dive(to, floorTo, ms, done) { setView('walk', floorTo); const target = visitor.standPose(to.at, to.look, floorTo); visitor.fly(target, ms, ms ? (to.at[0] > 24 ? [V(-16, 13, 4), V(16, 17, 12), V(to.at[0] + 1, 11, to.at[1] + 5)] : [V(-20, 7, 2)]) : [], () => { part('harbour-sea').reflect = false; done?.(); }); part('harbour-sea').reflect = ms > 0; wake(ms + 24000); },
    surface(ms, done) { setView('hero'); visitor.fly(visitor.heroPose(), ms, ms ? (visitor.pose().p.x > 24 ? [V(44, 13, 26), V(14, 16, 14), V(-14, 9, 2)] : [V(-14, 9, 6)]) : [], done); wake(ms + 12000); },
    async shot(w = 1600) { scene.render(performance.now()); return scene.canvas.toDataURL('image/jpeg', 0.9); },
  };
}
