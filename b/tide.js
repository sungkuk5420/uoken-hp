import { glOk, reduced, program, quad, texture, bitmap } from './night.js';

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uA,uB; uniform float uRa,uRb,uBox,uP,uT,uV,uDim; uniform int uMode; uniform vec4 uRip[4];
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec2 cover(vec2 u,float r){ vec2 s=uBox>r?vec2(1.,r/uBox):vec2(uBox/r,1.); return (u-.5)*s+.5; }
float net(vec2 p){ float a=ns(p+vec2(uT*.5,-uT*.35)),b=ns(p*1.7+vec2(-uT*.45,uT*.3)); return pow(1.-abs(a+b-1.),9.); }
void main(){
  vec2 s=vec2(v.x*uBox,v.y);
  if(uMode==2){
    float y=v.y; vec2 q=vec2(v.x*uBox*2.2,y*9.);
    float a=ns(q*vec2(1.6,1.5)+vec2(uT*.4,-uT*1.1)),b=ns(q*vec2(4.,2.6)+vec2(-uT*.6,-uT*1.5));
    vec2 d=vec2((a-.5)*.016+(b-.5)*.007,(b-.5)*.05)*(.25+y*2.2);
    for(int i=0;i<4;i++){ if(uRip[i].w<=0.) continue; vec2 k=(s-vec2(uRip[i].x*uBox,uRip[i].y))*vec2(1.,2.6); float l=length(k),x=l-uRip[i].z*.55; d+=k/max(l,.001)*sin(x*46.)*exp(-x*x*70.)*exp(-uRip[i].z*1.4)*.022*uRip[i].w*vec2(1./uBox*3.,1.); }
    float t=texture(uB,v+d).a, br=smoothstep(.3,.62,a*.55+b*.45+.18*(1.-y));
    float f=pow(1.-y,1.5); vec3 col=mix(vec3(.945,.79,.56),vec3(.62,.75,.82),smoothstep(0.,.75,y));
    float g=smoothstep(.72,.95,b)*.10*(1.-y);
    float al=t*f*mix(.35,1.,br)*.72+g; o=vec4(col*al,al); return;
  }
  vec2 off=vec2(0.); float glow=0.;
  for(int i=0;i<4;i++){ if(uRip[i].w<=0.) continue; vec2 k=s-vec2(uRip[i].x*uBox,uRip[i].y); float l=length(k),x=l-uRip[i].z*.75;
    float wv=sin(x*34.)*exp(-x*x*55.)*exp(-uRip[i].z*2.6)*uRip[i].w; off+=k/max(l,.001)*wv*.03; glow+=max(0.,wv)*.22; }
  if(uMode==1){
    float k=sin(v.y*5.2+uT*3.)*.6+sin(v.y*11.-uT*4.)*.25; off.x+=uV*(.055*k+.05*(v.y-.5)); off.y+=abs(uV)*.012*sin(v.x*7.+uT*3.);
    vec2 c=cover(clamp((v-.5)*(1.-.05*abs(uV))+.5+off/vec2(uBox,1.),0.,1.),uRb);
    vec3 b=texture(uB,c).rgb+glow; o=vec4(b,1.); return; }
  float wv=.034*sin(s.x*4.6+uT*2.1)+.019*sin(s.x*10.5-uT*3.3)+.03*(ns(vec2(s.x*3.2,uT*1.1))-.5);
  float env=smoothstep(0.,.12,uP)*(1.-smoothstep(.9,1.,uP));
  float front=mix(1.08,-.62,uP)+wv, d=v.y-front, under=smoothstep(-.0015,.0015,d);
  float calm=1.-smoothstep(.72,1.,uP), r=exp(-max(d,0.)*3.6)*calm;
  vec2 g=vec2(ns(s*7.+vec2(uT*1.2,uT*.7)),ns(s*7.+vec2(4.,-uT*1.3)))-.5;
  vec2 nb=v+(g*.085*r+off)/vec2(uBox,1.); nb.y-=.05*r;
  vec3 b=texture(uB,cover(clamp(nb,0.,1.),uRb)).rgb;
  float dep=exp(-max(d,0.)*4.2)*calm;
  b=mix(b,b*vec3(.30,.52,.62)+vec3(.012,.05,.075),dep*.92);
  b+=vec3(.62,.86,.92)*net(s*6.5)*dep*.42;
  vec4 top=vec4(0.);
  if(uRa>0.){ vec2 na=v+vec2(0.,.02*exp(-abs(d)*14.)*env); vec3 a=texture(uA,cover(clamp(na,0.,1.),uRa)).rgb; if(uDim>0.) a=mix(a,vec3(dot(a,vec3(.3,.59,.11))),.35*uDim)*mix(vec3(1.),vec3(.34,.44,.52),uDim); a*=1.-.38*exp(-max(-d,0.)*9.)*env; top=vec4(a,1.); }
  vec4 c=mix(top,vec4(b,1.),under);
  float th=.0016+.0052*ns(vec2(s.x*9.,uT*2.)), line=exp(-d*d/(th*th))*env; 
  float foam=smoothstep(.55,.9,ns(vec2(s.x*26.,d*70.+uT*2.)))*exp(-max(d,0.)*42.)*under*env;
  float hi=clamp(line*.85+foam*.45,0.,1.); c=mix(c,vec4(.95,.965,.95,1.),hi);
  o=vec4(c.rgb*c.a,c.a);
}`;

let R = null;
function renderer() {
  if (R || !glOk || dead) return R;
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { dead = true; return null; }
  try { const { p, u } = program(gl, FRAG); gl.useProgram(p); quad(gl); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); R = { gl, cv, u }; } catch (e) { console.warn(e); dead = true; document.documentElement.classList.remove('gl'); return null; }
  cv.addEventListener('webglcontextlost', () => { jobs.forEach((j) => finish(j)); document.documentElement.classList.remove('gl'); R = null; dead = true; });
  return R;
}
let dead = false;
let arriving = false;
addEventListener('pageswap', () => { [...jobs].forEach(finish); document.querySelectorAll('.rising').forEach((ph) => ph.classList.remove('rising')); });
addEventListener('pagereveal', (e) => { if (e.viewTransition) { arriving = true; e.viewTransition.finished.finally(() => { arriving = false; }); } });
export const wet = () => glOk && !dead && !reduced.matches;

const texs = new Map();
async function tex(img) {
  const key = img.currentSrc || img.src;
  let t = texs.get(key);
  if (!t) { t = bitmap(img, innerWidth < 768 ? 1024 : 1600).then((b) => { const { gl } = R; gl.activeTexture(gl.TEXTURE2); const o = { t: texture(gl, b), r: b.width / b.height }; b.close(); return o; }); t.catch(() => texs.delete(key)); }
  texs.delete(key); texs.set(key, t);
  if (texs.size > 10) { const [k, old] = texs.entries().next().value; texs.delete(k); old.then((o) => R?.gl.deleteTexture(o.t), () => {}); }
  return t;
}

const jobs = new Set(); let raf = 0, last = 0;
function paint(j) {
  const { gl, cv, u } = R; const { width: w, height: h } = j.cv;
  if (!w || !h) return;
  if (cv.width < w) cv.width = w; if (cv.height < h) cv.height = h;
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (j.a ?? j.b).t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, j.b.t);
  gl.uniform1i(u.uMode, j.mode); gl.uniform1f(u.uRa, j.a?.r ?? 0); gl.uniform1f(u.uRb, j.b.r); gl.uniform1f(u.uBox, w / h); gl.uniform1f(u.uP, j.p); gl.uniform1f(u.uT, j.t); gl.uniform1f(u.uV, j.v ?? 0); gl.uniform1f(u.uDim, j.dim ?? 0);
  const f = new Float32Array(16); j.rips.forEach((r, i) => f.set([r.x, r.y, r.a, r.s], i * 4)); gl.uniform4fv(u.uRip, f);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  j.g.clearRect(0, 0, w, h); j.g.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
}
function finish(j) { if (!jobs.delete(j)) return; if (!j.keep) j.cv.remove(); j.done?.(); }
function loop(now) {
  raf = 0; const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
  for (const j of [...jobs]) {
    if (!R || !j.cv.isConnected) { finish(j); continue; }
    j.t += dt * (j.pace ?? 1); j.rips.forEach((r) => { r.a += dt; }); j.rips = j.rips.filter((r) => r.a < 1.9);
    const go = j.step(dt, now); if (!R) break; paint(j); if (!go) finish(j);
  }
  if (jobs.size) raf = requestAnimationFrame(loop); else last = 0;
}
function add(j) { jobs.add(j); raf ||= requestAnimationFrame(loop); }
function layer(box, ref, cap = 1.5) {
  const cv = document.createElement('canvas'); cv.className = 'wet'; cv.setAttribute('aria-hidden', 'true');
  const d = Math.min(devicePixelRatio, cap); cv.width = Math.round(box.clientWidth * d); cv.height = Math.round(box.clientHeight * d);
  if (ref) ref.after(cv); else box.append(cv);
  return { cv, g: cv.getContext('2d') };
}
const pic = (ph) => { const i = ph?.querySelector('img:not([hidden])'); return i?.getAttribute('src') ? i : null; };
const curve = (x) => (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);

export async function rise(ph, { from = null, time = 1.4, dir = 1, onEnd } = {}) {
  const img = pic(ph);
  if (arriving || !wet() || !img || !renderer()) { onEnd?.(); return false; }
  if (dir > 0) ph.classList.add('rising'); ph.classList.toggle('over', Boolean(from));
  const end = () => { ph.classList.remove('rising'); onEnd?.(); };
  try {
    const src = pic(from);
    const [b, from2] = await Promise.race([Promise.all([tex(img), src ? tex(src) : null]), new Promise((_, no) => { setTimeout(no, 2500, 'late'); })]);
    if (!ph.isConnected || !ph.clientWidth) { end(); return false; }
    [...jobs].filter((o) => o.cv.parentElement === ph).forEach(finish);
    const j = { ...layer(ph, img), mode: 0, a: from2 ?? (src ? null : b), dim: src ? 0 : 1, b, p: dir > 0 ? 0 : 1, t: Math.random() * 9, rips: [], dir, x: dir > 0 ? 0 : 1, done: end };
    j.step = (dt) => { j.x = Math.min(1, Math.max(0, j.x + dt / time * j.dir)); j.p = curve(j.x); return j.dir > 0 ? j.x < 1 : j.x > 0; };
    ph.classList.add('rising'); paint(j); add(j); return j;
  } catch { end(); return false; }
}
export const ready = (ph) => { const i = pic(ph); if (!i || !wet() || !renderer()) return; i.loading = 'eager'; tex(i).catch(() => {}); };
export const stop = (j) => { if (j) finish(j); };

export function ripples(root, sel) {
  const live = new WeakMap(); let lx = 0, ly = 0;
  const hit = async (e, force) => {
    if (e.pointerType !== 'mouse' || !wet()) return;
    const ph = e.target.closest?.(sel); const img = pic(ph);
    if (!img || ph.classList.contains('rising') || ph.classList.contains('bending')) return;
    if (!force && Math.hypot(e.clientX - lx, e.clientY - ly) < 70) return;
    lx = e.clientX; ly = e.clientY;
    const r = ph.getBoundingClientRect(); const rip = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, a: 0, s: force ? 1 : .6 };
    let j = live.get(ph);
    if (j && jobs.has(j)) { j.rips.push(rip); if (j.rips.length > 4) j.rips.shift(); return; }
    if (!renderer() || !img.complete) return;
    const b = await tex(img).catch(() => null); if (!b || (live.get(ph) && jobs.has(live.get(ph)))) return;
    j = { ...layer(ph, img, 2), mode: 1, b, p: 1, t: 0, v: 0, rips: [rip], step: () => j.rips.length > 0 }; live.set(ph, j); add(j);
  };
  root.addEventListener('pointerover', (e) => { const ph = e.target.closest?.(sel); if (ph && !ph.contains(e.relatedTarget)) hit(e, true); }, { passive: true });
  root.addEventListener('pointermove', (e) => hit(e, false), { passive: true });
}

export function bend(rail) {
  let v = 0, x = rail.scrollLeft, target = 0; const held = new Map(); const seen = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }), { root: rail });
  rail.querySelectorAll('.ph').forEach((p) => io.observe(p));
  let tick = 0;
  const run = () => { v += (target - v) * .16; target *= .86; if (Math.abs(v) < .004 && Math.abs(target) < .004) { v = 0; tick = 0; return; } tick = requestAnimationFrame(run); };
  rail.addEventListener('scroll', () => {
    const nx = rail.scrollLeft, d = nx - x; x = nx;
    if (!wet()) return;
    target = Math.max(-1, Math.min(1, target + d / 130)); tick ||= requestAnimationFrame(run);
    seen.forEach(async (ph) => {
      const img = pic(ph);
      if (!img || !img.complete || held.has(ph) || ph.classList.contains('rising') || !renderer()) return;
      held.set(ph, 1);
      const end = () => { held.delete(ph); ph.classList.remove('bending'); };
      const b = await tex(img).catch(() => null); if (!b || ph.classList.contains('rising')) { end(); return; }
      const j = { ...layer(ph, img), mode: 1, b, p: 1, t: 0, v: 0, rips: [], done: end, step: () => { j.v = v; return tick !== 0; } }; paint(j); ph.classList.add('bending'); add(j);
    });
  }, { passive: true });
}

export async function mirror(name) {
  if (!glOk || !renderer()) return;
  const box = name.parentElement; const cv = document.createElement('canvas'); cv.className = 'ft-mirror'; cv.setAttribute('aria-hidden', 'true');
  await document.fonts.load(`900 100px ${getComputedStyle(name).fontFamily}`, name.textContent).catch(() => {});
  const j = { cv, g: cv.getContext('2d'), keep: true, mode: 2, p: 1, t: 3, rips: [], pace: 1 };
  let on = false, awake = 0;
  const build = () => {
    if (!R) return;
    const fs = parseFloat(getComputedStyle(name).fontSize), W = name.clientWidth, d = Math.min(devicePixelRatio, 2);
    const c = document.createElement('canvas'), g = c.getContext('2d'); const font = `900 ${fs}px ${getComputedStyle(name).fontFamily}`;
    g.font = font; const m = g.measureText(name.textContent); const A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent;
    const foot = (fs - (A + D)) / 2 + A + m.actualBoundingBoxDescent;
    const H = Math.round(fs * .82); cv.style.height = `${H}px`; cv.style.marginTop = `${foot - fs + fs * .015}px`;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.width = cv.width; c.height = cv.height;
    g.scale(d, -d * .9); g.font = font; g.fillStyle = '#fff'; g.fillText(name.textContent, 0, -m.actualBoundingBoxDescent);
    const { gl } = R; if (j.b) gl.deleteTexture(j.b.t); gl.activeTexture(gl.TEXTURE2); j.b = { t: texture(gl, c), r: 1 };
    paint(j);
  };
  box.append(cv); build();
  j.step = (dt, now) => { const idle = now - awake > 4500; j.pace += ((idle ? 0 : 1) - j.pace) * dt * 1.6; return on && !reduced.matches && !(idle && j.pace < .02 && !j.rips.length); };
  const kick = () => { awake = performance.now(); if (on && R && wet() && !jobs.has(j)) add(j); };
  new ResizeObserver(build).observe(name);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) kick(); }).observe(box);
  addEventListener('scroll', kick, { passive: true });
  let lx = 0;
  const rip = (e) => { if (!wet() || (e.type === 'pointermove' && (e.pointerType !== 'mouse' || Math.abs(e.clientX - lx) < 60))) return; lx = e.clientX;
    const r = cv.getBoundingClientRect(); j.rips.push({ x: (e.clientX - r.left) / r.width, y: Math.max(0, (e.clientY - r.top) / r.height), a: 0, s: 1 }); if (j.rips.length > 4) j.rips.shift(); kick(); };
  box.addEventListener('pointermove', rip, { passive: true }); box.addEventListener('pointerdown', rip, { passive: true });
}
