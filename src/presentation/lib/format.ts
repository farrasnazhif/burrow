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
