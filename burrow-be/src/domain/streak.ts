// Copied from burrow-fe/src/domain/streak.ts. Step 3 brings over the rest of the file with its tests.
import { weekday, type ISODate } from './date';

export interface Scheduled {
  startDate: ISODate;
  schedule: 'DAILY' | 'DAYS';
  days: number[];
}

/** The habit's schedule includes this day (ignores status). Used for streak history. */
export function isScheduled(habit: Scheduled, date: ISODate): boolean {
  if (date < habit.startDate) return false;
  return habit.schedule === 'DAILY' || habit.days.includes(weekday(date));
}
