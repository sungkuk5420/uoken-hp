import { facility, shops } from './data.js';
import { shopStatus, statusLabel } from './hours.js';
import { liveStatus } from './demo-state.js';

export const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const yen = (n) => `${n.toLocaleString('ja-JP')}円(税込)`;
export const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
export const closedText = (s) => (s.paused ? '休業中' : s.closedWeekdays.length ? s.closedWeekdays.map((d) => `${weekdays[d]}曜`).join('・') : s.closedNote ?? '無休');
export const hoursText = (s) => (s.paused ? '休業中' : `${s.open}〜${s.close}`);
export const wingName = (id) => facility.wings.find((w) => w.id === id)?.name ?? '';
export const placeText = (s) => [wingName(s.wing), s.floorNote ?? `${s.floor}階`, s.unit].filter(Boolean).join(' ');
export const dateText = (ymd) => ymd.replaceAll('-', '.');

export const live = (s, now = new Date()) => liveStatus(s, shopStatus(s, now), statusLabel(s, now));
export const todayText = (now = new Date()) => new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', weekday: 'short' }).format(now);

export const param = (key) => new URLSearchParams(location.search).get(key);
export const findShop = (id) => shops.find((s) => s.id === id);
export const photo = (name) => name && new URL(`photos/${name}.jpg`, import.meta.url).href;
