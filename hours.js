const jstIso = (date) => new Date(date.getTime() + 9 * 3600e3).toISOString();
const weekdayOf = (ymd) => new Date(`${ymd}T00:00:00Z`).getUTCDay();
const isClosed = (shop, ymd) => shop.closedWeekdays.includes(weekdayOf(ymd)) || shop.closedDates.includes(ymd);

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

export function weekHours(shop, now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const ymd = jstIso(new Date(now.getTime() + i * 864e5)).slice(0, 10);
    return { ymd, weekday: weekdayOf(ymd), closed: Boolean(shop.paused) || isClosed(shop, ymd) };
  });
}
