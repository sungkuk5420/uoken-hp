import * as THREE from '../../vendor/three/three.module.min.js';
import { buildWorld, CUT, DYES } from './build.js';
import { DOME_F, DOME_V, RIDGE_F, RIDGE_V, SEA_F, SEA_V } from './shaders.js';
import { backOf, blendView, blocked, clamp, FLIGHT, lerp, lightAt, QUAY, smooth } from './path.js';

let LIVE = 5200, FADE = 2200;

export function createWorld({ canvas, sky, plan, shops, photo, onFrame, onLost, onBack }) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = innerWidth < 760;
  if (matchMedia('(pointer: coarse)').matches) { LIVE = 2600; FADE = 1600; }

  const v3 = () => ({ value: new THREE.Vector3() });
  const common = { S0: v3(), S1: v3(), S2: v3(), S3: v3(), uSun: v3(), uSunC: v3(), uAmb: v3(), uT: { value: 0 }, uLamp: { value: 1 } };
  const stars = { value: 0 }, ridge = v3(), deep = v3(), shallow = v3();
  const w = buildWorld({ plan, shops, common, narrow });
  const { scene } = w;

  const backdrop = (geo, vertexShader, fragmentShader, uniforms, order) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...common, ...uniforms }, side: THREE.BackSide, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    m.frustumCulled = false; m.renderOrder = order;
    scene.add(m);
    return m;
  };
  const far = 3200;
  const dome = backdrop(new THREE.SphereGeometry(far, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), DOME_V, DOME_F, { uStars: stars }, -10);
  backdrop(new THREE.CylinderGeometry(far * 0.9, far * 0.9, 900, 96, 1, true).translate(0, 450, 0), RIDGE_V, RIDGE_F, { uRidge: ridge, uR: { value: far * 0.9 } }, -9);

  const mirror = new THREE.WebGLRenderTarget(4, 4, { samples: 0, type: THREE.UnsignedByteType });
  const res = { value: new THREE.Vector2() };
  const sea = new THREE.Mesh(new THREE.CircleGeometry(far * 0.9, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: SEA_V, fragmentShader: SEA_F, uniforms: { ...common, uDeep: deep, uShallow: shallow, uMirror: { value: mirror.texture }, uRes: res } }));
  sea.frustumCulled = false; sea.renderOrder = -8;
  scene.add(sea);

  const sun = new THREE.DirectionalLight(0xffffff, 1), amb = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(narrow ? 1024 : 2048, narrow ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 36, bottom: -36, near: 10, far: 240 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = narrow ? 0.18 : 0.09;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target, amb);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.4, far * 1.1), glass = new THREE.PerspectiveCamera();
  glass.matrixAutoUpdate = glass.matrixWorldAutoUpdate = false;
  const FLIP = new THREE.Matrix4().makeScale(1, -1, 1);

  let W = 1, H = 1, dpr = 1, quality = 1;
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio, 1.6) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    renderer.getDrawingBufferSize(res.value);
    const k = W < 760 ? 0.5 : 0.6;
    mirror.setSize(Math.round(res.value.x * k), Math.round(res.value.y * k));
    camera.aspect = W / H;
    camera.fov = camera.userData.fov = W / H < 0.8 ? 54 : W / H < 1.3 ? 46 : H < 480 ? 47 : 40;
    w.px.value = res.value.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    wake();
  }

  function dress(cloth) {
    if (cloth.state !== 'idle') return;
    cloth.state = 'loading';
    const CW = narrow ? 800 : 1200, CH = Math.round(CW * cloth.ratio), c = document.createElement('canvas'), x = c.getContext('2d'), { shop } = cloth;
    c.width = CW; c.height = CH;
    const finish = (img) => {
      const band = img ? CH * 0.2 : CH;
      x.fillStyle = DYES[shop.category]; x.fillRect(0, 0, CW, CH);
      if (img) {
        const m = CW * 0.036, pw = CW - m * 2, h = CH - band - m * 1.5, k = Math.max(pw / img.width, h / img.height);
        x.save(); x.beginPath(); x.rect(m, band, pw, h); x.clip();
        x.drawImage(img, (CW - img.width * k) / 2, band + (h - img.height * k) / 2, img.width * k, img.height * k);
        x.restore();
        x.strokeStyle = '#f3e4c8'; x.lineWidth = CW / 330; x.strokeRect(m, band, pw, h);
      }
      x.fillStyle = '#fff5e3'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let size = img ? band * 0.5 : CH * 0.2;
      const font = () => { x.font = `${size}px "Shio Antique", serif`; };
      font();
      while (x.measureText(shop.name).width > CW * 0.88) { size *= 0.95; font(); }
      x.fillText(shop.name, CW / 2, img ? band * 0.54 : CH * 0.46);
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      cloth.u.uMap.value = t;
      cloth.state = 'ready'; cloth.since = performance.now();
      if (reduced.matches) cloth.u.uLoaded.value = 1;
      wake();
    };
    const src = photo(shop.photo);
    const font = document.fonts.load('40px "Shio Antique"', shop.name).catch(() => {});
    if (!src) { font.then(() => finish(null)); return; }
    const img = new Image();
    img.onload = () => font.then(() => finish(img));
    img.onerror = () => font.then(() => finish(null));
    img.src = src;
  }

  let target = null, now = null, flight = null, raf = 0, last = 0, awake = 0, time = 40, broken = false;
  let covered = false, hot = null, onlyFloor = null, yaw = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), M = new THREE.Vector3();

  const warm = new THREE.Color(0.97, 0.76, 0.48);
  const copy = (v) => ({ ...v, pos: [...v.pos], look: [...v.look] });

  function light(tod) {
    const L = lightAt(tod);
    common.S0.value.fromArray(L.sky[0]); common.S1.value.fromArray(L.sky[1]); common.S2.value.fromArray(L.sky[2]); common.S3.value.fromArray(L.sky[3]);
    common.uSun.value.fromArray(L.sun).normalize(); common.uSunC.value.fromArray(L.sunColor); common.uAmb.value.fromArray(L.amb);
    common.uLamp.value = L.lamp; stars.value = L.stars; ridge.value.fromArray(L.ridge); deep.value.fromArray(L.deep); shallow.value.fromArray(L.shallow);
    sun.color.setRGB(...L.sunColor); sun.intensity = L.sunPower * 1.15;
    sun.position.fromArray(L.sun).normalize(); sun.position.y = Math.max(sun.position.y, 0.28); sun.position.normalize().multiplyScalar(110);
    amb.color.setRGB(...L.amb); amb.groundColor.setRGB(...L.sky[0]).multiplyScalar(0.6); amb.intensity = L.ambPower * 1.15;
    w.lit.color.setRGB(0.62, 0.72, 0.72).lerp(warm, smooth(0.12, 0.8, L.lamp));
    return L;
  }
  const rgb = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
  let skyKey = '';
  function paintSky(L) {
    const f = Q.set(0, 0, -1).applyQuaternion(camera.quaternion), len = Math.hypot(f.x, f.z) || 1;
    const at = (e) => { M.set((f.x / len) * Math.cos(e), Math.sin(e), (f.z / len) * Math.cos(e)).multiplyScalar(1000).add(camera.position).project(camera); return ((1 - M.y) / 2) * 100; };
    const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), [a, b, c, d] = L.sky;
    const stop = [[a, 0], [mix(a, b, 0.5), 0.05], [b, 0.1], [mix(b, c, 0.5), 0.21], [c, 0.33], [mix(c, d, 0.5), 0.6], [d, 1.0]];
    const css = `linear-gradient(to top, ${stop.map(([col, y]) => `${rgb(col)} ${(100 - at(Math.asin(y))).toFixed(1)}%`).join(', ')})`;
    if (css !== skyKey) { skyKey = css; sky.style.background = css; }
  }

  function frame(t) {
    raf = 0;
    if (broken) return;
    const still = reduced.matches, dt = Math.min(0.05, (t - last) / 1000 || 0.016), gap = t - last;
    last = t;
    const quietFor = t - awake, pace = still ? 0 : 1 - smooth(LIVE, LIVE + FADE, quietFor);
    time += dt * pace; common.uT.value = time;

    const want = target(dt);
    if (!now) now = copy(want);
    let moving = false;
    if (flight && !still) {
      const k = clamp((t - flight.t0) / flight.ms), e = k * k * k * (k * (k * 6 - 15) + 10);
      now = blendView(flight.from, want, e);
      now.pos[1] += Math.sin(Math.PI * e) * flight.arc;
      moving = true;
      if (k >= 1) flight = null;
    } else if (want.track) {
      flight = null;
      const was = now; now = copy(want);
      moving = [...was.pos, ...was.look, was.tod, was.lift].some((v, i) => Math.abs(v - [...now.pos, ...now.look, now.tod, now.lift][i]) > 1e-5);
    } else {
      flight = null;
      const k = still ? 1 : 1 - Math.exp(-dt * 8.5);
      const before = now.pos.join();
      now = blendView(now, want, k);
      const gapTo = Math.hypot(...now.pos.map((v, i) => v - want.pos[i])) + Math.abs(now.lift - want.lift) * 10 + Math.abs(now.tod - want.tod) * 10;
      if (gapTo < 0.004) now = copy(want); else if (before !== now.pos.join()) moving = true;
    }
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 4)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 4));
    if (Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.002) moving = true;

    const L = light(now.tod);
    P.fromArray(now.pos); Q.fromArray(now.look);
    if (yaw) P.sub(Q).applyAxisAngle(M.set(0, 1, 0), yaw).add(Q);
    const reach = P.distanceTo(Q);
    camera.position.copy(P);
    camera.lookAt(Q);
    if (!still) { camera.rotateY(-mouse.sx * 0.02); camera.rotateX(-mouse.sy * 0.012); camera.position.y += Math.sin(time * 0.55) * Math.min(0.12, reach * 0.004); }
    const fov = camera.userData.fov + now.fov;
    if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; w.px.value = res.value.y / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))); }
    camera.setViewOffset(W, H, Math.round(-now.sx * W), Math.round(now.sy * H), W, H);
    camera.updateMatrixWorld();
    paintSky(L);

    const lift = now.lift * 8.5;
    for (const lv of w.levels) {
      const wantQuiet = onlyFloor && onlyFloor !== lv.floor ? 1 : 0;
      const q = lv.quiet.value + (wantQuiet - lv.quiet.value) * (still ? 1 : 1 - Math.exp(-dt * 7));
      if (Math.abs(q - wantQuiet) > 0.01) moving = true;
      lv.quiet.value = Math.abs(q - wantQuiet) > 0.004 ? q : wantQuiet;
    }
    const up = onlyFloor === 1 ? w.levels[1].quiet.value * 26 : 0, open = smooth(0.02, 0.6, now.lift);
    w.levels[0].plane.constant = QUAY + lerp(12, CUT[0], open);
    w.levels[1].plane.constant = QUAY + lerp(14, CUT[1], open) + lift + up;
    w.levels[1].root.position.y = lift + up;
    w.levels[1].root.visible = up < 24;
    for (const lv of w.levels) lv.inside.visible = open > 0;
    w.masses.scale.y = Math.max(0.001, 1 - open); w.masses.visible = open < 1;
    for (const m of w.signs) { m.material.opacity = 1 - smooth(0, 0.2, now.lift); m.visible = now.lift < 0.2; }
    w.ties.scale.y = Math.max(0.01, lift + up + 2.4); w.ties.material.opacity = clamp(lift / 5) * 0.5; w.ties.visible = lift > 0.05 && up < 1;
    for (const u of w.units) if (u.hot) {
      const goal = hot && hot.includes(u.id) ? 1 : 0, v = u.hot.value + (goal - u.hot.value) * (still ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(goal - v) > 0.01) moving = true;
      u.hot.value = Math.abs(goal - v) > 0.004 ? v : goal;
    }
    w.rod.visible = now.lift < 0.04;
    for (const c of w.cloths) {
      c.mesh.visible = w.rod.visible;
      if (camera.position.distanceTo(c.mesh.position) < 34) dress(c);
      if (c.state === 'ready' && c.u.uLoaded.value < 1) { c.u.uLoaded.value = clamp((t - c.since) / 700); moving = true; }
    }
    for (const b of w.boats) { b.position.y = Math.sin(time * 0.8 + b.userData.phase) * 0.12; b.rotation.z = Math.sin(time * 0.6 + b.userData.phase) * 0.02; }

    glass.projectionMatrix.multiplyMatrices(FLIP, camera.projectionMatrix);
    glass.projectionMatrixInverse.copy(glass.projectionMatrix).invert();
    glass.matrixWorld.multiplyMatrices(FLIP, camera.matrixWorld);
    glass.matrixWorldInverse.copy(glass.matrixWorld).invert();
    sea.visible = dome.visible = false;
    const high = camera.position.y > 60;
    const cast = `${now.tod.toFixed(3)} ${(lift + up).toFixed(2)}`;
    if (cast !== shadowKey) { shadowKey = cast; renderer.shadowMap.needsUpdate = true; }
    renderer.setRenderTarget(mirror); renderer.clear();
    if (!high || !narrow) renderer.render(scene, glass);
    sea.visible = dome.visible = true;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    onFrame?.(api);

    if (gap > 4 && gap < 200) { slow = slow * 0.94 + gap * 0.06; if (++frames > 50 && slow > 27 && quality > 0.5) { quality = Math.max(0.5, quality - 0.18); frames = 0; slow = 16; resize(); } }
    if (!still && (moving || pace > 0.001) && !covered && !document.hidden && !raf) raf = requestAnimationFrame(frame);
  }
  let slow = 16, frames = 0, shadowKey = '';

  function wake() {
    awake = performance.now();
    if (!raf && target && !covered && !document.hidden && !broken) { last = awake - 16; raf = requestAnimationFrame(frame); }
  }

  const api = {
    camera, units: w.units,
    get view() { return now; },
    follow(fn, fly) {
      if (fly && now && !reduced.matches) {
        const to = fn(), far = Math.hypot(...to.pos.map((v, i) => v - now.pos[i]));
        flight = { from: copy(now), t0: performance.now(), ms: clamp(900 + far * 5, 1100, 2100), arc: FLIGHT(far) };
        if (blocked(now.pos, to.pos)) {
          const back = copy(backOf(to));
          flight = { from: back, t0: performance.now(), ms: 1300, arc: 0 }; now = copy(back);
          canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 620, easing: 'ease-out' });
        }
      } else if (!fly) { flight = null; now = null; }
      target = fn; hot = null; onlyFloor = null; yaw = 0;
      wake();
    },
    wake,
    cover(v) { if (v === covered) return; covered = v; if (!v) wake(); },
    highlight(ids) { hot = ids; wake(); },
    lights(on) { w.light(on); wake(); },
    floor(n) { onlyFloor = n; wake(); },
    turn(v) { yaw = v; wake(); },
    get yaw() { return yaw; },
    spot(u) {
      if (!u.root.visible) return null;
      M.copy(u.anchor).add(u.root.position).add(w.market.position).project(camera);
      return M.z > 1 ? null : [((M.x + 1) / 2) * W, ((1 - M.y) / 2) * H];
    },
    resize,
    stats: () => ({ quality, dpr, slow: Math.round(slow), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, running: Boolean(raf) }),
  };

  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || reduced.matches) return; mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; wake(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  reduced.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); broken = true; onLost?.(); });
  canvas.addEventListener('webglcontextrestored', () => { broken = false; skyKey = shadowKey = ''; onBack?.(); });
  resize();
  return api;
}
