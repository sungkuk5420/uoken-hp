import { plan, shops } from '../data.js';
import { onDemoChange } from '../demo-state.js';
import { esc, findShop, hoursText, live, param, placeText } from '../shared.js';
import { flagSvg, groundOf } from './flags.js';
import { DAY, ENTRY, apart, clock, dateAt, everyMinute, frontOf, homeOf, hourOf, topOf, world } from './space.js';

const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');

const canDraw = () => { try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; } };
let library;
function loadMarket() {
  library ??= new Promise((ok, no) => {
    if (window.AFRAME) { ok(); return; }
    document.head.insertAdjacentHTML('beforeend', '<meta name="apple-mobile-web-app-capable" content="no"><link rel="apple-touch-icon" href="art/icon.png">');
    const s = document.createElement('script');
    s.src = new URL('../vendor/aframe/aframe-1.8.0.min.js', import.meta.url).href;
    s.onload = ok; s.onerror = () => no(new Error('Failed to load A-Frame'));
    document.head.append(s);
  }).then(() => import('./market.js'));
  return library;
}
const statusHtml = (s, at = new Date()) => { const l = live(s, at); return `<span class="status" data-status="${l.status}">${esc(l.label)}</span>`; };

export function startStage() {
  const stage = $('stage'), space = $('space'), hud = $('hud'), card = $('card'), range = $('hour'), label = $('focus');
  let m = null, hour = null, walking = false, focus = null, opener = null, carded = null;
  const nowText = () => { $('hour-now').textContent = clock(hour ?? hourOf()); $('hour-word').textContent = hour === null ? 'いま' : '時刻'; $('hour-reset').hidden = hour === null;
    const at = hour === null ? new Date() : dateAt(hour); $('hour-count').textContent = `営業中 ${shops.filter((s) => live(s, at).status === 'open').length}店舗`;
    const v = Math.min(Math.max(hour ?? hourOf(), DAY[0]), DAY[1]); range.value = v; range.style.setProperty('--p', `${((v - DAY[0]) / (DAY[1] - DAY[0])) * 100}%`); range.setAttribute('aria-valuetext', `${clock(hour ?? hourOf())}`); };
  const at = () => (hour === null ? new Date() : dateAt(hour));
  const stateHtml = (s) => `${hour === null ? '' : `<span>${clock(hour)}</span>`}${statusHtml(s, at())}`;
  const refresh = () => { nowText(); m?.setHour(hour); if (carded) card.querySelector('.card-state').innerHTML = stateHtml(carded); showFocus(focus, true); };
  const setHour = (h) => { hour = h; refresh(); };
  [range.min, range.max] = DAY;
  range.addEventListener('input', () => setHour(Number(range.value)));
  $('hour-reset').addEventListener('click', () => { setHour(null); range.focus(); });
  const fixed = Number(param('t'));
  if (param('t') && fixed >= 0 && fixed < 24) hour = fixed;
  nowText();
  const tone = ((h) => (h >= 7 && h < 15.8 ? 'day' : h >= 15.8 && h < 17.8 ? 'dusk' : 'night'))(hour ?? hourOf());
  $('poster').innerHTML = `<source media="(max-aspect-ratio: 4/5)" srcset="art/view-${tone}-sp.jpg"><img src="art/view-${tone}.jpg" alt="" width="1600" height="1000" fetchpriority="high" onerror="this.remove()">`;

  function fillCard(s) {
    card.querySelector('.card-body').innerHTML = `
      <div class="card-flag">${flagSvg(s, { name: false })}</div>
      <p class="meta">${esc(placeText(s))}　${esc(s.category)}</p>
      <h2 id="card-name" tabindex="-1">${esc(s.name)}</h2>${s.sub ? `<p class="sub-name">${esc(s.sub)}</p>` : ''}
      <p class="card-state">${stateHtml(s)}</p>
      <p>${esc(s.lead)}</p>
      <dl class="rows"><dt>営業時間</dt><dd>${esc(hoursText(s))}</dd></dl>
      <div class="card-acts"><a class="btn" href="shop.html?id=${esc(s.id)}">店舗のページ</a>${carded && walking ? '' : `<button type="button" class="line-btn" data-front="${esc(s.id)}">店の前へ行く</button>`}</div>
      <p class="small">旗の絵はデザイン案の演出です。</p>`;
  }
  function openCard(s) { opener = document.activeElement; carded = s; fillCard(s); card.hidden = false; requestAnimationFrame(() => card.classList.add('on')); $('card-name').focus({ preventScroll: true }); m?.wake(2000); }
  function closeCard(back = true) { if (!carded) return; carded = null; card.classList.remove('on'); card.hidden = true; if (back) (opener?.isConnected && opener !== document.body ? opener : $(walking ? 'leave' : 'enter')).focus?.({ preventScroll: true }); }
  $('card-close').addEventListener('click', () => closeCard());
  card.addEventListener('click', (e) => { const b = e.target.closest('[data-front]'); if (!b) return; const id = b.dataset.front; closeCard(false); if (walking) go(id); else enter(id); });

  function showFocus(pick, force) {
    const key = pick && `${pick.type}/${pick.id}`;
    if (!force && key === (focus && `${focus.type}/${focus.id}`)) return;
    focus = pick; const held = label.contains(document.activeElement); m?.focus(pick?.type === 'spot' ? pick.id : null);
    const s = pick?.type === 'shop' && findShop(pick.id);
    label.dataset.kind = pick?.type ?? '';
    label.innerHTML = s ? `<button type="button"><strong>${esc(s.name)}</strong>${statusHtml(s, at())}<em>くわしく</em></button>`
      : pick?.type === 'vacant' ? `<a href="tenant.html"><strong>西館 2階　${esc(pick.id)}</strong><span class="status">空き区画</span><em>出店のご案内</em></a>`
      : pick?.type === 'stairs' ? `<button type="button"><strong>${pick.floor === m?.visitor.floor ? '1階へ下りる' : '2階へ上がる'}</strong></button>` : '';
    if (held) (label.firstElementChild ?? $('leave')).focus({ preventScroll: true });
  }
  label.addEventListener('click', (e) => { if (e.target.closest('button') && focus) act(focus); });

  const floorTabs = () => { for (const b of $('floors').children) b.setAttribute('aria-pressed', String(Number(b.dataset.f) === m.visitor.floor)); };
  const ms = (v) => (reduce.matches ? 0 : v);
  let next = null;
  let headed = null;
  function hop(place, x) { const busy = next; next = place; headed = x; hud.classList.add('ready'); if (busy) return; stage.classList.add('blink'); setTimeout(() => { if (walking && m) { next(); m.wake(26000); floorTabs(); } next = headed = null; stage.classList.remove('blink'); }, ms(260)); }
  const apartFrom = (floor, at) => { const { x, z } = m.visitor.pose().p; return apart(floor, [x, z], at); };
  function go(id) {
    const f = frontOf(id); hud.classList.add('ready');
    if (next || m.visitor.floor !== f.floor || m.visitor.flight || apartFrom(f.floor, f.at)) { hop(() => { m.setView('walk', f.floor); m.visitor.walkTo(f.at, f.look, f.floor, 0); }, f.at[0]); return; }
    m.visitor.walkTo(f.at, f.look, f.floor, ms(1700)); m.wake(26000);
  }
  function toFloor(f) {
    const p = homeOf(f, headed ?? m.visitor.flight?.to.p.x ?? m.visitor.pose().p.x);
    hop(() => { m.setView('walk', f); m.visitor.walkTo(p.at, p.look, f, 0); }, p.at[0]);
  }
  function act(pick, vr = false) {
    if (pick.type === 'close') { m.card.hide(); return; }
    if (pick.type === 'open') { m.scene.exitVR(); location.href = `shop.html?id=${encodeURIComponent(pick.id)}`; return; }
    if (pick.type === 'shop') { const s = findShop(pick.id); if (vr) m.card.show(s, live(s, at())); else openCard(s); return; }
    if (pick.type === 'vacant') { if (vr) { m.scene.exitVR(); } location.href = 'tenant.html'; return; }
    if (!walking) return;
    learned(); if (vr) m.card.hide();
    if (pick.type === 'stairs') {
      const down = pick.floor === m.visitor.floor, to = down ? homeOf(1, m.visitor.pose().p.x) : pick, place = () => { m.setView('walk', to.floor); m.visitor.walkTo(to.at, vr ? null : to.look, to.floor, 0); };
      if (vr) place(); else hop(place, to.at[0]);
    }
    if (pick.type === 'spot') {
      const walk = (t) => m.visitor.walkTo(pick.at, null, pick.floor, t), jump = pick.floor === 2 ? (pick.at[0] > 24) !== (m.visitor.pose().p.x > 24) : apartFrom(1, pick.at);
      if (vr) walk(0); else if (jump) hop(() => walk(0), pick.at[0]); else walk(ms(1300));
    }
    m.wake(26000);
  }

  const outside = () => [...document.body.children].filter((el) => !el.contains(stage) && el.tagName !== 'SCRIPT');
  function enter(id = null, { push = true, instant = false } = {}) {
    if (!m || walking) return;
    walking = true; document.documentElement.classList.add('walking'); scrollTo(0, 0);
    outside().forEach((el) => { el.inert = true; }); [...document.querySelector('main').children].forEach((el) => { if (el !== stage) el.inert = true; });
    $('copy').inert = true; hud.hidden = false; space.style.touchAction = 'none';
    if (push) history.pushState({ walk: true }, '', '#walk');
    $('leave').focus({ preventScroll: true }); m.refit();
    const to = id ? frontOf(id) : ENTRY; m.dive(to, to.floor, instant ? 0 : ms(4200), () => { hud.classList.add('ready'); if (id && !instant) openCard(findShop(id)); });
    if (instant || reduce.matches) hud.classList.add('ready');
    floorTabs(); loop();
  }
  function leave() {
    if (!walking) return;
    walking = false; going = false; closeCard(false); showFocus(null); gyro(false); hud.hidden = true; hud.classList.remove('ready'); space.style.touchAction = ''; m.visitor.keys.clear(); m.visitor.forward = 0;
    document.documentElement.classList.remove('walking');
    document.querySelectorAll('[inert]').forEach((el) => { el.inert = false; });
    m.refit(); m.surface(ms(2600)); $('enter').focus({ preventScroll: true });
  }
  $('enter').addEventListener('click', () => { if (m) enter(); });
  let going = false;
  $('leave').addEventListener('click', () => { if (going) return; if (history.state?.walk) { going = true; history.back(); } else { history.replaceState(null, '', location.pathname); leave(); } });
  addEventListener('popstate', () => { if (location.hash === '#walk') enter(null, { push: false }); else leave(); });

  let last = 0, seenAt = '';
  function loop(t = 0) {
    if (!walking) return;
    requestAnimationFrame(loop);
    if (m.visitor.flight) { seenAt = ''; if (focus) showFocus(null); return; }
    if (t - last < 120 || carded) return;
    last = t;
    const { p, yaw, pitch } = m.visitor.pose(), key = [p.x, p.y, p.z, yaw, pitch].map((n) => n.toFixed(2)).join();
    if (key !== seenAt) { seenAt = key; showFocus(m.gaze()); }
  }

  const learned = () => { if (walking) hud.classList.add('learned'); };
  function controls() {
    const v = m.visitor; let from = null;
    space.addEventListener('pointerdown', (e) => { if (e.button) return; from = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: false, id: e.pointerId }; if (walking) { v.drag = from; v.spin = [0, 0]; space.setPointerCapture(e.pointerId); } m.wake(); });
    space.addEventListener('pointermove', (e) => {
      if (!walking && e.pointerType === 'mouse') { if (!reduce.matches) v.pointer = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; m.wake(); }
      if (!from || from.id !== e.pointerId) { if (e.pointerType === 'mouse') space.style.cursor = m.pick(e.clientX, e.clientY) ? 'pointer' : walking ? 'grab' : ''; return; }
      const dx = e.clientX - from.px, dy = e.clientY - from.py; from.px = e.clientX; from.py = e.clientY;
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 7) { from.moved = true; learned(); }
      if (!walking) { if (e.pointerType !== 'mouse' && !reduce.matches) { v.pointer[0] = Math.min(1, Math.max(-1, v.pointer[0] - dx / 160)); m.wake(); } return; }
      const lc = v.look(), k = ((v.camera().fov * Math.PI) / 180) / space.clientHeight;
      v.spin = [dx * k, 0]; lc.yawObject.rotation.y += dx * k; lc.pitchObject.rotation.x = Math.min(1.1, Math.max(-1.1, lc.pitchObject.rotation.x + dy * k)); m.wake();
    });
    const up = (e) => { if (!from || from.id !== e.pointerId) return; const click = !from.moved && e.type === 'pointerup'; if (reduce.matches) v.spin = [0, 0]; from = null; v.drag = null; if (click && !v.flight) { const p = m.pick(e.clientX, e.clientY); if (p) act(p); else if (carded) closeCard(); } };
    space.addEventListener('pointerup', up); space.addEventListener('pointercancel', up);
    const KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('jump').matches(':popover-open')) { $('jump').hidePopover(); return; }
      if (e.key === 'Escape' && carded) { closeCard(); return; }
      if (!walking) return;
      if (e.key === 'Escape') { $('leave').click(); return; }
      if (!KEYS.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, select, [popover], .card')) return;
      e.preventDefault(); if (carded) closeCard(); v.keys.add(e.code); learned(); m.wake(26000);
    });
    addEventListener('keyup', (e) => v.keys.delete(e.code)); addEventListener('blur', () => v.keys.clear());
    const f = $('forward'); const press = (on) => () => { v.forward = on; if (on) learned(); m.wake(26000); };
    let steer = null, finger = 0; f.addEventListener('pointerdown', (e) => { finger = e.pointerId; steer = e.clientX; f.setPointerCapture(e.pointerId); });
    f.addEventListener('pointermove', (e) => { if (!v.forward || steer === null || e.pointerId !== finger) return; v.look().yawObject.rotation.y -= (e.clientX - steer) * 0.012; steer = e.clientX; m.wake(26000); });
    f.addEventListener('pointerdown', press(1)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) f.addEventListener(n, press(0)); f.addEventListener('click', (e) => { if (e.detail) return; press(1)(); setTimeout(press(0), 450); }); f.addEventListener('contextmenu', (e) => e.preventDefault());
    $('floors').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && (next || Number(b.dataset.f) !== v.floor)) toFloor(Number(b.dataset.f)); });
    $('jump').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; $('jump').hidePopover?.(); closeCard(false); go(b.dataset.id); $('leave').focus({ preventScroll: true }); });
    m.scene.addEventListener('market-pick', (e) => act(e.detail.pick, true));
  }

  let gyroOn = false;
  function gyro(on) { gyroOn = on; m?.scene.querySelector('[camera]').setAttribute('look-controls', 'magicWindowTrackingEnabled', on); $('gyro').setAttribute('aria-pressed', String(on)); if (on) m.hold(false); }
  async function devices() {
    if (isSecureContext && coarse.matches && 'DeviceOrientationEvent' in window) {
      $('gyro').hidden = false;
      $('gyro').addEventListener('click', async () => {
        if (gyroOn) { gyro(false); return; }
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          if (await DeviceOrientationEvent.requestPermission().catch(() => 'denied') !== 'granted') { $('gyro').textContent = '端末の動きは使えません'; $('gyro').disabled = true; return; }
          m.scene.emit('deviceorientationpermissiongranted');
        }
        gyro(true); keepAwake();
      });
    }
    if (await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)) {
      for (const b of document.querySelectorAll('[data-vr]')) {
        b.hidden = false;
        b.addEventListener('click', () => { if (!walking) enter(null, { instant: true }); Promise.resolve(m.scene.enterVR()).catch((e) => { console.warn(e); $('note').textContent = 'VR を始められませんでした。このまま画面で歩けます。'; setTimeout(() => { $('note').textContent = ''; }, 8000); }); });
      }
      m.scene.addEventListener('exit-vr', () => { m.card.hide(); m.wake(); });
    }
  }
  const keepAwake = () => { if (!gyroOn || !walking) return; m.wake(3000); setTimeout(keepAwake, 2000); };

  const fail = () => { m?.stop(); m = null; space.hidden = true; stage.classList.remove('live'); stage.classList.add('flat'); for (const b of document.querySelectorAll('[data-vr]')) b.hidden = true; $('enter').hidden = true; $('no3d').hidden = false; if (location.hash === '#walk' || param('at')) history.replaceState(null, '', location.pathname); };
  if (!canDraw()) { fail(); return; }
  (async () => {
    try {
      await new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
      const { build } = await loadMarket();
      m = await build(space, { view: 'hero', reduce: reduce.matches, hour });
    } catch (e) { console.warn(e); fail(); return; }
    window.__market = m;
    m.scene.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); leave(); fail(); });
    $('enter').disabled = false; $('enter').removeAttribute('aria-busy');
    controls(); devices();
    const want = findShop(param('at'));
    if (want || location.hash === '#walk') { enter(want?.id ?? null, { push: false, instant: true }); }
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('live')));
    let seen = true; try { seen = sessionStorage.getItem('d-day'); sessionStorage.setItem('d-day', '1'); } catch {   }
    const end = hourOf();
    if (!seen && !reduce.matches && hour === null && !walking && end > 9) {
      const from = Math.max(DAY[0], Math.min(end, 19.5) - 7), t0 = performance.now(); let stopped = false;
      range.addEventListener('pointerdown', () => { stopped = true; }, { once: true }); range.addEventListener('keydown', () => { stopped = true; }, { once: true });
      const sweep = (t) => { if (stopped) return; const k = Math.min(1, (t - t0) / 3200), h = from + (end - from) * (1 - (1 - k) ** 2.2); if (k < 1) { setHour(h); requestAnimationFrame(sweep); } else setHour(null); };
      requestAnimationFrame(sweep);
    }
    new IntersectionObserver(([e]) => m?.hold(!e.isIntersecting && !walking)).observe(stage);
    let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => m?.refit(), 120); });
    document.addEventListener('visibilitychange', () => m?.hold(document.hidden));
    everyMinute(() => { if (hour === null && !document.hidden) refresh(); });
    onDemoChange(refresh);
  })();
}

export function startPlan({ box, list, tabs, onPick, floor: first = 1, mark = null }) {
  if (!canDraw()) return;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    let m;
    const space = box.querySelector('.space'), names = box.querySelector('.names');
    try { m = await (await loadMarket()).build(space, { view: 'plan', floor: first, reduce: reduce.matches, hour: 11 }); } catch (err) { console.warn(err); return; }
    window.__market = m;
    const v = m.visitor; let floor = first;
    m.scene.canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); box.classList.remove('live'); });
    const draw = () => {
      names.innerHTML = plan.units.filter((u) => u.floor === floor && !u.part && (u.shop || u.kind === 'vacant' || u.kind === 'staff')).map((u) => {
        const s = findShop(u.shop), [x0, z0, x1, z1] = world(u), y = topOf(u) + 0.1;
        const xyz = `data-xyz="${[(x0 + x1) / 2, y, (z0 + z1) / 2]}"`;
        return s ? `<a ${xyz} href="shop.html?id=${esc(s.id)}" data-id="${esc(s.id)}" tabindex="-1"${s.paused ? ' class="paused"' : ''} style="--c:${groundOf(s.id)}"><b class="no">${shops.indexOf(s) + 1}</b><span>${esc(s.name)}</span>${s.paused ? '<small>休業中</small>' : ''}</a>`
          : u.kind === 'vacant' ? `<a ${xyz} href="tenant.html" data-id="${esc(u.label)}" class="vacant" tabindex="-1">${esc(u.label)}<small>空き区画</small></a>` : `<span ${xyz} class="staff">関係者</span>`;
      }).join('');
      place(); names.querySelectorAll('[data-id]').forEach((el) => el.classList.toggle('on', el.dataset.id === lit));
    };
    const place = () => {
      const W = names.clientWidth, at = [...names.children].map((el) => { const [x, y] = m.project(...el.dataset.xyz.split(',').map(Number)), w = el.offsetWidth / 2 + 1, h = el.offsetHeight / 2 + 1; return { el, x: Math.min(Math.max(x, w), W - w), y, w, h }; }).sort((a, b) => a.y - b.y || a.x - b.x);
      at.forEach((a, i) => { for (const b of at.slice(0, i)) if (Math.abs(a.x - b.x) < a.w + b.w && Math.abs(a.y - b.y) < a.h + b.h) a.y = b.y + a.h + b.h; });
      for (const { el, x, y } of at) el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    };
    let lit = null;
    const light = (id) => { if (id === lit) return; lit = id; for (const el of [...names.querySelectorAll('[data-id]'), ...list.querySelectorAll('[data-id]')]) el.classList.toggle('on', el.dataset.id === id); };
    new MutationObserver(() => { for (const el of list.querySelectorAll('[data-id]')) el.classList.toggle('on', el.dataset.id === lit); }).observe(list, { childList: true });
    const setFloor = (f) => { floor = f; m.setView('plan', f); m.wake(500); draw(); for (const b of tabs.children) b.setAttribute('aria-pressed', String(Number(b.dataset.f) === f)); };
    tabs.hidden = false; tabs.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) setFloor(Number(b.dataset.f)); });
    let from = null;
    const turn = (d) => { v.orbit = Math.min(0.75, Math.max(-0.75, v.orbit + d)); m.wake(300); v.put(v.planPose()); m.scene.object3D.updateMatrixWorld(); place(); };
    space.addEventListener('pointerdown', (ev) => { from = { x: ev.clientX, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId }; if (ev.pointerType === 'mouse') space.setPointerCapture(ev.pointerId); });
    space.addEventListener('pointermove', (ev) => {
      if (from?.id === ev.pointerId) { turn(-(ev.clientX - from.x) * 0.005); from.x = ev.clientX; return; }
      if (ev.pointerType === 'mouse') { const p = m.pick(ev.clientX, ev.clientY); space.style.cursor = p ? 'pointer' : 'grab'; light(p?.id ?? null); }
    });
    const up = (ev) => { if (!from) return; const click = ev.type === 'pointerup' && Math.hypot(ev.clientX - from.x0, ev.clientY - from.y0) < 7; from = null; if (click) { const p = m.pick(ev.clientX, ev.clientY); if (p) onPick(p); } };
    space.addEventListener('pointerup', up); space.addEventListener('pointercancel', up);
    box.querySelectorAll('[data-turn]').forEach((b) => b.addEventListener('click', () => turn(Number(b.dataset.turn) * 0.25)));
    const over = (ev) => { const el = ev.target.closest('[data-id]'); if (!el) return; const f = Number(el.closest('[data-floor]')?.dataset.floor); if (f && f !== floor && !(findShop(el.dataset.id)?.floorNote)) setFloor(f); light(el.dataset.id); };
    list.addEventListener('pointerover', (ev) => { if (ev.pointerType === 'mouse') over(ev); }); list.addEventListener('focusin', over);
    names.addEventListener('pointerover', (ev) => light(ev.target.closest('[data-id]')?.dataset.id ?? null));
    let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { m.refit(); v.put(v.planPose()); m.scene.object3D.updateMatrixWorld(); place(); }, 120); });
    new IntersectionObserver(([x]) => m.hold(!x.isIntersecting)).observe(box);
    setFloor(first); m.scene.object3D.updateMatrixWorld(); place(); light(mark);
    box.classList.add('live');
  }, { rootMargin: '500px 0px' });
  io.observe(box);
}
