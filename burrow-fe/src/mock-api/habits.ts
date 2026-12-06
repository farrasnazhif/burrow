import { addDays, todayIn, type ISODate } from "@/domain/date";
import { ForbiddenError, NotFoundError } from "@/domain/errors";
import type { Habit } from "@/domain/entities";
import { bestStreak, currentStreak, isScheduled, layerFor } from "@/domain/streak";
import { requireUser } from "./auth";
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

/** Like the API's HabitOwnerGuard: 404 if the habit doesn't exist, 403 if it isn't yours. */
export function ownedHabit(req: Request, id: string) {
  const user = requireUser(req);
  const habit = db.habits.find((h) => h.id === id);
  if (!habit) throw new NotFoundError();
  if (habit.userId !== user.id) throw new ForbiddenError("This habit lives in someone else's burrow. Only its owner can change it.");
  return { user, habit };
}

export type DayState = "DONE" | "MISSED" | "TODAY" | "REST" | "AHEAD";

/** How one calendar day looks for a habit (week heatmap and month calendar use the same rules). */
export function dayState(habit: Habit, done: ReadonlySet<ISODate>, day: ISODate, today: ISODate): DayState {
  if (day > today) return "AHEAD";
  if (!isScheduled(habit, day)) return "REST";
  if (done.has(day)) return "DONE";
  return day === today ? "TODAY" : "MISSED";
}

/** Habit detail: the view plus the numbers on its pinned notes. */
export function habitDetail(habit: Habit) {
  const owner = db.users.find((u) => u.id === habit.userId)!;
  const today = todayIn(owner.timezone);
  const done = doneDates(habit.id);
  let due = 0;
  let tended = 0;
  for (let i = 0; i < 30; i++) {
    const state = dayState(habit, done, addDays(today, -i), today);
    if (state === "DONE" || state === "MISSED") due++;
    if (state === "DONE") tended++;
  }
  return {
    ...habitView(habit),
    today,
    totalTended: done.size,
    last30: { done: tended, due },
    attachmentCount: db.attachments.filter((a) => a.habitId === habit.id).length,
  };
}
