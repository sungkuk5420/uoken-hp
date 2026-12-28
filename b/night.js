export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const glOk = (() => {
  if (navigator.connection?.saveData) return false;
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
})();

const HARBOR = {
  ratio: 1.6,
  water: [[[0, .405], [.1, .41], [.25, .43], [.4, .455], [.55, .485], [.66, .515], [.705, .545], [.722, .568], [.7, .574], [.6, .586], [.585, .56], [.478, .562], [.474, .59], [.408, .596], [.4, .606], [.3, .618], [.25, .625], [.2, .655], [.12, .675], [.065, .69], [.035, .712], [.2, .714], [.58, .714], [.6, .738], [.64, .765], [.68, .795], [.735, .832], [.82, .84], [.9, .855], [.94, .875], [1, .875], [1, 1], [0, 1]],
    [[.28, .66], [.4, .652], [.57, .647], [.57, .663], [.33, .666], [.28, .667]]],
  town: [[[0, .2], [.3, .17], [.7, .19], [1, .2], [1, .455], [.74, .445], [.62, .42], [.4, .375], [0, .335]]],
  lit: [[[.245, .676], [.33, .676], [.33, .668], [.555, .668], [.575, .62], [.63, .62], [.63, .7], [.76, .7], [.76, .64], [.725, .63], [.72, .585], [.65, .585], [.6, .6], [.585, .58], [.48, .58], [.41, .61], [.41, .635], [.58, .64], [.58, .71], [.245, .708]]],
  mirror: .713,
  lights: [[.255, .692, .5, 0, .714], [.3, .692, .5, 0, .714], [.345, .692, .7, 0, .714], [.382, .692, .7, 0, .714], [.42, .692, .7, 1, .714], [.458, .692, .7, 0, .714], [.496, .692, .7, 0, .714], [.535, .692, .7, 0, .714], [.6, .65, .8, 1, .72], [.665, .605, 1.5, 2, .72], [.7, .605, 1.2, 2, 0], [.725, .665, .8, 0, 0], [.565, .6, .7, 1, 0], [.45, .62, .6, 0, .655], [.22, .682, .4, 1, .714], [.084, .664, .9, 1, .714], [.038, .698, .5, 3, .714], [.83, .54, .7, 0, 0]],
};
const SCENES = {
  hero: { ...HARBOR, view: [.5, .5, 1], sm: [.6, .5, 1] },
  quay: { ...HARBOR, view: [.42, .66, 1.5], sm: [.56, .8, 1.35] },
  gate: {
    ratio: 1280 / 853,
    water: [[[.3, .97], [.34, .925], [.5, .872], [.74, .872], [.735, 1], [.22, 1], [.24, .955]]],
    lit: [[[.1, .3], [.28, .3], [.28, .4], [.13, .4]], [[.63, .15], [.87, .15], [.87, .32], [.63, .28]], [[.27, .3], [.63, .22], [.63, .27], [.27, .36]], [[.14, .38], [.235, .38], [.22, .86], [.125, .86]], [[.72, .26], [.81, .26], [.85, .86], [.745, .86]]],
    town: [], mirror: .872, view: [.5, .42, 1], sm: [.22, .5, 1],
    lights: [[.34, .835, .5, 0, .9], [.4, .845, .5, 0, .88], [.06, .82, .7, 0, 0], [.605, .855, .5, 3, .874], [.89, .8, .8, 0, 0]],
  },
  arch: {
    ratio: 1100 / 650, water: [], town: [], mirror: 1, wall: .8, view: [.5, .5, 1], sm: [.5, .5, 1],
    lit: [[[.06, .65], [.12, .375], [.26, .163], [.5, .063], [.7, .125], [.88, .313], [.99, .563], [.99, .775], [.05, .863]], [[.36, .885], [.84, .85], [.84, 1], [.36, 1]]],
    lights: [[.57, .973, .8, 1, 0], [.73, .945, .8, 1, 0], [.877, .932, .7, 3, 0], [.25, .907, .35, 0, 0], [.39, .9, .35, 0, 0], [.5, .888, .35, 0, 0], [.64, .875, .35, 0, 0], [.79, .863, .35, 0, 0]],
  },
  roof: {
    ratio: 16 / 9, water: [[[.472, .536], [.531, .536], [.534, .562], [.55, .58], [.6, .585], [.44, .578], [.462, .558]], [[.86, .595], [1, .598], [1, .622]]],
    town: [], lit: [[[.224, .385], [.38, .43], [.38, .565], [.224, .6]], [[.455, .44], [.478, .44], [.474, .535], [.456, .535]], [[.523, .44], [.546, .44], [.543, .535], [.525, .535]]],
    mirror: .54, wall: 1.7, view: [.43, .47, 1.3], sm: [.44, .5, 1.75],
    lights: [[.466, .47, .9, 2, .552], [.535, .47, .9, 2, .552], [.466, .54, .8, 2, .552], [.536, .54, .8, 2, .552], [.501, .53, .5, 1, .54], [.39, .55, .6, 1, 0], [.424, .555, .4, 0, .57], [.635, .567, .35, 0, 0], [.7, .565, .4, 1, 0], [.765, .568, .35, 0, 0], [.83, .57, .35, 0, 0], [.92, .572, .4, 1, 0], [.97, .54, .5, 0, 0]],
  },
  port: {
    ratio: 1600 / 902,
    water: [[[0, .5], [.8, .47], [.82, .6], [.65, .66], [.635, .72], [.65, .8], [.72, .84], [.5, .93], [.33, .99], [.06, 1], [0, .92]]],
    dry: [[[.235, .7], [.27, .68], [.31, .69], [.45, .81], [.45, .905], [.36, .93], [.25, .77]], [[.08, .5], [.09, .45], [.6, .45], [.56, .488], [.43, .485]]],
    town: [], lit: [[[0, .335], [.1, .335], [.105, .312], [.168, .312], [.172, .345], [.21, .335], [.36, .34], [.41, .345], [.6, .365], [.72, .385], [.83, .37], [.83, .47], [0, .48]], [[.875, .24], [.965, .24], [.97, .34], [1, .35], [1, .66], [.82, .62], [.82, .48], [.87, .46]]],
    mirror: .495, wall: .5, view: [.5, .56, 1], sm: [.3, .5, 1],
    lights: [[.05, .425, 1, 0, .5], [.13, .425, 1, 0, .5], [.21, .425, 1, 1, .5], [.29, .425, 1, 0, .5], [.37, .425, 1, 0, .5], [.47, .42, 1, 0, .5], [.56, .42, 1, 1, .5], [.65, .42, 1, 0, .5], [.74, .42, 1, 0, .48], [.9, .27, 1.6, 1, .8], [.43, .345, .8, 0, 0], [.13, .33, .7, 1, 0]],
  },
  fuji: {
    ratio: 1600 / 1067,
    water: [[[0, .755], [1, .755], [1, 1], [0, 1]]], dry: [[[.08, .77], [.27, .77], [.27, .8], [.23, .812], [.085, .81]]],
    town: [[[0, .7], [.2, .685], [.28, .7], [.28, .752], [0, .752]], [[.56, .7], [.8, .68], [1, .69], [1, .752], [.56, .752]]], lit: [],
    mirror: .757, moon: 1, dots: 700, view: [.5, .42, 1], sm: [.5, .5, 1],
    lights: [[.12, .728, .6, 0, .757], [.21, .735, .6, 1, .757], [.6, .73, .6, 0, .757], [.68, .728, .6, 0, .757], [.79, .72, .9, 1, .757], [.86, .735, .5, 0, .757], [.94, .725, .6, 0, .757], [.185, .435, .5, 1, .8], [.45, .752, .4, 3, .757]],
  },
  cape: {
    ratio: 1.5,
    water: [[[0, .285], [1, .315], [1, .52], [.95, .55], [.9, .63], [.8, .66], [.76, .62], [.7, .55], [.6, .57], [.45, .56], [.34, .62], [.3, .67], [.17, .71], [.1, .77], [0, .73], [0, .63], [.12, .54], [.25, .48], [.5, .475], [.7, .465], [.86, .47], [.9, .455], [.8, .41], [.55, .4], [.33, .42], [.28, .38], [.12, .35], [0, .32]]],
    town: [[[0, .26], [.55, .27], [1, .29], [1, .312], [.5, .29], [0, .28]]], lit: [[[0, .5], [.08, .49], [.08, .54], [0, .56]]],
    mirror: .47, moon: 1, dots: 1500, view: [.5, .42, 1], sm: [.62, .4, 1],
    lights: [[.03, .515, .8, 0, 0], [.065, .51, .7, 0, 0], [.46, .455, .5, 0, .478], [.52, .45, .5, 0, .476], [.55, .45, .5, 1, .476], [.6, .455, .4, 0, .472], [.885, .455, .7, 1, .472]],
  },
};
const HUES = [[1, .68, .34], [1, .92, .78], [1, .47, .16], [1, .3, .2]];
const MAX = 18;

const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uTex,uMask;
uniform vec4 uView;
uniform float uR,uT,uNight,uLit,uMir,uMoon,uWall; uniform int uN;
uniform vec4 uL[${MAX}]; uniform vec4 uC[${MAX}];
uniform vec4 uRip[5];
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 h4(vec2 p){return vec4(h1(p),h1(p+17.1),h1(p+31.7),h1(p+57.9));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float sea(vec2 q,float far){
  vec2 s=vec2(26.,120.)*mix(1.,2.4,far);
  return ns(q*s+vec2(uT*.55,uT*.9))*.6+ns(q*s*2.3+vec2(-uT*.8,uT*1.1))*.4;
}
void main(){
  vec2 p=uView.xy+v*uView.zw, q=vec2(p.x*uR,p.y);
  float w=texture(uMask,p).r, far=1.-smoothstep(uMir-.25,1.,p.y);
  vec2 e=vec2(.0016,0.); float h=sea(q,far);
  vec2 n=vec2(sea(q+e.xy,far)-h,sea(q+e.yx,far)-h)/e.x*.016;
  for(int i=0;i<5;i++){ float a=uRip[i].z; if(uRip[i].w<=0.) continue;
    vec2 d=(q-uRip[i].xy)*vec2(1.,2.4); float l=length(d),x=l-a*.16;
    n+=d/max(l,.001)*sin(x*150.)*exp(-x*x*900.)*exp(-a*1.5)*uRip[i].w*2.2; }
  float amp=mix(.0055,.0016,far)*w;
  vec2 pd=p+n*amp*vec2(1./uR,1.6);
  vec3 day=texture(uTex,pd).rgb; day=(day-.5)*1.08+.5; day=clamp(mix(vec3(luma(day)),day,1.12),0.,1.);
  float l=luma(day);
  vec3 nt=mix(vec3(l),day,.62); nt=pow(nt,vec3(1.35))*vec3(.17,.27,.42)+vec3(.006,.014,.024);
  nt=mix(nt,nt*vec3(.62,.78,.92)+vec3(.002,.008,.016),w);
  nt+=vec3(.42,.52,.64)*smoothstep(.66,.95,l)*uMoon*(1.-w);
  vec3 c=mix(day,nt,uNight);
  if(uLit>0.||uNight>0.){
    vec3 lite=vec3(0.);
    float b=texture(uMask,p).b*smoothstep(-.14,.03,day.r-day.b), up=smoothstep(.1,.5,uLit);
    lite+=pow(day,vec3(1.7))*vec3(1.,.6,.3)*b*.95*uWall*up;
    float hz=textureLod(uMask,p,4.).g; lite+=vec3(1.,.55,.24)*hz*smoothstep(.12,.5,luma(textureLod(uTex,p,4.5).rgb))*.16*smoothstep(.1,.9,uLit)*(1.-w);
    for(int i=0;i<uN;i++){ vec4 L=uL[i]; vec2 d=q-vec2(L.x*uR,L.y); float s=L.z*.0042,t=float(i)*.022+.12;
      float on=smoothstep(t,t+.07,uLit), r2=dot(d,d); vec3 hue=uC[i].rgb;
      lite+=hue*on*(exp(-r2/(s*s*.55))*1.5+exp(-sqrt(r2)/(s*4.6))*.42*(1.-w*.55));
      float y=p.y-uC[i].w; if(uC[i].w>0.&&y>-.004){
        float x=d.x+n.x*(.006+y*.05), sg=s*1.1+y*.045;
        float br=.35+.9*smoothstep(.42,.72,h);
        lite+=hue*on*w*exp(-x*x/(sg*sg))*exp(-max(y,0.)*(6.2/(.6+L.z*.5)))*br*(.62+L.z*.22); } }
    float my=p.y-uMir; if(my>0.){ vec2 m=vec2(pd.x+n.x*.004,uMir-my*.8+n.y*.004);
      lite+=pow(texture(uTex,m).rgb,vec3(1.4))*vec3(1.,.66,.4)*textureLod(uMask,m,2.).b*w*.4*up*exp(-my*9.)*(.5+h*.7); }
    lite+=vec3(.36,.52,.66)*smoothstep(.7,1.,h)*w*.16*uNight;
    c+=lite;
  }
  c=mix(c,1.-exp(-c*1.35),step(.001,uNight)*uNight);
  c+=(h1(gl_FragCoord.xy+fract(uT))-.5)/200.;
  o=vec4(c,1.);
}`;

const DOT_V = `#version 300 es
in vec2 a; in vec3 b; uniform vec4 uView; uniform float uLit,uK; out vec3 c;
void main(){ vec2 g=(a-uView.xy)/uView.zw; gl_Position=vec4(g.x*2.-1.,1.-g.y*2.,0.,1.);
  float on=smoothstep(b.z,b.z+.04,uLit); gl_PointSize=max(3.,uK*(3.4+b.x*10.));
  vec3 h=b.y>.93?vec3(.78,.88,1.):b.y>.7?vec3(1.,.9,.74):mix(vec3(1.,.5,.18),vec3(1.,.74,.42),b.y/.7);
  c=h*on*(.5+b.x*.8); }`;
const DOT_F = `#version 300 es
precision mediump float; in vec3 c; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2.; o=vec4(c*(exp(-d*d*22.)*1.2+max(0.,1.-d)*max(0.,1.-d)*.2),0.); }`;
function dots(img, mask, n) {
  const w = 1000, h = Math.round(w * img.height / img.width); const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(mask, 0, 0, w, h); const m = g.getImageData(0, 0, w, h).data; g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
  const lum = (i) => (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; const list = [];
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let t = 0; t < n * 60 && list.length < n * 5; t++) {
    const x = 2 + rnd() * (w - 4), y = 4 + rnd() * (h - 8), i = (Math.floor(y) * w + Math.floor(x)) * 4;
    if (m[i + 1] < 90) continue;
    const l = lum(i), near = (lum(i - 8) + lum(i + 8) + lum(i - w * 16) + lum(i + w * 16)) / 4;
    const knot = .5 + .5 * Math.sin(x * .031 + Math.sin(y * .05) * 2.2) * Math.sin(y * .07 + Math.sin(x * .017) * 3);
    if (rnd() > (.12 + knot * knot * 1.5) * (Math.max(0, l - .24) * 1.1 + Math.max(0, l - near) * 2.4)) continue;
    list.push(x / w, y / h, rnd() ** 5, rnd(), rnd() * .55 + Math.abs(x / w - .62) * .55);
  }
  return new Float32Array(list);
}

export function program(gl, frag, vert = VERT) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh);
  }
  gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n') || 'link');
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
export function quad(gl) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
export function texture(gl, src) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  return t;
}
export async function bitmap(img, max = innerWidth < 768 ? 1280 : 2000) {
  await img.decode();
  const w = Math.min(img.naturalWidth, max);
  return createImageBitmap(img, { resizeWidth: w, resizeHeight: Math.round(w * img.naturalHeight / img.naturalWidth), resizeQuality: 'high' });
}

function maskOf(sc, ratio) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 / ratio);
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  const draw = (polys = [], color, op) => { g.globalCompositeOperation = op; g.fillStyle = color; g.filter = 'blur(1.5px)';
    polys.forEach((pts) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x * c.width, y * c.height)); g.fill(); }); };
  draw(sc.water, '#f00', 'lighter'); draw(sc.dry, '#0ff', 'multiply'); draw(sc.town, '#0f0', 'lighter'); draw(sc.lit, '#00f', 'lighter');
  return c;
}

function viewOf(sc, w, h, ratio) {
  const [fx, fy, z] = w < 768 ? sc.sm : sc.view; const box = w / h;
  const vw = (box > ratio ? 1 : box / ratio) / z, vh = (box > ratio ? ratio / box : 1) / z;
  const at = (f, s) => Math.min(1 - s, Math.max(0, f - s / 2));
  return [at(fx, vw), at(fy, vh), vw, vh];
}

export async function mountNight(host, name, { day = false } = {}) {
  if (!glOk) return;
  const img = host.querySelector('img'); const sc = SCENES[name];
  const cv = document.createElement('canvas'); cv.className = `${img.className} night`; cv.setAttribute('aria-hidden', 'true');
  let raf = 0;
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight, r = img.naturalWidth ? img.naturalWidth / img.naturalHeight : sc.ratio; if (day || !w || !h || !r) return;
    const [x, y, vw, vh] = viewOf(sc, w, h, r);
    Object.assign(img.style, { position: 'absolute', maxWidth: 'none', objectFit: 'fill', width: `${w / vw}px`, height: `${h / vh}px`, left: `${-x * w / vw}px`, top: `${-y * h / vh}px` });
  };
  fit();
  const early = new ResizeObserver(fit); early.observe(host);
  try {
    const bmp = await bitmap(img);
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    const ratio = bmp.width / bmp.height; const { p, u } = program(gl, FRAG); const mask = maskOf(sc, ratio);
    gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE1); texture(gl, mask); gl.activeTexture(gl.TEXTURE0); texture(gl, bmp);
    const pts = sc.town.length ? dots(bmp, mask, sc.dots ?? 4000) : []; bmp.close();
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uMask, 1); gl.uniform1f(u.uR, ratio); gl.uniform1f(u.uMir, sc.mirror); gl.uniform1f(u.uMoon, sc.moon ?? 0); gl.uniform1f(u.uWall, sc.wall ?? 1); gl.uniform1i(u.uN, sc.lights.length);
    gl.uniform4fv(u.uL, sc.lights.flatMap(([x, y, s]) => [x, y, s, 0])); gl.uniform4fv(u.uC, sc.lights.flatMap(([, , , k, y]) => [...HUES[k], y]));
    const full = gl.createVertexArray(), spots = gl.createVertexArray();
    gl.bindVertexArray(full); quad(gl);
    const D = pts.length ? program(gl, DOT_F, DOT_V) : null;
    if (D) { gl.bindVertexArray(spots); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8); gl.blendFunc(gl.ONE, gl.ONE); }
    gl.useProgram(p);
    let view = [0, 0, 1, 1]; let scale = 1;
    const size = () => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio, w < 768 ? 2 : 1.5) * scale;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height);
      view = viewOf(sc, w, h, ratio); fit();
    };
    let seen = !day; if (day) try { seen = sessionStorage.getItem('b-night') === '1'; sessionStorage.setItem('b-night', '1'); } catch {   }
    let clock = reduced.matches ? 99 : seen ? 2.6 : 0, t = 7, speed = 1, last = 0, awake = performance.now(), slow = 0, on = false, lost = false;
    const still = !sc.water.length;
    let rips = [];
    const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const draw = () => {
      const lit = Math.min(1.2, Math.max(0, (clock - 1.5) / 4.2));
      gl.useProgram(p); gl.bindVertexArray(full); gl.disable(gl.BLEND);
      gl.uniform4fv(u.uView, view); gl.uniform1f(u.uT, t); gl.uniform1f(u.uNight, ease((clock - .3) / 2.6)); gl.uniform1f(u.uLit, lit);
      const f = new Float32Array(20); rips.forEach((r, i) => f.set([r.x, r.y, r.a, r.s], i * 4)); gl.uniform4fv(u.uRip, f);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!D || !lit) return;
      gl.useProgram(D.p); gl.bindVertexArray(spots); gl.enable(gl.BLEND); gl.uniform4fv(D.u.uView, view); gl.uniform1f(D.u.uLit, lit);
      gl.uniform1f(D.u.uK, cv.height / view[3] / 1000 * 1.15); gl.drawArrays(gl.POINTS, 0, pts.length / 5);
    };
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(.05, (now - last) / 1000 || .016);
      if (last && now - last > 30 && now - last < 200) { if (++slow > 24 && scale > .5) { scale *= .72; slow = 0; size(); } }
      last = now;
      const idle = clock > 6.6 && (still || now - awake > 5000);
      speed += ((idle ? 0 : 1) - speed) * dt * (idle ? 1.4 : 5);
      clock += dt; if (!still) t += dt * speed; rips.forEach((r) => { r.a += dt; }); rips = rips.filter((r) => r.a < 3);
      draw();
      if (on && !(idle && (still || speed < .02) && !rips.length)) raf = requestAnimationFrame(frame); else last = 0;
    };
    const kick = () => { awake = performance.now(); if (on && !(still && clock > 6.6) && !raf && !reduced.matches) raf = requestAnimationFrame(frame); };
    size(); draw(); early.disconnect();
    img.after(cv); host.classList.add('is-night');
    new ResizeObserver(() => { size(); draw(); }).observe(host);
    new IntersectionObserver(([e]) => { on = e.isIntersecting && !lost; if (on) kick(); }).observe(host);
    reduced.addEventListener('change', () => { if (reduced.matches) { cancelAnimationFrame(raf); raf = 0; clock = 99; draw(); } else kick(); });
    addEventListener('scroll', kick, { passive: true });
    const area = host.parentElement; let lx = 0, ly = 0, lt = 0;
    const ripple = (e, s) => {
      if (reduced.matches || still) return;
      const b = host.getBoundingClientRect(); const now = performance.now();
      if (s < 1 && (Math.hypot(e.clientX - lx, e.clientY - ly) < 36 || now - lt < 110)) { kick(); return; }
      lx = e.clientX; ly = e.clientY; lt = now;
      rips.push({ x: (view[0] + (e.clientX - b.left) / b.width * view[2]) * ratio, y: view[1] + (e.clientY - b.top) / b.height * view[3], a: 0, s });
      if (rips.length > 5) rips.shift(); kick();
    };
    area.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') ripple(e, .55); }, { passive: true });
    area.addEventListener('pointerdown', (e) => ripple(e, 1), { passive: true });
    cv.addEventListener('webglcontextlost', () => { lost = true; on = false; cancelAnimationFrame(raf); cv.remove(); host.classList.remove('is-night'); host.classList.add('plain'); });
  } catch (e) { console.warn(e); cancelAnimationFrame(raf); cv.remove(); host.classList.remove('is-night'); host.classList.add('plain'); early.disconnect();
    for (const k of ['position', 'maxWidth', 'objectFit', 'width', 'height', 'left', 'top']) img.style[k] = '';
  }
}
