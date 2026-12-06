import { describe, expect, it } from "bun:test";
import type { HabitDetail } from "@/infrastructure/api/schemas";
import { applyDetailCheckIn } from "./detail";

const habit = { doneToday: false, streak: 29, bestStreak: 29, totalTended: 49, last30: { done: 28, due: 29 } } as HabitDetail;

describe("applyDetailCheckIn", () => {
  it("tending adds today everywhere", () => {
    expect(applyDetailCheckIn(habit, true)).toMatchObject({ doneToday: true, streak: 30, bestStreak: 30, totalTended: 50, last30: { done: 29, due: 30 } });
  });
  it("is a no-op when nothing changes", () => {
    expect(applyDetailCheckIn(habit, false)).toBe(habit);
  });
});
