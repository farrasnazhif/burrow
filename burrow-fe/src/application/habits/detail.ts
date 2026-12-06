import type { HabitDetail } from "@/infrastructure/api/schemas";

/** Optimistic tend/untend on the detail page: streak, today's state and the pinned-note numbers. */
export function applyDetailCheckIn(habit: HabitDetail, done: boolean): HabitDetail {
  if (habit.doneToday === done) return habit;
  const step = done ? 1 : -1;
  const streak = Math.max(0, habit.streak + step);
  return {
    ...habit,
    doneToday: done,
    streak,
    bestStreak: Math.max(habit.bestStreak, streak),
    totalTended: habit.totalTended + step,
    // Today only counts toward the 30-day rate once it's tended (pending days are left out).
    last30: { done: habit.last30.done + step, due: habit.last30.due + step },
  };
}
