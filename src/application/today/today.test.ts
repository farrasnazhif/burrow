import { describe, expect, it } from "bun:test";
import type { Today, TodayHabit } from "@/infrastructure/api/schemas";
import { applyCheckIn, summarize, wumboMessage } from "./today";

// Saturday 21 Nov 2026 → index 5 in a Monday-first week.
const habit = (over: Partial<TodayHabit>): TodayHabit => ({
  id: "h", userId: "u", name: "Read", description: "", category: "LEARNING", priority: "MEDIUM", schedule: "DAILY", days: [],
  dueTime: null, startDate: "2026-01-01", visibility: "PUBLIC", status: "ACTIVE", remindDayBefore: true, inDailySummary: true,
  createdAt: "", streak: 29, bestStreak: 29, layer: "ROOTS", doneToday: false, dueToday: true,
  week: ["DONE", "DONE", "DONE", "DONE", "DONE", "TODAY", "AHEAD"], ...over,
});
const data: Today = {
  date: "2026-11-21",
  habits: [habit({}), habit({ id: "w", name: "Walk", streak: 6, doneToday: false, dueToday: false, week: ["DONE", "REST", "MISSED", "REST", "DONE", "REST", "AHEAD"] })],
  personalBest: { days: 41, habitName: "Water", endedOn: "2026-09-20" },
};

describe("dashboard logic", () => {
  it("counts only habits due today in the ring", () => {
    expect(summarize(data)).toMatchObject({ doneCount: 0, total: 1, allDone: false, message: "Even I got up. One sprout is thirsty." });
  });

  it("a check-in updates streak, today's cell, the ring and the weekly %", () => {
    const before = summarize(data);
    const after = summarize(applyCheckIn(data, "h", true));
    expect(after.deepest?.streak).toBe(30);
    expect(after.doneCount).toBe(1);
    expect(after.message).toBe("Every sprout tended. Nap time!");
    expect(after.weekPercent).toBeGreaterThan(before.weekPercent);
    expect(applyCheckIn(data, "h", true).habits[0].week[5]).toBe("DONE");
  });

  it("untending restores streak, today's cell and the ring (best streak waits for the server)", () => {
    const back = applyCheckIn(applyCheckIn(data, "h", true), "h", false).habits[0];
    expect({ streak: back.streak, doneToday: back.doneToday, week: back.week }).toEqual({ streak: 29, doneToday: false, week: data.habits[0].week });
  });

  it("week % counts due cells up to today only (rest and ahead are ignored)", () => {
    // Read: 5 done + 1 pending; Walk: 2 done, 1 missed → 7 of 9.
    expect(summarize(data).weekPercent).toBe(78);
  });

  it("a streak beyond the stored best becomes the personal best", () => {
    const deep = { ...data, habits: [habit({ streak: 45 })] };
    expect(summarize(deep).personalBest).toMatchObject({ days: 45, habitName: "Read" });
  });

  it("speaks in Wumbo's voice", () => {
    expect(wumboMessage(3, 6)).toBe("3 down, 3 to go. Nice digging!");
    expect(wumboMessage(0, 6)).toBe("Even I got up. Six sprouts are thirsty.");
    expect(wumboMessage(0, 0)).toBe("Nothing due today. Wumbo's napping.");
  });
});
