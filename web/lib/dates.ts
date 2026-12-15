/** 한국 날짜 `YYYY-MM-DD` */
export function todayKst(now = new Date()) {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** `YYYY-MM-DD` → DB @db.Date 값 */
export const dateOnly = (day: string) => new Date(`${day}T00:00:00.000Z`);

/** 한국 날짜 하루의 시작 시각(UTC) */
export const kstDayStart = (day: string) => new Date(`${day}T00:00:00+09:00`);

/** `?date=YYYY-MM-DD` 하루(한국 시간) 범위. 값이 없거나 형식이 틀리면 null */
export function kstDayRange(day: string | null) {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const gte = kstDayStart(day);
  return { gte, lt: new Date(gte.getTime() + 24 * 60 * 60 * 1000) };
}
