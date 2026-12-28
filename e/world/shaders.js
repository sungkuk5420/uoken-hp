export const COMMON = `
uniform vec3 S0, S1, S2, S3, uSun, uSunC; uniform float uT;
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.28 + noise(p * 4.3 + 3.1) * 0.17; }
vec3 sky(float y) { y = max(y, 0.0); return mix(mix(mix(S0, S1, smoothstep(0.0, 0.10, y)), S2, smoothstep(0.08, 0.34, y)), S3, smoothstep(0.30, 0.85, y)); }
vec3 paper(vec3 c) { return c + (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.028; }
`;

const GRAIN = COMMON.slice(COMMON.indexOf('float hash'), COMMON.indexOf('vec3 sky'));
export function grain(mat, uniforms, body, glow = '') {
  mat.customProgramCacheKey = () => body + glow;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xyz; vWn = mat3(modelMatrix) * normal;');
    const decl = Object.entries(uniforms).map(([k, u]) => (Array.isArray(u.value) ? `uniform ${typeof u.value[0] === 'number' ? 'float' : 'vec4'} ${k}[${u.value.length}];` : `uniform float ${k};`)).join('');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp, vWn; ${decl}${GRAIN}`).replace('#include <color_fragment>', `#include <color_fragment>\n${body}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow}`);
  };
  return mat;
}
export const STONE = `
  float side = 1.0 - smoothstep(0.3, 0.7, abs(vWn.y)); vec2 tile = floor(vWp.xz / 2.4);
  float near = 9.0; for (int i = 0; i < uFoot.length(); i++) { vec2 q = max(max(uFoot[i].xy - vWp.xz, vWp.xz - uFoot[i].zw), 0.0); near = min(near, length(q)); }
  float top = (0.90 + 0.16 * hash(tile + 3.0)) * (0.93 + 0.14 * noise(vWp.xz * 1.7)) * mix(0.58, 1.0, smoothstep(0.0, 2.4, near));
  float wet = mix(0.34, 0.70, smoothstep(0.1, 1.5, vWp.y)) * (0.88 + 0.24 * noise(vec2(dot(vWp.xz, vec2(1.0)) * 0.9, vWp.y * 5.0)));
  diffuseColor.rgb *= mix(top, wet, side); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.80, 0.93, 0.98), side);`;
export const CONCRETE = `
  float along = vWp.x + vWp.z * 0.7, streak = noise(vec2(along * 3.1, vWp.y * 0.10)) * 0.6 + noise(vec2(along * 9.0, vWp.y * 0.22)) * 0.4;
  diffuseColor.rgb *= (0.80 + 0.30 * noise(vec2(along * 0.6, vWp.y * 0.35))) * (1.0 - 0.15 * smoothstep(0.48, 0.80, streak)) * (0.96 + 0.08 * noise(vec2(along, vWp.y) * 14.0)) * (1.0 - 0.14 * step(0.965, fract(vWp.y / 3.8)));
  diffuseColor.rgb = mix(vec3(0.20, 0.31, 0.35), diffuseColor.rgb, smoothstep(0.4, 4.6, vWp.y + noise(vec2(along * 1.4, 1.0)) * 1.6));`;

export function market(mat, uniforms, shopCount) {
  mat.customProgramCacheKey = () => 'market';
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mark; varying vec4 vMark; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMark = mark; vWp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vMark; varying vec3 vWp; uniform vec3 S0, S1, S2; uniform float uLamp, uQuiet, uOnShop[${shopCount + 1}]; ${GRAIN}
      float seam(float v, float w) { float f = fwidth(v) + 1e-4; return (1.0 - smoothstep(w, w + f, abs(fract(v - 0.5) - 0.5))) * (1.0 - smoothstep(0.25, 0.6, f)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 m = vMark.xy; float kind = floor(vMark.z + 0.5); vec3 c = diffuseColor.rgb;
      c = mix(vec3(dot(c, vec3(0.30, 0.59, 0.11))), c, 1.10);
      if (kind < 1.5) { if (kind > 0.5) c *= 0.93 + 0.10 * noise(m * 1.3) + 0.06 * noise(m * vec2(7.0, 5.0)); }
      else if (kind < 2.5) { vec2 t = m / 0.3; c *= (0.93 + 0.13 * hash(floor(t + 0.5) + 2.0) * (1.0 - smoothstep(0.3, 0.9, fwidth(t.x) + fwidth(t.y)))) * (1.0 - 0.26 * max(seam(t.x, 0.035), seam(t.y, 0.035))); }
      else if (kind < 3.5) c *= 0.84 + 0.26 * noise(vec2(m.x * 1.1, m.y * 13.0)) + 0.05 * noise(m * 9.0);
      else if (kind < 4.5) c *= 0.91 + 0.13 * noise(m * 0.7) + 0.05 * noise(m * 6.0);
      else if (kind < 5.5) c *= 0.93 + 0.13 * noise(vec2(m.x * 1.7, m.y * 9.0));
      else if (kind < 6.5) c = mix(c * 0.62, mix(S1, S2, 0.55) * 0.80, 0.42 + 0.22 * noise(vec2(m.x * 0.8 + m.y * 0.9, 3.0)));
      c *= mix(0.86, 1.03, smoothstep(0.0, 3.2, vWp.y));
      diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vMark.w > 0.5) { float on = uOnShop[int(vMark.w + 0.5)]; totalEmissiveRadiance += (kind > 6.5 ? vec3(0.96, 0.66, 0.34) : vec3(0.98, 0.76, 0.46)) * on * smoothstep(0.12, 0.8, uLamp) * (0.78 + 0.22 * noise(vMark.xy * vec2(2.3, 0.9))) * (kind > 6.5 ? 0.82 : 0.74); }`)
      .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, S1 * 0.62 + vec3(0.10), uQuiet * 0.72);
      #include <opaque_fragment>`);
  };
  return mat;
}

const WORLD = `varying vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;

export const DOME_V = `varying vec3 vD; void main() { vD = position; vec4 p = viewMatrix * vec4(cameraPosition + position, 1.0); gl_Position = projectionMatrix * p; }`;
export const DOME_F = COMMON + `
uniform float uStars; varying vec3 vD;
void main() {
  vec3 d = normalize(vD); float e = d.y; vec4 o = vec4(0.0);
  float a = atan(d.x, -d.z);
  float ang = acos(clamp(dot(d, normalize(uSun)), -1.0, 1.0));
  float low = 1.0 - smoothstep(0.18, 0.34, uSun.y);
  float halo = exp(-ang * 5.5) * 0.55 * low, disc = (1.0 - smoothstep(0.0345, 0.0375, ang)) * low;
  o = vec4(uSunC * halo, halo);
  o = mix(o, vec4(mix(vec3(0.95, 0.30, 0.13), vec3(1.0, 0.62, 0.30), smoothstep(-0.036, 0.036, d.y - uSun.y)), 1.0), disc * mix(0.62, 0.96, smoothstep(-0.036, 0.02, d.y - uSun.y)));
  vec2 q = vec2(a * 2.3 + uT * 0.0035, e * 21.0);
  float w = fbm(q * vec2(1.0, 0.55) + 11.0);
  float n = fbm(vec2(q.x * 1.3 + w * 1.6, q.y + w * 1.1));
  float band = smoothstep(0.015, 0.07, e) * (1.0 - smoothstep(0.26, 0.44, e));
  float c = smoothstep(0.54, 0.70, n) * band;
  vec3 cc = mix(mix(S0, S1, 0.35), mix(S1, vec3(1.0), 0.55), smoothstep(0.54, 0.80, n));
  cc = mix(cc, S2 * 0.9, uStars * 0.75);
  o = mix(o, vec4(cc, 1.0), c * 0.27);
  if (uStars > 0.01) { vec2 g = vec2(a, e) * 95.0, id = floor(g); float h = hash(id);
    float s = step(0.965, h) * (1.0 - smoothstep(0.03, 0.10 + 0.08 * fract(h * 91.0), length(fract(g) - 0.5 - (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5) * 0.6)));
    o = mix(o, vec4(1.0, 0.94, 0.82, 1.0), s * uStars * smoothstep(0.12, 0.35, e) * (1.0 - c)); }
  gl_FragColor = vec4(o.rgb, o.a);
}`;

export const RIDGE_V = `varying vec3 vL; void main() { vL = position; vec4 p = viewMatrix * vec4(position.x + cameraPosition.x, position.y, position.z + cameraPosition.z, 1.0); gl_Position = projectionMatrix * p; }`;
export const RIDGE_F = COMMON + `
uniform vec3 uRidge; uniform float uR; varying vec3 vL;
float edge(float d, float w) { return smoothstep(-w, w, d); }
void main() {
  float a = atan(vL.x, -vL.z), y = vL.y / uR, w = fwidth(y) * 0.9 + 1e-5;
  vec4 o = vec4(0.0);
  float x = (a + 0.361) / 0.36, ax = abs(x);
  float peak = 0.188, prof = peak * (1.16 * exp(-ax * 2.55) - 0.155) ;
  prof = min(prof, peak * (0.905 + 0.010 * sin(x * 160.0) + 0.012 * noise(vec2(x * 90.0, 2.0))));
  prof += (noise(vec2(a * 60.0, 1.0)) - 0.5) * 0.0016;
  float inF = edge(prof - y, w) * step(ax, 1.0);
  float r = (peak - y) / peak;
  float rays = noise(vec2(x / max(r + 0.10, 0.05) * 9.0, 4.0)) * 0.7 + noise(vec2(x / max(r + 0.10, 0.05) * 26.0, 9.0)) * 0.3;
  float snow = smoothstep(0.0, 0.045, 0.30 + rays * 0.30 - r);
  float lit = smoothstep(-0.16, 0.12, x / max(r + 0.12, 0.05) * 0.35 + (rays - 0.5) * 0.55);
  vec3 body = mix(uRidge, S2, 0.42);
  body = mix(body, mix(S0, S1, 0.25), lit * 0.30);
  vec3 white = mix(mix(S2, vec3(1.0), 0.42), mix(S1, vec3(1.0), 0.55), lit);
  vec3 f = mix(body, white, snow);
  f = mix(f, mix(S1, S0, 0.35), smoothstep(0.52, 1.0, r) * 0.80);
  o = mix(o, vec4(f, 1.0), inF);
  float open = smoothstep(0.55, 1.05, abs(a + 1.72));
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float h = (0.062 - k * 0.016) * (0.45 + 0.95 * fbm(vec2(a * (2.6 + k * 2.3) + k * 17.0, k * 5.0))) + (noise(vec2(a * (90.0 + k * 130.0), k)) - 0.5) * (0.0012 + k * 0.0006);
    h *= mix(0.12, 1.0, open) * mix(0.36, 1.0, smoothstep(0.55, 1.1, abs(a - 1.6)));
    vec3 c = mix(uRidge, S1, 0.52 - k * 0.20);
    c = mix(c, mix(S1, S0, 0.5), (1.0 - smoothstep(0.0, h * 0.85 + 0.001, y)) * (0.62 - k * 0.14));
    o = mix(o, vec4(c, 1.0), edge(h - y, w));
  }
  if (o.a < 0.004) discard;
  gl_FragColor = vec4(paper(o.rgb / max(o.a, 0.001)) * o.a, o.a);
}`;

export const SEA_V = WORLD;
export const SEA_F = COMMON + `
uniform vec3 uDeep, uShallow; uniform sampler2D uMirror; uniform vec2 uRes; varying vec3 vP;
vec2 slope(vec2 p, float near) {
  vec2 g = vec2(0.0);
  g += vec2(0.9, 0.44) * cos(dot(p, vec2(0.9, 0.44)) * 0.16 + uT * 0.55) * 0.030;
  g += vec2(-0.5, 0.87) * cos(dot(p, vec2(-0.5, 0.87)) * 0.31 + uT * 0.80) * 0.034;
  vec2 q = p * 0.42 + vec2(uT * 0.16, -uT * 0.11); float e = 0.35, n0 = noise(q);
  g += vec2(noise(q + vec2(e, 0.0)) - n0, noise(q + vec2(0.0, e)) - n0) * 0.42;
  q = p * 1.35 + vec2(-uT * 0.30, uT * 0.22); n0 = noise(q);
  g += vec2(noise(q + vec2(e, 0.0)) - n0, noise(q + vec2(0.0, e)) - n0) * 0.20 * near;
  return g;
}
void main() {
  vec3 to = cameraPosition - vP; float dist = length(to); vec3 v = to / dist;
  float near = 1.0 - smoothstep(20.0, 170.0, dist), calm = 1.0 / (1.0 + dist * 0.0075);
  vec2 g = slope(vP.xz, near) * calm;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), r = reflect(-v, n);
  float f = mix(0.10, 1.0, pow(1.0 - max(dot(n, v), 0.0), 3.2));
  vec3 mirrorSky = sky(abs(r.y));
  vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1.0 - uv.y;
  float steep = smoothstep(0.12, 0.55, v.y);
  vec4 m = texture2D(uMirror, clamp(uv + vec2(g.x * 0.26, g.y * 0.42) * (1.0 - steep * 0.72), 0.002, 0.998));
  vec3 refl = mirrorSky * (1.0 - m.a) + m.rgb;
  float h = noise(vP.xz * 0.075 + uT * 0.05);
  vec3 body = mix(uDeep, uShallow, smoothstep(0.25, 0.95, h) * 0.55 + 0.05);
  vec3 c = mix(body, refl, clamp(f + m.a * 0.30, 0.0, 0.94));
  float s = noise(vP.xz * vec2(1.0, 1.1) + vec2(uT * 0.18, 0.0)) * 0.6 + noise(vP.xz * 2.9 - uT * 0.12) * 0.4;
  float stroke = smoothstep(0.665, 0.69, s) * (1.0 - smoothstep(18.0, 150.0, dist));
  c = mix(c, mix(uShallow, S1, 0.55), stroke * mix(0.17, 0.035, steep));
  float sp = max(dot(r, normalize(uSun)), 0.0);
  float road = pow(sp, 34.0) * 0.55 + smoothstep(0.35, 0.75, pow(sp, 260.0)) * 0.9;
  c = mix(c, mix(uSunC, vec3(1.0, 0.95, 0.80), 0.35), clamp(road * (1.0 - smoothstep(0.12, 0.42, uSun.y)), 0.0, 0.92));
  c = mix(c, mix(S0, S1, 0.25), smoothstep(350.0, 2300.0, dist) * 0.80);
  gl_FragColor = vec4(paper(c), 1.0);
}`;

export const FLOOR_V = `varying vec3 vL; varying vec3 vP; void main() { vL = position; vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
export const FLOOR_F = COMMON + `
uniform vec4 uBox; uniform float uOn, uHot, uKind, uQuiet; uniform vec3 uAmb; varying vec3 vL; varying vec3 vP;
float line(float v, float w) { float f = fwidth(v); return 1.0 - smoothstep(w, w + f * 1.4, abs(fract(v - 0.5) - 0.5)); }
void main() {
  vec2 d = min(vL.xz - uBox.xy, uBox.zw - vL.xz); float wall = min(d.x, d.y);
  float ao = mix(0.62, 1.0, smoothstep(0.0, 1.5, wall));
  vec3 base = uKind > 1.5 ? vec3(0.60, 0.60, 0.57) : vec3(0.86, 0.82, 0.74);
  vec3 c = base * (uAmb * 0.72 + uSunC * 0.22);
  if (uKind < 0.5) c = mix(c, mix(vec3(0.93, 0.68, 0.40), vec3(1.0, 0.86, 0.60), smoothstep(0.0, 2.6, wall)), uOn * 0.92);
  else if (uKind < 1.5) c = mix(c, vec3(0.80, 0.30, 0.17), max(uHot * 0.82, line((vL.x + vL.z) / 1.2, 0.05) * 0.35));
  c = mix(c, vec3(0.86, 0.36, 0.20), uHot * (uKind < 0.5 ? 0.72 : 0.0));
  c = mix(c * ao, S1 * 0.5 + uAmb * 0.28, uQuiet);
  gl_FragColor = vec4(paper(c), 1.0);
}`;

export const NOREN_V = `
attribute float slip; varying float vSlip; uniform float uT, uWind; uniform vec2 uSize; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying float vFold;
vec3 cloth(vec2 q) {
  float d = q.y / uSize.y, free = smoothstep(0.18, 0.62, d), ph = slip * 1.9 * free;
  float w = sin(q.x * 1.05 + uT * 0.95 + ph) * 0.17 + sin(q.x * 2.5 - uT * 1.25 + q.y * 0.55 + ph * 1.7) * 0.065 + sin(q.x * 6.3 + q.y * 0.25 + slip) * 0.022;
  float swing = (0.05 + 0.07 * sin(uT * 0.62 + slip * 1.3 * free)) * uWind;
  float a = swing;
  float z = w * uWind * smoothstep(0.0, 0.5, d);
  vec3 p = vec3(q.x, -q.y * cos(a), -q.y * sin(a));
  return p + vec3(0.0, sin(a), cos(a)) * z;
}
void main() {
  vUv = uv; vSlip = slip; vec2 q = vec2(position.x, -position.y * (1.0 + 0.014 * slip * smoothstep(0.2, 1.0, -position.y / uSize.y)));
  vec3 p = cloth(q), dx = cloth(q + vec2(0.05, 0.0)) - p, dy = cloth(q + vec2(0.0, 0.05)) - p;
  vec3 n = normalize(cross(dy, dx)) * -1.0; vFold = dx.z / 0.05;
  vN = normalize(mat3(modelMatrix) * n); vec4 wp = modelMatrix * vec4(p, 1.0); vP = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
export const NOREN_F = COMMON + `
uniform sampler2D uMap; uniform float uLoaded, uLamp; uniform vec3 uDye, uAmb; uniform vec2 uSize; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying float vFold, vSlip;
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (dot(n, v) < 0.0) n = -n;
  vec3 c = mix(uDye, texture2D(uMap, vUv).rgb, uLoaded);
  c = mix(vec3(dot(c, vec3(0.30, 0.59, 0.11))), c, 0.94);
  c = mix(c, c * vec3(0.86, 0.82, 0.75), smoothstep(0.45, 0.95, dot(c, vec3(0.333))));
  vec2 t = vUv * uSize * vec2(26.0, 26.0);
  float px = fwidth(t.x), weave = (sin(t.x * 6.2832) * sin(t.y * 6.2832)) * 0.045 * (1.0 - smoothstep(0.10, 0.28, px));
  float key = 0.5 + 0.5 * dot(n, normalize(vec3(0.75, 0.35, 0.55)));
  float shade = 0.70 + 0.36 * key - clamp(vFold, -0.5, 0.5) * 0.34;
  float fold = noise(vec2(vUv.x * uSize.x * 2.6, vUv.y * 0.8)) * 0.65 + noise(vec2(vUv.x * uSize.x * 7.5, vUv.y * 1.6)) * 0.35;
  shade *= 0.88 + 0.22 * fold; shade *= 0.90 + 0.10 * smoothstep(0.0, 0.05, vUv.y);
  shade *= 1.0 + 0.045 * vSlip * smoothstep(1.0, 0.7, vUv.y);
  float seam = abs(fract(vUv.x * 3.0 + 0.5) - 0.5) / 3.0 * uSize.x; shade *= mix(1.0, 0.80 + 0.20 * smoothstep(0.03, 0.09, seam), step(vUv.y, 0.78) * step(0.02, vUv.x) * step(vUv.x, 0.98));
  c *= shade + weave;
  c *= mix(vec3(1.0), uAmb * 0.55 + 0.55, 0.65);
  float back = pow(max(dot(-v, normalize(uSun)), 0.0), 7.0);
  c += uSunC * back * 0.07 * (0.6 + 0.4 * key);
  c *= mix(0.80, 1.0, smoothstep(1.0, 0.955, vUv.y));
  gl_FragColor = vec4(paper(c), 1.0);
}`;

export const GLOW_V = `attribute float size; uniform float uPx; varying float vS; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vS = size; gl_Position = projectionMatrix * p; gl_PointSize = clamp(size * uPx / -p.z, 2.0, 220.0); }`;
export const GLOW_F = `uniform float uLamp; varying float vS; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float g = exp(-d * d * 5.0) * 0.55 + (1.0 - smoothstep(0.02, 0.15, d)) * 0.55; g *= 1.0 - smoothstep(0.8, 1.0, d); float a = g * clamp(uLamp, 0.0, 1.1) * step(0.01, vS); gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * a, a * 0.35); }`;
