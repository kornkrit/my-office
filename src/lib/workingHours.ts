// Agents only clock in 8 AM–6 PM, Monday–Friday, Asia/Bangkok time — regardless
// of where the server or a caller's browser actually runs. This gate applies
// only to jobs delegated by Sirikorn (see scheduler.ts); directly-submitted
// jobs run immediately regardless of day or hour.
const WORK_START_HOUR = 8;
const WORK_END_HOUR = 18;
const TIMEZONE = "Asia/Bangkok";
const WEEKEND_DAYS = new Set(["Sat", "Sun"]);

export function isWithinWorkingHours(date: Date = new Date()): boolean {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIMEZONE,
      hour: "numeric",
      hourCycle: "h23",
    }).format(date)
  );
  return hour >= WORK_START_HOUR && hour < WORK_END_HOUR;
}

export function isWorkingDay(date: Date = new Date()): boolean {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    weekday: "short",
  }).format(date);
  return !WEEKEND_DAYS.has(weekday);
}
