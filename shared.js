// 시안(a·b·c)이 함께 쓰는 값과 작은 도구. 화면 모양은 각 시안이 따로 가진다.
import { facility, shops } from './data.js';
import { shopStatus, statusLabel } from './hours.js';
import { liveStatus } from './demo-state.js';

export const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const yen = (n) => `${n.toLocaleString('ja-JP')}円(税込)`;
export const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
// 정기 휴일. 휴일을 모르는 점포는 closedNote 를, 휴업 중인 점포는 '休業中' 을 보여 준다
export const closedText = (s) => (s.paused ? '休業中' : s.closedWeekdays.length ? s.closedWeekdays.map((d) => `${weekdays[d]}曜`).join('・') : s.closedNote ?? '無休');
// 영업시간. 예 "10:00〜17:00", 휴업 중이면 "休業中"
export const hoursText = (s) => (s.paused ? '休業中' : `${s.open}〜${s.close}`);
export const wingName = (id) => facility.wings.find((w) => w.id === id)?.name ?? '';
// 점포의 자리. 예 "西館 1階 101号", "本館 1階・2階"
export const placeText = (s) => [wingName(s.wing), s.floorNote ?? `${s.floor}階`, s.unit].filter(Boolean).join(' ');
export const dateText = (ymd) => ymd.replaceAll('-', '.');

// 영업 상태: 시간표로 판정한 뒤 관리 앱 데모의 값(임시 휴업, 대기)을 덮는다. { status, label }
export const live = (s, now = new Date()) => liveStatus(s, shopStatus(s, now), statusLabel(s, now));
// 일본 시간의 오늘 날짜. 예 "12月22日(火)"
export const todayText = (now = new Date()) => new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', weekday: 'short' }).format(now);

export const param = (key) => new URLSearchParams(location.search).get(key);
export const findShop = (id) => shops.find((s) => s.id === id);
// 사진 주소. 어느 시안 폴더에서 불러도 같은 곳을 가리킨다. 출처는 photos/credits.json
// 사진이 없는 점포(photo: null)는 null 을 돌려준다. 부르는 쪽이 자리 표시를 그린다
export const photo = (name) => name && new URL(`photos/${name}.jpg`, import.meta.url).href;
