import type { Habit } from "@/domain/entities";

const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_PLURAL = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

/** "21:00" → "9:00 PM" */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "Daily · 9:00 PM", "Mon, Wed, Fri", "Sundays". */
export function scheduleLabel(habit: Pick<Habit, "schedule" | "days" | "dueTime">): string {
  if (habit.schedule === "DAYS") {
    return habit.days.length === 1 ? DAY_PLURAL[habit.days[0]] : [...habit.days].sort((a, b) => a - b).map((d) => DAY_SHORT[d]).join(", ");
  }
  return habit.dueTime ? `Daily · ${formatTime(habit.dueTime)}` : "Daily";
}

/** "12 days", "4 weeks" for once-a-week habits, "—" for no streak. */
export function streakLabel(habit: Pick<Habit, "schedule" | "days">, streak: number): string {
  if (streak === 0) return "—";
  const weekly = habit.schedule === "DAYS" && habit.days.length === 1;
  const unit = weekly ? "week" : "day";
  return `${streak} ${unit}${streak === 1 ? "" : "s"}`;
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** 2_400_000 → "2.3 MB", 340_000 → "332 KB" (same 1024 base as the 5 MB limit). */
export function formatBytes(bytes: number): string {
  const MB = 1024 * 1024;
  return bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** "2 min ago", "1 hour ago", "3 days ago". */
export function timeAgo(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return plural(hours, "hour") + " ago";
  return plural(Math.round(hours / 24), "day") + " ago";
}

/** "2026-11-21" → "Saturday, 21 November" (the date is already the user's calendar day). */
export function longDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  const part = (opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
  return `${part({ weekday: "long" })}, ${part({ day: "numeric" })} ${part({ month: "long" })}`;
}

/** "2026-09-20" → "September" */
export function monthName(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
}

/** Morning / Afternoon / Evening for the greeting, in the user's timezone. */
export function partOfDay(timeZone: string, now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone }).format(now));
  return hour < 12 ? "Morning" : hour < 18 ? "Afternoon" : "Evening";
}

/** "2026-10-02" → "2 Oct" */
export function shortDate(date: string): string {
  return new Date(`${date.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** A timestamp relative to the user's today: "today", "yesterday" or "2 Nov". */
export function relativeDay(timestamp: string, today: string, timeZone: string): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(timestamp));
  if (day === today) return "today";
  const yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  return day === yesterday ? "yesterday" : shortDate(day);
}
