import { facility, plan, shops } from '../data.js';
import { shopNo } from './site.js';

const wingNames = Object.fromEntries(facility.wings.map((w) => [w.id, w.name]));
const NIGHT = {
  preset: 'night', bg: '#0b1620', base: '#192732', plate: '#26353f', wall: '#aeb4b3', staff: '#34424b', court: '#3a322e', stairs: '#6e5c54', shade: '#0a131b', shadow: 0.45,
  floors: { default: ['#ece8de', '#0b1620'] }, paused: ['#4b5860', '#f1eee6'], offer: ['#ece8de', '#0b1620'], vacant: ['#2a3943', '#f1eee6'],
  hot: ['#d0623f', '#0b1620'], rim: '#f1eee6', sub: '#b2c1cb', numFont: '400 1.6em/1 "Newsreader", "Zen Kaku Gothic New", serif',
  wallT: 0.2, baseT: 0.5, light: [0.36, 0.58, 0.08], depth: [0.5, 0.3], glow: 0.16, hatch: [0.9, 0.018, 0.09], joint: 0.6, props: false,
  azimuth: -15, elevation: 50,
};
export const ON_BG2 = { bg: '#12222f', base: '#1f303c', plate: '#2c3d47', court: '#40372f', staff: '#384751', shade: '#0d1a24' };

let finger = false;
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
      set('on');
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
