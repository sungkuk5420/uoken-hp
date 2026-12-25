import { facility, plan, shops } from '../data.js';
import { shopNo } from './site.js';

const wingNames = Object.fromEntries(facility.wings.map((w) => [w.id, w.name]));
const NIGHT = {
  preset: 'night', bg: '#0b1620', base: '#192732', plate: '#26353f', wall: '#cdc8bc', staff: '#34424b', court: '#1c2a34', stairs: '#5d656a', shade: '#0a131b', shadow: 0.7,
  floors: { default: ['#e9dfca', '#0b1620'] }, paused: ['#4b5860', '#f1eee6'], offer: ['#ecdfc6', '#0b1620'], vacant: ['#2a3943', '#f1eee6'],
  hot: ['#d0623f', '#0b1620'], rim: '#f1eee6', sub: '#b2c1cb', numFont: '400 1.6em/1 "Newsreader", "Zen Kaku Gothic New", serif',
  wallT: 0.2, baseT: 0.5, light: [0.36, 0.58, 0.08], depth: [0.68, 0.36], glow: 0.55, hatch: [0.9, 0.018, 0.09], joint: 0.6, props: false,
  azimuth: -18, elevation: 42, // 이 각도에서 세로를 덜 쓰고(층 안내의 첫 화면) 이름이 칸 안에 잘 들어간다
};
export const ON_BG2 = { bg: '#12222f', base: '#1f303c', plate: '#2c3d47', court: '#22333e', staff: '#384751', shade: '#0d1a24' };

let finger = false; // 마지막으로 누른 것이 손가락인지. 기기 종류(hover)로는 마우스를 함께 쓰는 태블릿을 가르지 못한다
addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; }, true);
export const canName = (host) => !finger || host.dataset.labels === 'name';

export function mountModel(host, root, { theme, labels = () => 'name', onReady, onLabels, ...opts }) {
  const set = (v) => { root.dataset.model = v; };
  set('wait');
  let model = null;
  const start = async () => {
    const late = setTimeout(() => set('off'), 2500);
    try {
      const { mountBuilding3d } = await import('../building3d.js');
      set('on'); // 상자가 보여야 크기를 잴 수 있다
      model = mountBuilding3d(host, {
        plan, shops, wingNames, labels: labels(), focusable: false, numberOf: (s) => String(shopNo(s.id)),
        ...opts, theme: { ...NIGHT, ...theme },
        onLabels: (m) => { host.dataset.labels = m; onLabels?.(m); },
        onLost: () => { set('off'); model?.dispose(); onReady?.(null); },
      });
    } catch (e) { console.warn(e); }
    clearTimeout(late);
    if (model) onReady?.(model); else set('off');
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '600px 0px' });
  io.observe(root);
}
