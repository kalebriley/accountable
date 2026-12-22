const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const longDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const longDateTime = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const monthAndDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const weekday = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

/** $84,000 */
export function money(value: number) {
  return dollars.format(value);
}

/** Midnight local time on a plain date. `new Date("2026-12-22")` would be midnight in UTC. */
export function parseDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

const twoDigits = (value: number) => String(value).padStart(2, "0");

/** A local date as 2026-12-22, which is how the backend and date fields write it. */
export function toPlainDate(date: Date) {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

/** A local time as 2026-12-22T15:45, which is how date and time fields write it. */
export function toPlainDateTime(date: Date) {
  return `${toPlainDate(date)}T${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

/** Dec 22, 2026 */
export function formatDate(date: string) {
  return longDate.format(parseDate(date));
}

/** Dec 22, 2026, 3:45 PM */
export function formatDateTime(time: string) {
  return longDateTime.format(new Date(time)).replace(/\u202f/g, " ");
}

/** Tuesday, December 22 */
export function formatWeekday(date: string) {
  return weekday.format(parseDate(date));
}

/** Today, Yesterday, Dec 18, or Dec 18, 2025 when it's more than about six months away */
export function formatNearDate(date: string, today: string) {
  const days = Math.round((parseDate(date).getTime() - parseDate(today).getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === -1) return "Yesterday";
  return Math.abs(days) > 180 ? formatDate(date) : monthAndDay.format(parseDate(date));
}

/** 1 deal, 2 deals, 1 activity, 2 activities */
export function count(number: number, one: string, many = `${one}s`) {
  return `${number.toLocaleString("en-US")} ${number === 1 ? one : many}`;
}

/** A website without its https:// */
export function shortWebsite(website: string) {
  return website.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

const months = {
  narrow: new Intl.DateTimeFormat("en-US", { month: "narrow" }),
  short: new Intl.DateTimeFormat("en-US", { month: "short" }),
  long: new Intl.DateTimeFormat("en-US", { month: "long" }),
  year: new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }),
};

/** D, Dec, December or December 2026 */
export function monthName(date: string, length: keyof typeof months) {
  return months[length].format(parseDate(date));
}

/** $500, $25k or $1.5M, for the side of a chart */
export function shortMoney(value: number) {
  if (value >= 1_000_000) return `$${Number((value / 1_000_000).toFixed(2))}M`;
  if (value >= 1_000) return `$${Number((value / 1_000).toFixed(1))}k`;
  return `$${value}`;
}
