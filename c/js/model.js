import { facility, plan, shops } from '../../data.js';

const THEME = {
  preset: 'white', bg: '#f3f6f8', base: '#d3dee6', plate: '#fbfcfd', staff: '#c3ced6', court: '#ebe6da', stairs: '#e6ecf0',
  floors: { default: ['#bcd3e5', '#15242f'] }, paused: ['#dde3e8', '#15242f'], vacant: ['#fbf8ef', '#15242f'], quiet: ['#dfe6eb', '#55636e'], offer: ['#17426d', '#ffffff'],
  hot: ['#17426d', '#ffffff'], rim: '#17426d', shade: '#2c4a62', ink: '#15242f', sub: '#55636e',
  numFont: '600 16px/1 "IBM Plex Sans JP", sans-serif', azimuth: -16, elevation: 58, // 이 각도에서 이름이 칸 안에 가장 많이 들어간다
};

export function setupModel(host, opts, flat) {
  let model = null;
  const state = { floor: opts.floor, sel: null, point: null };
  const paint = () => { model?.select(state.sel && (state.point ?? state.sel)); model?.highlight(state.sel ? null : state.point); };
  const slow = setTimeout(() => flat(true), 5000);
  const fail = () => { clearTimeout(slow); model?.dispose(); model = null; flat(true); };
  import('../../building3d.js').then(({ mountBuilding3d }) => {
    flat(false); // 숨겨진 상자에는 크기가 없어 먼저 보인다
    model = mountBuilding3d(host, {
      plan, shops, wingNames: Object.fromEntries(facility.wings.map((w) => [w.id, w.name])), theme: THEME,
      stack: false, labels: 'name', focusable: false, ...opts, floor: state.floor, onLost: fail,
    });
    if (!model) { fail(); return; }
    clearTimeout(slow);
    paint();
    host.classList.add('is-ready');
  }).catch((e) => { console.warn(e); fail(); });
  return {
    setFloor(f) { state.floor = f; model?.setFloor(f); },
    select(id) { state.sel = id || null; state.point = null; paint(); },
    highlight(id) { state.point = id || null; paint(); },
  };
}
