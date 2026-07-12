// The office runs 24/7, every day, Asia/Bangkok time — regardless of where the
// server or a caller's browser actually runs. This gate applies only to
// Sirikorn's autonomous check-ins (see sirikornAutonomy.ts); directly-submitted
// jobs run immediately regardless. Autonomous pacing is now handled by the
// interval/daily-cap gates in sirikornAutonomy.ts (aligned to Claude's usage
// window), so the hour/day window here is intentionally wide open.
const WORK_START_HOUR = 0;
const WORK_END_HOUR = 24;
const TIMEZONE = "Asia/Bangkok";
const WEEKEND_DAYS = new Set<string>();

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
