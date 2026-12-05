/* 🎄 the Christmas season (1 to 26 December, Japan time): snow instead of
   leaves, lights on the header, a hat on the logo. Shown by date, gone by
   itself afterwards. */
export function isXmasSeason(now: number): boolean {
  const jst = new Date(now + 9 * 3600_000);
  return jst.getUTCMonth() === 11 && jst.getUTCDate() <= 26;
}

/* whole days until 25 December (Japan time); 0 on the day, negative after */
export function daysToXmas(now: number): number {
  const jst = new Date(now + 9 * 3600_000);
  const today = Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate());
  return Math.round((Date.UTC(jst.getUTCFullYear(), 11, 25) - today) / 86400_000);
}
