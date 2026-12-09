/** 한국 날짜 `YYYY-MM-DD` */
export function todayKst(now = new Date()) {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** `YYYY-MM-DD` → DB @db.Date 값 */
export const dateOnly = (day: string) => new Date(`${day}T00:00:00.000Z`);

/** 한국 날짜 하루의 시작 시각(UTC) */
export const kstDayStart = (day: string) => new Date(`${day}T00:00:00+09:00`);
