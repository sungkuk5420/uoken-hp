export const DYE = {
  ki: '#fbf5e6', hi: '#d2351d', hiDeep: '#a32412', ai: '#14456b', aiDeep: '#0b2c49', asagi: '#1f8f96', asagiDeep: '#12666f',
  yama: '#f2b02c', yamaDeep: '#d98a16', sumi: '#1c1a18', momo: '#ee9c86', cha: '#7c4120', chaDeep: '#552a14', waka: '#6f9a4b',
};
const D = DYE;
export const W = 1200, H = 800;

const R = (w = 10) => `stroke="${D.ki}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill, w = 10, more = '') => `<path d="${d}" fill="${fill}" ${w ? R(w) : ''} ${more}/>`;
const line = (d, w = 7, color = D.ki, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const circle = (x, y, r, fill, w = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${w ? R(w) : ''}/>`;
const range = (n) => Array.from({ length: n }, (_, i) => i);

const seigaiha = (y, r, fill, off = 0, rings = 3, w = W) => range(Math.ceil(w / (r * 2)) + 2).map((i) => {
  const x = (i - 1) * r * 2 + off;
  return range(rings).map((k) => circle(x + r, y, r - (k * r) / rings, k % 2 ? D.ki : fill, k ? 0 : 6)).join('');
}).join('');
const CREST = 'M-60 170 C10 168 60 130 74 66 C92 -18 176 -46 236 0 C262 20 268 52 252 74 C244 44 214 30 188 42 C152 60 158 112 196 138 C234 164 300 172 360 170';
const crest = (x, y, s, fill, inner = D.ki) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${p(`${CREST} V420 H-60Z`, fill, 0)}${line(CREST, 11, inner)}
  ${line('M-20 214 C60 208 104 158 116 92 C126 34 178 14 216 30', 7, inner)}${line('M20 256 C104 244 142 190 146 128', 7, inner)}
  ${line('M150 212 C186 232 250 238 330 232', 7, inner)}${line('M110 268 C170 290 250 292 350 284', 7, inner)}
</g>`;
const crests = (y, s, fill, off = 0, w = W) => range(Math.ceil(w / (300 * s)) + 3).map((i) => crest(off + (i - 1) * 300 * s, y, s, fill)).join('');
const swell = (y, a, len, fill, off = 0, w = W) => {
  let d = `M${off - len} ${y}`;
  for (let x = off - len; x < w + len; x += len) d += ` q${len / 4} ${-a} ${len / 2} 0 t${len / 2} 0`;
  return p(`${d} V${H + 40} H${off - len}Z`, fill, 9);
};
const leaf = (x, y, s, rot, fill = D.waka) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${p('M0 0 C-16 -22 -58 -20 -72 -52 C-88 -62 -86 -88 -78 -104 C-92 -122 -76 -150 -62 -160 C-54 -190 -22 -196 0 -232 C22 -196 54 -190 62 -160 C76 -150 92 -122 78 -104 C86 -88 88 -62 72 -52 C58 -20 16 -22 0 0Z', fill, 9)}${line('M0 24 V-190 M0 -36 L-46 -74 M0 -36 L46 -74 M0 -88 L-44 -124 M0 -88 L44 -124 M0 -136 L-28 -160 M0 -136 L28 -160', 6)}</g>`;
const berry = (x, y, rot, fill) => `<g transform="translate(${x} ${y}) rotate(${rot})">${p('M0 74 C-60 34 -78 -14 -56 -44 C-34 -66 34 -66 56 -44 C78 -14 60 34 0 74Z', fill, 9)}${p('M-50 -46 C-30 -58 -20 -40 0 -62 C20 -40 30 -58 50 -46 C36 -84 -36 -84 -50 -46Z', D.waka, 7)}${line('M-28 -14 v8 M0 -20 v8 M28 -14 v8 M-14 14 v8 M14 14 v8 M0 40 v6', 7)}</g>`;

const ART = {
  pudding: () => `
    <defs><linearGradient id="pudding-g"><stop offset=".62" stop-color="${D.yama}"/><stop offset=".62" stop-color="${D.yamaDeep}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="${D.asagi}"/>
    ${swell(560, 34, 420, D.asagiDeep)}
    <g transform="translate(372 500) rotate(-14)">
      ${p('M-150 6 C-108 -66 30 -96 120 -22 C140 -40 176 -62 206 -60 C188 -26 188 26 208 62 C176 60 140 40 120 24 C40 92 -100 78 -150 6Z', D.aiDeep, 10)}
      ${line('M-60 -52 C-30 -22 -30 28 -58 54 M0 -58 C22 -24 22 26 4 58 M52 -44 C70 -16 70 18 56 42', 6)}
      ${circle(-102, -8, 13, D.ki, 0)}${circle(-102, -8, 6, D.aiDeep, 0)}${line('M-150 6 C-134 14 -122 16 -110 14', 6)}
      ${line('M-84 -62 C-96 -128 -168 -140 -196 -96', 7)}${circle(-198, -84, 17, D.yama, 7)}
    </g>
    ${crests(650, 0.7, D.ai, -30)}
    ${p('M560 700 L664 372 C680 318 1056 318 1074 372 L1178 700 C1180 772 560 772 560 700Z', 'url(#pudding-g)', 12)}
    ${p('M652 410 C640 336 740 304 868 304 C996 304 1098 336 1086 410 C1096 470 1056 486 1046 440 C1036 424 1018 428 1016 458 C1018 548 958 556 954 478 C950 444 912 440 906 470 C902 516 852 518 850 470 C846 438 812 440 806 484 C804 590 734 588 736 480 C734 440 714 434 706 456 C694 492 648 468 652 410Z', D.cha, 11)}
    ${line('M716 356 C770 332 850 328 910 334', 9)}
    ${p('M470 716 C640 768 1090 768 1270 716 L1270 790 C1090 840 640 840 470 790Z', D.ki, 0)}
    ${line('M520 752 C700 790 1050 790 1220 752', 7, D.asagi)}
`,

  zin: () => `
    <defs><linearGradient id="zin-g" x2="0" y2="1"><stop offset=".55" stop-color="${D.sumi}"/><stop offset=".55" stop-color="${D.hiDeep}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="${D.hi}"/>
    ${swell(610, 44, 520, D.hiDeep, 80)}
    ${leaf(330, 520, 1.05, -40)}${leaf(420, 500, 0.95, -12, '#557d38')}
    ${p('M196 560 C214 470 300 420 380 424 C420 360 560 340 640 380 C720 330 880 344 930 420 C1010 410 1090 480 1100 560Z', D.ki, 0)}
    ${range(4).map((i) => `<g transform="translate(${420 + i * 92} ${492 - i * 14}) rotate(${-16 + i * 5})">${p('M-66 66 C-74 0 -58 -76 -22 -100 C20 -116 62 -100 70 -70 C80 0 76 40 60 72Z', i % 2 ? D.hiDeep : '#bb2a16', 9)}${line('M-36 34 C-34 -14 -24 -50 -4 -76 M0 40 C4 -10 14 -44 30 -70', 6, D.momo)}</g>`).join('')}
    <g transform="translate(866 440) rotate(10)">
      ${p('M-70 110 C-120 10 -60 -112 56 -110 C160 -106 208 -10 168 84 C150 60 118 58 96 74 C116 10 86 -36 40 -34 C-6 -30 -22 26 4 96Z', D.momo, 10)}
      ${line('M-68 34 C-50 28 -34 26 -20 30 M-50 -36 C-34 -30 -20 -20 -10 -8 M4 -92 C10 -74 14 -58 14 -40 M76 -100 C72 -80 66 -60 58 -42 M140 -56 C122 -42 106 -30 90 -20 M170 10 C146 12 124 14 106 22', 7)}
      ${p('M168 84 C200 84 232 108 236 146 C206 152 182 146 164 128 C150 146 126 156 100 148 C100 112 128 80 168 84Z', D.hi, 9)}
    </g>
    ${[[640, 520], [694, 508], [748, 520], [668, 560], [722, 556], [612, 566], [776, 566]].map(([x, y]) => `${circle(x, y, 30, D.yama, 8)}${circle(x - 8, y - 9, 7, D.ki, 0)}`).join('')}
    ${p('M120 566 H1180 C1168 720 1050 860 900 900 H400 C250 860 132 720 120 566Z', 'url(#zin-g)', 13)}
    ${line('M176 616 H1124', 9, D.yama)}
    ${line('M250 690 q50 -42 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 M300 738 q50 -42 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0', 8, D.yama)}`,

  umigohan: () => `
    <defs>
      <clipPath id="umigohan-c"><path d="M236 566 C330 392 600 312 800 384 C742 470 742 612 806 712 C600 752 350 690 236 596Z"/></clipPath>
      <linearGradient id="umigohan-g" x2="0" y2="1"><stop offset=".3" stop-color="${D.hiDeep}"/><stop offset=".3" stop-color="${D.hi}"/><stop offset=".74" stop-color="${D.hi}"/><stop offset=".74" stop-color="${D.momo}"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="${D.ai}"/>
    ${crests(560, 1.15, D.aiDeep, -120)}
    <g transform="translate(46 78) rotate(-9 600 560) scale(.94)">
      ${p('M262 580 C196 536 130 436 44 392 C84 480 96 540 92 582 C88 650 62 726 26 786 C130 752 214 676 262 592Z', D.hi, 11)}
      ${line('M232 566 C184 524 140 470 104 446 M226 582 C176 578 140 578 118 582 M230 602 C184 644 134 700 96 724', 7)}
      ${p('M372 452 C404 350 500 268 604 236 L624 282 L684 240 L700 290 L756 262 L768 318 L820 300 L838 400 C700 336 520 356 372 452Z', D.hiDeep, 10)}
      ${line('M452 404 C480 350 540 300 596 280 M536 374 C566 330 600 304 636 292 M626 356 C650 322 672 306 696 298 M712 356 C730 332 744 322 760 322', 7)}
      ${p('M470 716 C480 770 540 806 602 806 C594 770 606 746 628 734Z', D.hiDeep, 9)}
      ${p('M236 566 C330 392 600 312 800 384 C930 408 1030 500 1052 566 C1030 640 940 700 806 712 C600 752 350 690 236 596Z', 'url(#umigohan-g)', 12)}
      <g clip-path="url(#umigohan-c)">${range(6).map((r) => range(12).map((c) => line(`M${228 + c * 54 + (r % 2) * 27} ${404 + r * 52} a27 30 0 0 0 54 0`, 6)).join('')).join('')}</g>
      ${line('M800 384 C742 470 742 612 806 712', 12)}
      ${line('M846 420 C808 494 808 604 850 684', 7)}
      ${p('M748 566 C680 540 590 556 540 612 C600 650 690 652 752 606Z', D.yama, 10)}${line('M724 584 C680 576 630 582 590 604 M726 602 C690 606 660 612 630 622', 6)}
      ${circle(924, 510, 40, D.ki, 0)}${circle(928, 510, 22, D.sumi, 0)}${circle(936, 501, 7, D.ki, 0)}
      ${line('M1050 566 C1016 578 984 604 966 634', 10)}${line('M872 452 C900 436 934 436 962 452', 9, D.yama)}
    </g>
    ${crests(690, 0.8, D.asagi, -60)}`,

  crepe: () => `
    <rect width="${W}" height="${H}" fill="${D.yama}"/>
    ${seigaiha(800, 100, D.yamaDeep, -40, 4)}
    <g transform="translate(650 600) rotate(24) scale(.96)">
      ${circle(-150, -150, 92, D.ki, 10)}${circle(150, -160, 98, D.ki, 10)}${circle(0, -196, 112, D.ki, 10)}
      ${line('M-190 -164 C-180 -200 -130 -206 -118 -170 M-40 -230 C-20 -268 40 -266 46 -220 C48 -190 10 -184 4 -206 M120 -190 C140 -222 190 -214 190 -178', 9, D.yama)}
      ${berry(-96, -226, -22, D.hi)}${berry(98, -246, 20, D.hiDeep)}
      ${p('M-256 -128 C-190 -190 -120 -120 -60 -156 C0 -190 60 -124 130 -156 C190 -184 236 -160 256 -120 L30 520 C16 556 -16 556 -30 520Z', '#f7cf74', 11)}
      ${line('M-190 -70 C-120 -110 -60 -50 10 -86 C80 -118 130 -60 200 -92', 8, D.yamaDeep)}
      ${p('M-236 -24 L-40 -34 L236 10 L30 520 C16 556 -16 556 -30 520Z', D.hi, 11)}
      ${p('M-236 -24 L-40 -34 L60 446 L30 520 C16 556 -16 556 -30 520Z', D.hiDeep, 10)}
      ${line('M10 30 L200 62 M24 96 L172 122 M38 164 L146 182 M52 232 L118 244', 10)}
    </g>`,

  tsuboimo: () => `
    <defs><linearGradient id="tsuboimo-g"><stop offset=".6" stop-color="${D.cha}"/><stop offset=".6" stop-color="${D.chaDeep}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="${D.hiDeep}"/>
    ${line('M250 470 C150 420 190 320 280 336 C350 350 340 430 284 424 C246 418 252 372 284 372 M560 420 C500 360 560 290 630 316 C684 340 662 402 618 392', 11, D.hi)}
    ${swell(640, 40, 460, '#7f1a0c')}
    <g transform="translate(806 430) rotate(-24)">${p('M-60 170 C-104 60 -92 -86 -20 -132 C52 -166 98 -60 92 40 C88 110 70 170 40 210Z', '#8c2f3a', 10)}${line('M-40 -40 l26 -8 M20 -90 l22 12 M-34 50 l24 6 M30 20 l26 -6', 7)}</g>
    <g transform="translate(962 440) rotate(17)">${p('M-60 190 C-104 60 -80 -96 -10 -130 C62 -150 98 -50 92 50 C88 120 70 170 40 210Z', '#a63c45', 10)}${line('M-40 -30 l26 -8 M24 -70 l22 12 M-30 60 l24 6', 7)}</g>
    ${p('M664 520 C640 506 650 468 690 466 H1080 C1120 468 1130 506 1106 520 C1230 600 1260 760 1180 900 H590 C510 760 540 600 664 520Z', 'url(#tsuboimo-g)', 12)}
    ${line('M684 520 H1086', 9)}
    ${line('M600 640 q36 -34 72 0 t72 0 t72 0 t72 0 t72 0 t72 0 t72 0 t72 0', 9, D.yama)}
    ${line('M584 700 C760 730 1010 730 1186 700', 8, D.yama)}
    <g transform="translate(330 640) rotate(-13)">
      ${p('M-290 20 C-250 -90 -100 -130 60 -110 C200 -96 290 -40 316 30 C250 110 60 140 -90 120 C-200 108 -270 70 -290 20Z', '#a63c45', 12)}
      ${p('M-196 -14 C-120 -74 100 -80 224 0 C130 62 -90 66 -196 -14Z', D.yama, 10)}
      ${p('M-140 -12 C-70 -44 90 -46 160 0 C80 30 -70 32 -140 -12Z', '#ffd467', 0)}
      ${line('M-70 -14 C-30 -24 20 -26 56 -20 M-20 8 C10 10 50 10 84 4', 7, D.yamaDeep)}
      ${line('M-240 38 l34 8 M-120 88 l34 4 M70 92 l36 -6 M200 58 l34 -12', 7)}
    </g>`,

  gotetsu: () => {
    const prawn = (fill, deep) => `
      ${p('M-26 -330 C-80 -390 -66 -470 -36 -500 C-22 -462 -8 -440 0 -414 C10 -446 30 -470 56 -496 C78 -450 66 -380 26 -330Z', D.hi, 10)}${line('M-34 -452 C-30 -410 -18 -376 -8 -346 M42 -448 C34 -410 20 -376 10 -346', 6)}
      ${p('M-30 -338 C-74 -322 -84 -280 -66 -256 C-104 -236 -104 -190 -80 -170 C-116 -146 -112 -96 -86 -76 C-118 -50 -112 6 -84 22 C-112 50 -100 104 -70 112 C-84 150 -56 200 -20 196 C6 214 50 204 60 176 C96 172 106 124 86 96 C116 74 112 20 88 2 C114 -24 110 -76 82 -92 C106 -120 100 -168 74 -184 C92 -214 84 -258 58 -270 C70 -306 52 -334 26 -338Z', fill, 11)}
      ${p('M40 -262 C64 -240 62 -210 44 -190 C72 -160 72 -120 50 -96 C80 -66 80 -20 54 4 C78 36 72 84 44 104 C40 140 20 172 -10 190 C20 206 50 200 60 176 C96 172 106 124 86 96 C116 74 112 20 88 2 C114 -24 110 -76 82 -92 C106 -120 100 -168 74 -184 C92 -214 84 -258 58 -270Z', deep, 0)}
      ${line('M-44 -250 q18 -16 34 0 M-60 -160 q20 -18 38 0 M0 -200 q16 -14 30 0 M-64 -66 q20 -18 38 0 M-8 -110 q18 -16 34 0 M-58 34 q20 -18 38 0 M-4 -14 q18 -16 34 0 M-10 80 q18 -16 34 0', 8)}`;
    return `
    <rect width="${W}" height="${H}" fill="${D.sumi}"/>
    ${swell(520, 30, 380, '#2b2724', 60)}
    <g transform="translate(490 600) rotate(-44) scale(.86)">${prawn(D.yama, D.yamaDeep)}</g>
    <g transform="translate(712 600) rotate(42) scale(.86)">${prawn(D.yama, D.yamaDeep)}</g>
    ${p('M150 660 H1050 C1040 780 980 860 900 900 H300 C220 860 160 780 150 660Z', D.ai, 13)}
    ${line('M196 706 H1004', 9)}
    ${line('M250 762 q50 -42 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0', 8)}`;
  },

  fuwafuwa: () => {
    const puff = (x, y, s, fill, ink) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M-150 60 C-210 50 -214 -30 -156 -44 C-160 -110 -84 -140 -44 -104 C-14 -164 82 -160 98 -96 C160 -110 206 -44 168 2 C200 50 150 104 100 84 C74 128 -4 128 -28 92 C-70 122 -140 108 -150 60Z', fill, 11 / s)}${line('M-96 -8 C-94 -48 -34 -52 -32 -14 C-32 14 -66 16 -66 -6 M36 -30 C40 -72 104 -70 102 -28 C100 2 64 0 66 -22 M-10 60 C-8 26 44 24 44 56', 10 / s, ink)}</g>`;
    return `
    <rect width="${W}" height="${H}" fill="${D.momo}"/>
    ${puff(1010, 430, 1.25, '#f6c3b2', D.ki)}${puff(210, 470, 1.3, '#f6c3b2', D.ki)}
    ${puff(640, 520, 1.75, D.ki, D.momo)}
    ${puff(980, 690, 1.5, D.hi, D.ki)}${puff(300, 720, 1.6, D.asagi, D.ki)}${puff(690, 800, 1.2, D.yama, D.ki)}`;
  },
};

const LETTER = { crepe: [D.sumi, D.ki], fuwafuwa: [D.hiDeep, D.ki] };
export const letterColor = (id) => LETTER[id] ?? [D.ki, null];
export const GROUND = { pudding: D.asagi, zin: D.hi, umigohan: D.ai, crepe: D.yama, tsuboimo: D.hiDeep, gotetsu: D.sumi, fuwafuwa: D.momo };
const PLAIN = D.asagiDeep;
export const groundOf = (id) => GROUND[id] ?? PLAIN;
const HOIST = { pudding: D.hi, zin: D.ai, umigohan: D.hi, crepe: D.hi, tsuboimo: D.yama, gotetsu: D.hi, fuwafuwa: D.ai };

export function lettering(name) {
  const units = [...name].reduce((n, ch) => n + (ch === ' ' ? 0.4 : 1), 0);
  return { size: Math.min(168, Math.floor(1040 / units)), x: 632, y: 172 };
}

export function flagArt(id) {
  const art = ART[id]?.() ?? `<rect width="${W}" height="${H}" fill="${groundOf(id)}"/>`;
  return `${art}<rect width="58" height="${H}" fill="${HOIST[id] ?? D.yama}"/><path d="M58 0V${H}" stroke="${D.ki}" stroke-width="10"/>`;
}
export const flagSvgFile = (id) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${flagArt(id)}</svg>`;

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let serial = 0;
export function flagSvg(shop, { name = true } = {}) {
  const t = lettering(shop.name), [fill, edge] = letterColor(shop.id), n = ++serial;
  const art = flagArt(shop.id).replace(/id="([\w-]+)"/g, `id="$1-${n}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${n})`);
  return `<svg class="flag-art" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">${art}${name ? `<text x="${t.x}" y="${t.y}" font-size="${t.size}" text-anchor="middle" dominant-baseline="central" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width="16" paint-order="stroke" stroke-linejoin="round"` : ''}>${esc(shop.name)}</text>` : ''}</svg>`;
}

export function waves(kind, a, b) {
  const L = 3200;
  const art = { crest: () => crests(645, 0.5, a, -60, L) + crests(706, 0.6, b, -130, L), scale: () => seigaiha(765, 110, a, 0, 4, L) + seigaiha(820, 110, b, 110, 4, L), swell: () => swell(668, 60, 560, a, 60, L) + swell(724, 50, 470, b, 0, L) + swell(776, 36, 380, a, 160, L) }[kind]();
  return `<svg class="waves" viewBox="0 620 ${L} 180" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax slice">${art}</svg>`;
}
