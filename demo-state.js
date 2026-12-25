const KEY = 'uoken-demo';

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 일본 시간의 오늘
const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export function cleanDemo(raw, day = today()) {
  if (!isMap(raw) || (raw.day && raw.day !== day)) return { closed: {}, wait: {} };
  return { closed: isMap(raw.closed) ? raw.closed : {}, wait: isMap(raw.wait) ? raw.wait : {} };
}
export function readDemo() {
  try { return cleanDemo(JSON.parse(localStorage.getItem(KEY))); } catch { return cleanDemo(null); }
}
export function writeDemo(state) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, day: today() })); return true; } catch { return false; }
}
export function onDemoChange(fn) {
  addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
  addEventListener('pageshow', fn);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
}

export function liveStatus(shop, status, label, demo = readDemo()) {
  if (demo.closed?.[shop.id]) return { status: 'closed', label: '本日臨時休業' };
  const wait = demo.wait?.[shop.id];
  return { status, label: status === 'open' && wait ? `${label}・${wait}組待ち` : label };
}
