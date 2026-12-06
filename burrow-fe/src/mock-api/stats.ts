import { addDays, startOfWeek, todayIn, weekday, type ISODate } from "@/domain/date";
import { ValidationError } from "@/domain/errors";
import type { Habit } from "@/domain/entities";
import { db, type UserRecord } from "./db";
import { dayState, doneDates } from "./habits";

export type Range = "week" | "month" | "year";

export function parseRange(req: Request): Range {
  const range = new URL(req.url).searchParams.get("range") ?? "month";
  if (range !== "week" && range !== "month" && range !== "year") throw new ValidationError("range must be week, month or year.", "range");
  return range;
}

/** Calendar buckets for a range: days for week/month, months for year. Always ends today. */
export function buckets(range: Range, today: ISODate): { key: string; from: ISODate; to: ISODate }[] {
  if (range === "year") {
    const [y, m] = today.split("-").map(Number);
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(y, m - 12 + i, 1));
      const from = d.toISOString().slice(0, 10);
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
      return { key: from.slice(0, 7), from, to: last < today ? last : today };
    });
  }
  const from = range === "week" ? startOfWeek(today) : `${today.slice(0, 8)}01`;
  const days: { key: string; from: ISODate; to: ISODate }[] = [];
  for (let d = from; d <= today; d = addDays(d, 1)) days.push({ key: d, from: d, to: d });
  return days;
}

/**
 * Done vs due between two days. Habits still waiting today count as due, so today's numbers read "so far".
 * Paused/archived habits count their done days but never "missed" ones, so pausing doesn't sink your rate.
 */
export function doneDue(habits: Habit[], from: ISODate, to: ISODate, today: ISODate) {
  let done = 0;
  let due = 0;
  for (const h of habits) {
    const dates = doneDates(h.id);
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const state = dayState(h, dates, d, today);
      if (state === "DONE") (done++, due++);
      else if ((state === "MISSED" || state === "TODAY") && h.status === "ACTIVE") due++;
    }
  }
  return { done, due };
}

export function context(user: UserRecord) {
  return { today: todayIn(user.timezone), habits: db.habits.filter((h) => h.userId === user.id) };
}

/** Done/due per weekday (Mon = 0) over the last 12 weeks, for "Wumbo noticed". */
export function weekdayRates(habits: Habit[], today: ISODate) {
  const rows = Array.from({ length: 7 }, (_, weekdayIndex) => ({ weekday: weekdayIndex, done: 0, due: 0 }));
  for (let d = addDays(today, -83); d <= today; d = addDays(d, 1)) {
    const { done, due } = doneDue(habits, d, d, today);
    rows[weekday(d)].done += done;
    rows[weekday(d)].due += due;
  }
  return rows;
}
