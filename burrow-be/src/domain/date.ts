// Copied from burrow-fe/src/domain/date.ts so the web app and the API agree on what "today" is.

/** A calendar day in the user's timezone, e.g. "2026-11-21". Compares correctly as a string. */
export type ISODate = string;

const DAY_MS = 86_400_000;
const toUTC = (d: ISODate) => Date.parse(`${d}T00:00:00Z`);

export function addDays(d: ISODate, n: number): ISODate {
  return new Date(toUTC(d) + n * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(d: ISODate): number {
  return (new Date(toUTC(d)).getUTCDay() + 6) % 7;
}

export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((toUTC(to) - toUTC(from)) / DAY_MS);
}

/** Monday of the week containing `d`. */
export function startOfWeek(d: ISODate): ISODate {
  return addDays(d, -weekday(d));
}

export function todayIn(timeZone = 'Asia/Jakarta', now = new Date()): ISODate {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** The user's local date and minutes since midnight, for "send at 08:00 their time". */
export function clockIn(
  timeZone: string,
  now = new Date(),
): { date: ISODate; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)!.value;
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    minutes: Number(part('hour')) * 60 + Number(part('minute')),
  };
}
