import { type ISODate } from '../domain/date';
import {
  bestStreak,
  currentStreak,
  layerFor,
  type Layer,
} from '../domain/streak';
import type { Habit } from '../generated/prisma/client';

/** A Postgres DATE (UTC midnight in JS) back to "YYYY-MM-DD". */
export const isoDate = (date: Date): ISODate => date.toISOString().slice(0, 10);

/** "YYYY-MM-DD" to the JS Date Prisma stores in a DATE column. */
export const dbDate = (date: ISODate): Date => new Date(`${date}T00:00:00Z`);

/** The habit's fields with startDate as an ISODate, which is what the streak rules take. */
export function habitFields(habit: Habit) {
  return {
    id: habit.id,
    userId: habit.userId,
    name: habit.name,
    description: habit.description,
    category: habit.category,
    priority: habit.priority,
    schedule: habit.schedule,
    days: habit.days,
    dueTime: habit.dueTime,
    startDate: isoDate(habit.startDate),
    visibility: habit.visibility,
    status: habit.status,
    remindDayBefore: habit.remindDayBefore,
    inDailySummary: habit.inDailySummary,
    createdAt: habit.createdAt,
  };
}

export type HabitView = ReturnType<typeof habitFields> & {
  streak: number;
  bestStreak: number;
  layer: Layer;
  doneToday: boolean;
};

/** A habit as the API returns it: the stored fields plus the streak numbers computed from its check-ins. */
export function habitView(
  habit: Habit,
  done: ReadonlySet<ISODate>,
  today: ISODate,
): HabitView {
  const fields = habitFields(habit);
  const streak = currentStreak(fields, done, today);
  return {
    ...fields,
    streak,
    bestStreak: bestStreak(fields, done, today),
    layer: layerFor(streak),
    doneToday: done.has(today),
  };
}
