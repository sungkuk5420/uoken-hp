// 보는 사람의 시간대와 상관없이 일본 시간으로 판단한다.
const jstIso = (date) => new Date(date.getTime() + 9 * 3600e3).toISOString();
const weekdayOf = (ymd) => new Date(`${ymd}T00:00:00Z`).getUTCDay();
const isClosed = (shop, ymd) => shop.closedWeekdays.includes(weekdayOf(ymd)) || shop.closedDates.includes(ymd);

// 점포의 지금 영업 상태
export function shopStatus(shop, now = new Date()) {
  if (shop.paused) return 'paused'; // 휴업 중인 점포는 시간표가 없다
  const jst = jstIso(now);
  const hm = jst.slice(11, 16);
  if (isClosed(shop, jst.slice(0, 10))) return 'closed';
  if (hm < shop.open) return 'before';
  return hm < shop.close ? 'open' : 'after';
}

export function statusLabel(shop, now) {
  return {
    paused: '休業中',
    closed: '本日定休日',
    before: `${shop.open} 開店`,
    open: `営業中 ${shop.close}まで`,
    after: '本日の営業は終了',
  }[shopStatus(shop, now)];
}

// 오늘부터 7일의 영업 여부 (임시 휴업 포함)
export function weekHours(shop, now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const ymd = jstIso(new Date(now.getTime() + i * 864e5)).slice(0, 10);
    return { ymd, weekday: weekdayOf(ymd), closed: Boolean(shop.paused) || isClosed(shop, ymd) };
  });
}
