import { afterEach, describe, expect, test, vi } from "vitest";
import { count, formatNearDate, money, shortWebsite } from "./format";

const computersZone = process.env.TZ;
afterEach(() => {
  if (computersZone === undefined) delete process.env.TZ;
  else process.env.TZ = computersZone;
});

/** Loads the functions again, as if the app had started on a computer in this time zone. */
async function startIn(zone: string) {
  process.env.TZ = zone;
  vi.resetModules();
  return import("./format");
}

test("money is in whole US dollars", () => {
  expect(money(84000)).toBe("$84,000");
  expect(money(0)).toBe("$0");
  expect(money(166.5)).toBe("$167");
});

describe.each(["Pacific/Kiritimati", "UTC", "America/New_York", "Pacific/Pago_Pago"])("in %s", (zone) => {
  test("a plain date never changes day", async () => {
    const { formatDate, formatWeekday, toPlainDate } = await startIn(zone);
    expect(formatDate("2026-12-22")).toBe("Dec 22, 2026");
    expect(formatWeekday("2026-12-22")).toBe("Tuesday, December 22");
    expect(toPlainDate(new Date(2026, 11, 22, 23, 59))).toBe("2026-12-22");
    expect(toPlainDate(new Date(2026, 0, 2, 0, 1))).toBe("2026-01-02");
  });
});

test("times are shown in local time", async () => {
  const { formatDateTime, toPlainDateTime } = await startIn("America/New_York");
  expect(formatDateTime("2026-12-21T20:45:00Z")).toBe("Dec 21, 2026, 3:45 PM");
  expect(toPlainDateTime(new Date("2026-12-21T20:05:00Z"))).toBe("2026-12-21T15:05");
});

test("near dates are short, even across a clock change", async () => {
  const { formatNearDate: near } = await startIn("America/New_York");
  const today = "2026-03-09"; // The clocks went forward the day before
  expect(near("2026-03-09", today)).toBe("Today");
  expect(near("2026-03-08", today)).toBe("Yesterday");
  expect(near("2026-03-10", today)).toBe("Mar 10");
  expect(formatNearDate("2025-03-09", today)).toBe("Mar 9, 2025");
});

test("counts and websites", () => {
  expect(count(1, "deal")).toBe("1 deal");
  expect(count(0, "activity", "activities")).toBe("0 activities");
  expect(shortWebsite("https://acme.example/")).toBe("acme.example");
});
