import { todayIn } from "@/domain/date";
import type { Habit } from "@/domain/entities";
import { bestStreak, currentStreak, layerFor } from "@/domain/streak";
import { db } from "./db";

export const doneDates = (habitId: string) =>
  new Set(db.checkIns.filter((c) => c.habitId === habitId).map((c) => c.date));

/** A habit plus the numbers the API computes for it (same shape the real API returns). */
export function habitView(habit: Habit) {
  const owner = db.users.find((u) => u.id === habit.userId)!;
  const today = todayIn(owner.timezone);
  const done = doneDates(habit.id);
  const streak = currentStreak(habit, done, today);
  return {
    ...habit,
    streak,
    bestStreak: bestStreak(habit, done, today),
    layer: layerFor(streak),
    doneToday: done.has(today),
  };
}
