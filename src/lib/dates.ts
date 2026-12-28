// All "days" are the visitor's local calendar days, as YYYY-MM-DD.
export function dayKey(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Parses YYYY-MM-DD as local midnight (new Date(string) would read it as UTC). */
export function fromDayKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString("en-US", options);

export const shortDate = (date: Date) => formatDate(date, { month: "short", day: "numeric" });

export const weekday = (date: Date) => formatDate(date, { weekday: "long" });

export const clockTime = (date: Date) =>
  date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** How many days in a row, ending today or yesterday, appear in `days`. */
export function streakLength(days: Set<string>, now: Date) {
  let cursor = days.has(dayKey(now)) ? now : addDays(now, -1);
  let length = 0;
  while (days.has(dayKey(cursor))) {
    length++;
    cursor = addDays(cursor, -1);
  }
  return length;
}
