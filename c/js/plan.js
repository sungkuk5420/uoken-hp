// 평면도 SVG. 플로어 안내와 출점 안내가 함께 쓴다
import { facility, plan, tenant } from '../../data.js';
import { esc, findShop, live, placeText, wingName } from '../../shared.js';
import { words } from './ui.js';

// ─ 평면도: data.js 의 plan(m 단위)을 화면 폭에 맞춰 축척해 西館·本館 을 나란히 그린다 ─
// viewBox 의 1 이 화면의 1px 이라 스마트폰에서도 글자가 줄지 않는다
const PAD = 1; // 외벽 선이 잘리지 않을 만큼
const TOP = 28; // 건물 이름 줄
const MAX_W = 760;
const textW = (t, fs) => [...t].reduce((w, c) => w + (c.charCodeAt(0) < 0x2000 ? 0.56 : 1) * fs, 0);
// 글자를 낱말 사이에서 n 줄로 나눈다. 가장 긴 줄이 가장 짧아지는 곳을 고른다
function split(t, n) {
  if (n === 1) return [t];
  const ws = words(t);
  let best = [];
  let min = Infinity;
  const go = (from, left, lines) => {
    if (left === 1) {
      const all = [...lines, ws.slice(from).join('').trim()];
      if (all.some((l) => !l || l.endsWith('(') || l.startsWith(')'))) return;
      const w = Math.max(...all.map((l) => textW(l, 1)));
      if (w < min) { min = w; best = all; }
      return;
    }
    for (let i = from + 1; i <= ws.length - left + 1; i++) go(i, left - 1, [...lines, ws.slice(from, i).join('').trim()]);
  };
  go(0, n, []);
  return best;
}
// 칸 안에 들어가는 글자 배치를 고른다. 없으면 null(번호 표지로 대신한다)
function fit(name, sub, w, h, sizes = [15, 14, 13, 12, 11]) {
  const iw = w - 5;
  const ih = h - 3;
  const tries = [];
  for (const withSub of sub ? ['below', 'inline', 'none'] : ['none']) {
    for (const n of [1, 2, 3]) {
      for (const fs of sizes) tries.push({ withSub, n, fs });
    }
  }
  for (const { withSub, n, fs } of tries) {
    const text = withSub === 'inline' ? `${name} ${sub}` : name;
    if (withSub === 'inline' && n > 1) continue;
    const lines = split(text, n);
    if (!lines.length) continue;
    const subFs = Math.min(12, fs - 1);
    const blockH = lines.length * fs * 1.2 + (withSub === 'below' ? subFs * 1.3 + 2 : 0);
    const wide = Math.max(...lines.map((l) => textW(l, fs)), withSub === 'below' ? textW(sub, subFs) : 0);
    if (wide <= iw && blockH <= ih) return { lines, fs, sub: withSub === 'below' ? sub : '', subFs, blockH };
  }
  return null;
}
function labelSvg(L, cx, cy, cls = 'u-name') {
  const top = cy - L.blockH / 2 + L.fs * 0.95;
  const names = L.lines.map((l, k) => `<tspan x="${cx}" y="${(top + k * L.fs * 1.2).toFixed(1)}">${esc(l)}</tspan>`).join('');
  const sub = L.sub ? `<text class="u-sub" x="${cx}" y="${(top + (L.lines.length - 1) * L.fs * 1.2 + L.subFs * 1.3 + 2).toFixed(1)}" text-anchor="middle" style="font-size:${L.subFs}px">${esc(L.sub)}</text>` : '';
  return `<text class="${cls}" text-anchor="middle" style="font-size:${L.fs}px">${names}</text>${sub}`;
}

// 칸의 외곽선. ㄱ자 구획(part)은 조각을 하나의 선으로 이어 사이에 선이 생기지 않게 한다
// shortcut: 조각이 바로 아래(남쪽)에 붙은 모양만 그린다. 옆으로 붙는 구획이 생기면 고친다
function outline([[x, y, w, h], ...parts]) {
  const right = [`M${x} ${y}H${x + w}`];
  const left = [];
  for (const [px, py, pw, ph] of parts) {
    right.push(`V${py}H${px + pw}`);
    left.unshift(`H${px}V${py}`);
    h = py + ph - y;
  }
  return `${right.join('')}V${y + h}${left.join('')}H${x}Z`;
}

// 돌려주는 keys 는 칸이 작아 이름을 못 쓴 점포. only 는 그릴 건물 id 목록, still 은 누를 수 없는 그림
export function planSvg(f, d, width, { selId = '', only, still = false } = {}) {
  if (!width) return { svg: '', keys: [] }; // 페이지를 떠날 때 폭 0 으로 불리는 일이 있다
  const shown = facility.wings.filter((w) => !only || only.includes(w.id)).map((w) => ({ ...w, ...plan.wings[w.id] }));
  const left = Math.min(...shown.map((w) => w.offsetX));
  const wings = shown.map((w) => ({ ...w, offsetX: w.offsetX - left }));
  const W = Math.min(MAX_W, Math.floor(width));
  const S = (W - PAD * 2) / Math.max(...wings.map((w) => w.offsetX + w.w));
  // 좁은 화면에서는 세로만 늘려 얕은 구획에도 이름이 들어가고 손가락으로 누를 수 있게 한다
  const SY = S * (S < 12.3 ? 1.45 : 1);
  const H = Math.ceil(Math.max(...wings.map((w) => w.d)) * SY + TOP + PAD * 2);
  const press = still ? '' : 'tabindex="0" role="button"';
  const keys = []; // 칸이 작아 이름을 못 쓴 점포 → 번호 표지와 아래 목록

  const body = wings.map((w) => {
    const px = (rect) => rect.map((v, i) => +(v * (i % 2 ? SY : S)).toFixed(1));
    // part 조각은 앞 구획에 합친다. 이름·번호는 앞 구획(첫 조각)에만 쓴다
    const units = plan.units.filter((u) => u.wing === w.id && u.floor === f)
      .reduce((out, u) => { if (u.part) out.at(-1).rects.push(px(u.rect)); else out.push({ ...u, rects: [px(u.rect)] }); return out; }, []);
    const cells = units.map((u) => {
      const [x, y, uw, uh] = u.rects[0];
      const box = `<path class="u-box" d="${outline(u.rects)}"/>`;
      const cx = x + uw / 2;
      const cy = y + uh / 2;
      if (u.kind === 'court' || u.kind === 'stairs' || u.kind === 'staff') {
        // 세로로 긴 칸(テラス席 등)은 글자를 세로로 쓴다
        const L = u.label && fit(u.label, '', uw, uh, [12, 11, 10]);
        const tall = u.label && !L && uh > uw * 2;
        const label = tall ? `<text class="a-name" x="${cx}" y="${cy}" writing-mode="vertical-rl" text-anchor="middle" dominant-baseline="central" style="font-size:12px">${esc(u.label)}</text>` : L ? labelSvg(L, cx, cy, 'a-name') : '';
        return `<g class="area is-${u.kind}" aria-hidden="true"><rect x="${x}" y="${y}" width="${uw}" height="${uh}"/>${label}</g>`;
      }
      if (u.kind === 'vacant') {
        const v = tenant.spaces.find((s) => s.wing === u.wing && s.floor === u.floor && s.name === u.label);
        const L = fit(u.label, v?.status ?? '空き区画', uw, uh);
        return `<g class="unit is-vac" ${press} data-vac="${esc(u.label)}" data-wing="${esc(u.wing)}" aria-label="${esc(wingName(u.wing))} ${esc(u.label)} ${esc(v?.status ?? '空き区画')}">
          ${box}${L ? labelSvg(L, cx, cy) : ''}</g>`;
      }
      const s = findShop(u.shop);
      if (!s) return '';
      const st = live(s, d);
      const sub = [u.label, s.paused ? '休業中' : ''].filter(Boolean).join(' ');
      const L = fit(s.name, sub, uw, uh);
      let mark = '';
      if (!L) {
        let k = keys.findIndex((x) => x.id === s.id) + 1;
        if (!k) { keys.push(s); k = keys.length; }
        // 작은 칸은 위쪽(통로·중정)까지 눌리게 한다
        mark = `<rect class="u-hit" x="${x}" y="${y - 24}" width="${uw}" height="${uh + 24}"/><rect class="u-key" x="${cx - 8}" y="${cy - 8}" width="16" height="16" rx="1"/><text class="u-keyt" x="${cx}" y="${cy + 4}" text-anchor="middle">${k}</text>`;
      }
      const dot = st.status === 'open' ? `<circle class="u-dot" cx="${x + 6}" cy="${y + 6}" r="3.5"/>` : '';
      return `<g class="unit${s.paused ? ' is-paused' : ''}${s.id === selId ? ' is-sel' : ''}" ${press} data-id="${esc(s.id)}" aria-label="${esc(s.name)} ${esc(placeText(s))} ${esc(st.label)}">
        ${box}${L ? labelSvg(L, cx, cy) : mark}${dot}</g>`;
    }).join('');
    return `<g transform="translate(${PAD + w.offsetX * S} ${PAD + TOP})">
      <text class="w-name" x="0" y="-9">${esc(w.name)}${still ? ` ${f}階` : ''}</text>
      <rect class="w-floor" width="${w.w * S}" height="${w.d * SY}"/>
      ${cells}
      <rect class="w-wall" width="${w.w * S}" height="${w.d * SY}"/>
    </g>`;
  }).join('');

  // 원점은 북서쪽 모서리, y 는 남쪽(data.js 주석) → 위가 북
  const north = `<g class="north" aria-hidden="true" transform="translate(${W - PAD - 5} 2)"><path d="M0 18V2m-4 5 4-5 4 5"/><text x="-8" y="16" text-anchor="end">北</text></g>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="${still ? 'img' : 'group'}" aria-label="${esc(wings.map((w) => w.name).join('と'))} ${f}階の配置図">
    ${body}${north}
  </svg>`;
  return { svg, keys };
}
