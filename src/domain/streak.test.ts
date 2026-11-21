import { describe, expect, it } from "bun:test";
import { addDays, daysBetween, startOfWeek, todayIn, weekday } from "./date";
import { bestRun, bestStreak, currentStreak, isDue, layerFor, milestoneCrossed, nextLayer } from "./streak";

const TODAY = "2026-11-20"; // a Friday
const daily = { startDate: "2026-01-01", schedule: "DAILY" as const, days: [] };
const monWedFri = { startDate: "2026-01-01", schedule: "DAYS" as const, days: [0, 2, 4] };

/** Check-ins for the `n` days ending at `end` (inclusive). */
const lastDays = (end: string, n: number) => new Set(Array.from({ length: n }, (_, i) => addDays(end, -i)));

describe("date helpers", () => {
  it("handles weekdays Monday-first", () => {
    expect(weekday("2026-11-16")).toBe(0); // Mon
    expect(weekday("2026-11-22")).toBe(6); // Sun
  });
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(daysBetween("2026-11-01", "2026-11-20")).toBe(19);
    expect(startOfWeek(TODAY)).toBe("2026-11-16");
  });
  it("computes today in the user's timezone", () => {
    // 20:00 UTC on the 20th is already the 21st in Jakarta (UTC+7).
    expect(todayIn("Asia/Jakarta", new Date("2026-11-20T20:00:00Z"))).toBe("2026-11-21");
  });
});

describe("currentStreak", () => {
  it("counts consecutive done days including today", () => {
    expect(currentStreak(daily, lastDays(TODAY, 5), TODAY)).toBe(5);
  });
  it("does not break when today is still pending", () => {
    expect(currentStreak(daily, lastDays(addDays(TODAY, -1), 29), TODAY)).toBe(29);
  });
  it("breaks on a missed day before today", () => {
    expect(currentStreak(daily, lastDays(addDays(TODAY, -2), 10), TODAY)).toBe(0);
  });
  it("skips days off the schedule", () => {
    // Mon 16, Wed 18, Fri 20 done; Tue/Thu are rest days.
    const done = new Set(["2026-11-09", "2026-11-11", "2026-11-13", "2026-11-16", "2026-11-18", "2026-11-20"]);
    expect(currentStreak(monWedFri, done, TODAY)).toBe(6);
  });
  it("stops at the start date", () => {
    expect(currentStreak({ ...daily, startDate: "2026-11-18" }, lastDays(TODAY, 30), TODAY)).toBe(3);
  });
  it("is zero with no check-ins", () => {
    expect(currentStreak(daily, new Set(), TODAY)).toBe(0);
  });
});

describe("bestStreak", () => {
  it("finds the longest past run", () => {
    const done = new Set([...lastDays("2026-10-01", 41), ...lastDays(TODAY, 3)]);
    expect(bestStreak(daily, done, TODAY)).toBe(41);
  });
  it("remembers when the best run ended", () => {
    const done = new Set([...lastDays("2026-09-20", 41), ...lastDays(TODAY, 3)]);
    expect(bestRun(daily, done, TODAY)).toEqual({ length: 41, end: "2026-09-20" });
    expect(bestRun(daily, new Set(), TODAY)).toEqual({ length: 0, end: null });
  });
  it("counts a run that is still going with today pending", () => {
    expect(bestStreak(daily, lastDays(addDays(TODAY, -1), 12), TODAY)).toBe(12);
  });
});

describe("isDue", () => {
  it("needs an active habit on a scheduled day", () => {
    expect(isDue({ ...monWedFri, status: "ACTIVE" }, TODAY)).toBe(true);
    expect(isDue({ ...monWedFri, status: "ACTIVE" }, "2026-11-19")).toBe(false); // Thu
    expect(isDue({ ...daily, status: "PAUSED" }, TODAY)).toBe(false);
    expect(isDue({ ...daily, startDate: "2026-12-01", status: "ACTIVE" }, TODAY)).toBe(false);
  });
});

describe("layers and milestones", () => {
  it("maps streaks to soil layers", () => {
    expect([0, 6, 7, 29, 30, 99, 100].map(layerFor)).toEqual([
      "TOPSOIL", "TOPSOIL", "ROOTS", "ROOTS", "FOSSIL", "FOSSIL", "CRYSTAL",
    ]);
  });
  it("tells how far the next layer is", () => {
    expect(nextLayer(29)).toEqual({ layer: "FOSSIL", name: "Fossil layer", inDays: 1 });
    expect(nextLayer(100)).toBeNull();
  });
  it("fires a milestone only when crossing into a layer", () => {
    expect(milestoneCrossed(29, 30)).toBe("FOSSIL");
    expect(milestoneCrossed(6, 7)).toBe("ROOTS");
    expect(milestoneCrossed(99, 100)).toBe("CRYSTAL");
    expect(milestoneCrossed(30, 31)).toBeNull();
    expect(milestoneCrossed(30, 29)).toBeNull(); // untending never celebrates
  });
});
