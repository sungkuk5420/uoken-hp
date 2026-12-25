// 데모 전용: 관리 앱 데모가 바꾼 값(임시 휴업, 대기 팀 수)을 같은 브라우저의 다른 화면이 읽는다.
// shortcut: localStorage 라서 같은 기기·같은 브라우저 안에서만 이어진다, 운영에서는 서버 데이터로 바꾼다.
const KEY = 'uoken-demo';

// { closed: { 점포ID: true }, wait: { 점포ID: 팀 수 } }
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 일본 시간의 오늘
const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
// 저장 값을 { closed, wait } 모양으로 고른다. 모양이 깨졌거나 다른 날에 저장한 값은 버린다
export function cleanDemo(raw, day = today()) {
  if (!isMap(raw) || (raw.day && raw.day !== day)) return { closed: {}, wait: {} };
  return { closed: isMap(raw.closed) ? raw.closed : {}, wait: isMap(raw.wait) ? raw.wait : {} };
}
export function readDemo() {
  try { return cleanDemo(JSON.parse(localStorage.getItem(KEY))); } catch { return cleanDemo(null); }
}
// 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 저장하지 못하고 false 를 돌려준다
export function writeDemo(state) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, day: today() })); return true; } catch { return false; }
}
// 다른 탭에서 값이 바뀌면 부른다
// 뒤로 가기로 돌아오거나 탭을 다시 볼 때도 부른다(스마트폰은 storage 알림을 놓칠 수 있다)
export function onDemoChange(fn) {
  addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
  addEventListener('pageshow', fn);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
}

// 영업 상태에 데모 값을 덮는다. status, label 은 hours.js 의 shopStatus, statusLabel 결과다.
export function liveStatus(shop, status, label, demo = readDemo()) {
  if (demo.closed?.[shop.id]) return { status: 'closed', label: '本日臨時休業' };
  const wait = demo.wait?.[shop.id];
  return { status, label: status === 'open' && wait ? `${label}・${wait}組待ち` : label };
}
