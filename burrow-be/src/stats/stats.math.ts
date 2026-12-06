// Ported from burrow-fe/src/mock-api/stats.ts, so the Stats page shows the same numbers on both APIs.
import { addDays, startOfWeek, weekday, type ISODate } from '../domain/date';
import { dayState, type Scheduled } from '../domain/streak';

export type Range = 'week' | 'month' | 'year';
export const RANGES: Range[] = ['week', 'month', 'year'];

/** A habit's schedule and status plus every day it was tended. */
export interface TrackedHabit extends Scheduled {
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  done: ReadonlySet<ISODate>;
}

/** Calendar buckets for a range: days for week/month, months for year. Always ends today. */
export function buckets(
  range: Range,
  today: ISODate,
): { key: string; from: ISODate; to: ISODate }[] {
  if (range === 'year') {
    const [y, m] = today.split('-').map(Number);
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(y, m - 12 + i, 1));
      const from = d.toISOString().slice(0, 10);
      const last = new Date(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
      )
        .toISOString()
        .slice(0, 10);
      return { key: from.slice(0, 7), from, to: last < today ? last : today };
    });
  }
  const from = range === 'week' ? startOfWeek(today) : `${today.slice(0, 8)}01`;
  const days: { key: string; from: ISODate; to: ISODate }[] = [];
  for (let d = from; d <= today; d = addDays(d, 1))
    days.push({ key: d, from: d, to: d });
  return days;
}

/**
 * Done vs due between two days. Habits still waiting today count as due, so today's numbers read "so far".
 * Paused/archived habits count their done days but never "missed" ones, so pausing doesn't sink your rate.
 */
export function doneDue(
  habits: TrackedHabit[],
  from: ISODate,
  to: ISODate,
  today: ISODate,
) {
  let done = 0;
  let due = 0;
  for (const h of habits) {
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const state = dayState(h, h.done, d, today);
      if (state === 'DONE') {
        done++;
        due++;
      } else if (
        (state === 'MISSED' || state === 'TODAY') &&
        h.status === 'ACTIVE'
      )
        due++;
    }
  }
  return { done, due };
}

/** Done/due per weekday (Mon = 0) over the last 12 weeks, for "Wumbo noticed". */
export function weekdayRates(habits: TrackedHabit[], today: ISODate) {
  const rows = Array.from({ length: 7 }, (_, i) => ({
    weekday: i,
    done: 0,
    due: 0,
  }));
  for (let d = addDays(today, -83); d <= today; d = addDays(d, 1)) {
    const { done, due } = doneDue(habits, d, d, today);
    rows[weekday(d)].done += done;
    rows[weekday(d)].due += due;
  }
  return rows;
}
