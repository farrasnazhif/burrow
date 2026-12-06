// Copied from burrow-fe/src/domain/streak.ts: the web app and the API must agree on every streak.
import { addDays, weekday, type ISODate } from './date';

export type Layer = 'TOPSOIL' | 'ROOTS' | 'FOSSIL' | 'CRYSTAL';
export type Milestone = Exclude<Layer, 'TOPSOIL'>;

/** The habit fields the streak rules need. A Prisma Habit with its startDate as an ISODate fits. */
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

/** The habit needs tending on this day: active and scheduled. */
export function isDue(
  habit: Scheduled & { status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED' },
  date: ISODate,
): boolean {
  return habit.status === 'ACTIVE' && isScheduled(habit, date);
}

/**
 * Consecutive scheduled days with a check-in, walking back from today.
 * Today still pending doesn't break the streak; days off the schedule are skipped.
 */
export function currentStreak(
  habit: Scheduled,
  done: ReadonlySet<ISODate>,
  today: ISODate,
): number {
  let day = today;
  if (!done.has(day)) day = addDays(day, -1);
  let streak = 0;
  for (; day >= habit.startDate; day = addDays(day, -1)) {
    if (!isScheduled(habit, day)) continue;
    if (!done.has(day)) break;
    streak++;
  }
  return streak;
}

/** Longest run of consecutive scheduled days with a check-in up to today, and the day it ended (null if none). */
export function bestRun(
  habit: Scheduled,
  done: ReadonlySet<ISODate>,
  today: ISODate,
): { length: number; end: ISODate | null } {
  let best = { length: 0, end: null as ISODate | null };
  let run = 0;
  for (let day = habit.startDate; day <= today; day = addDays(day, 1)) {
    if (!isScheduled(habit, day)) continue;
    if (done.has(day)) {
      run++;
      if (run > best.length) best = { length: run, end: day };
    } else if (day !== today) {
      run = 0;
    }
  }
  return best;
}

export const bestStreak = (
  habit: Scheduled,
  done: ReadonlySet<ISODate>,
  today: ISODate,
) => bestRun(habit, done, today).length;

export const LAYERS: { layer: Layer; name: string; from: number }[] = [
  { layer: 'TOPSOIL', name: 'Topsoil', from: 0 },
  { layer: 'ROOTS', name: 'Roots', from: 7 },
  { layer: 'FOSSIL', name: 'Fossil layer', from: 30 },
  { layer: 'CRYSTAL', name: 'Crystal cave', from: 100 },
];

export function layerFor(streak: number): Layer {
  return LAYERS.findLast((l) => streak >= l.from)!.layer;
}

/** The next layer to reach and how many days away it is, or null at the crystal cave. */
export function nextLayer(
  streak: number,
): { layer: Layer; name: string; inDays: number } | null {
  const next = LAYERS.find((l) => streak < l.from);
  return next
    ? { layer: next.layer, name: next.name, inDays: next.from - streak }
    : null;
}

/** The milestone crossed when a streak goes from `before` to `after`, if any. */
export function milestoneCrossed(
  before: number,
  after: number,
): Milestone | null {
  if (after <= before) return null;
  const layer = layerFor(after);
  return layer !== 'TOPSOIL' && layer !== layerFor(before) ? layer : null;
}

export type DayState = 'DONE' | 'MISSED' | 'TODAY' | 'REST' | 'AHEAD';

/** How one calendar day looks for a habit (the week strip, the month calendar and the 30-day numbers use it). */
export function dayState(
  habit: Scheduled,
  done: ReadonlySet<ISODate>,
  day: ISODate,
  today: ISODate,
): DayState {
  if (day > today) return 'AHEAD';
  if (!isScheduled(habit, day)) return 'REST';
  if (done.has(day)) return 'DONE';
  return day === today ? 'TODAY' : 'MISSED';
}
