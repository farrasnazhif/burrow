import { addDays, startOfWeek, weekday } from "@/domain/date";
import type { Category } from "@/domain/entities";
import type { Today, TodayHabit } from "@/infrastructure/api/schemas";

// Pure functions behind the dashboard. Every card is derived from the same `Today` data,
// so one optimistic check-in updates the ring, message, heatmap, weekly % and deepest dig together.

/** Apply a tend/untend to cached data before the server answers. Today counts toward the streak only when done. */
export function applyCheckIn(data: Today, habitId: string, done: boolean): Today {
  const todayIndex = weekday(data.date);
  return {
    ...data,
    habits: data.habits.map((h) => {
      if (h.id !== habitId || h.doneToday === done) return h;
      const streak = Math.max(0, h.streak + (done ? 1 : -1));
      const week = h.week.map((cell, i) => (i === todayIndex ? (done ? "DONE" : "TODAY") : cell));
      return { ...h, doneToday: done, streak, bestStreak: Math.max(h.bestStreak, streak), week };
    }),
  };
}

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** Wumbo's line in the greeting bubble. Never guilt-trips. */
export function wumboMessage(done: number, total: number): string {
  if (total === 0) return "Nothing due today. Wumbo's napping.";
  if (done === total) return "Every sprout tended. Nap time!";
  if (done > 0) return `${done} down, ${total - done} to go. Nice digging!`;
  const word = WORDS[total] ?? String(total);
  return total === 1 ? "Even I got up. One sprout is thirsty." : `Even I got up. ${word} sprouts are thirsty.`;
}

export function summarize(data: Today) {
  const due = data.habits.filter((h) => h.dueToday);
  const doneCount = due.filter((h) => h.doneToday).length;

  // This week: due cells from Monday up to today, per day and in total.
  const todayIndex = weekday(data.date);
  const monday = startOfWeek(data.date);
  const days = Array.from({ length: todayIndex + 1 }, (_, i) => {
    const cells = data.habits.map((h) => h.week[i]).filter((c) => c === "DONE" || c === "MISSED" || c === "TODAY");
    return { date: addDays(monday, i), due: cells.length, done: cells.filter((c) => c === "DONE").length };
  });
  const weekDue = days.reduce((n, d) => n + d.due, 0);
  const weekDone = days.reduce((n, d) => n + d.done, 0);

  const deepest = data.habits.reduce<TodayHabit | null>((top, h) => (!top || h.streak > top.streak ? h : top), null);
  // A streak that grows past the stored best is the new personal best.
  const best = data.personalBest;
  const personalBest = deepest && deepest.streak > (best?.days ?? 0) ? { days: deepest.streak, habitName: deepest.name, endedOn: data.date } : best;

  return {
    due,
    doneCount,
    total: due.length,
    message: wumboMessage(doneCount, due.length),
    allDone: due.length > 0 && doneCount === due.length,
    weekPercent: weekDue ? Math.round((weekDone / weekDue) * 100) : 0,
    days,
    deepest: deepest && deepest.streak > 0 ? deepest : null,
    personalBest,
  };
}

const TIPS: Record<Category, string> = {
  HEALTH: "Stack it: stretch right after you brush your teeth.",
  MIND: "Three lines in a journal is plenty. I write one.",
  LEARNING: "Ten pages a day is a whole book a month!",
  FITNESS: "Two push-ups is still a dig. Start there.",
  CUSTOM: "Your burrow, your rules. I just bring snacks.",
};

/** Tip for the first habit still waiting today (or any habit). */
export function wumboTip(data: Today): { text: string; category: Category } | null {
  const habit = data.habits.find((h) => h.dueToday && !h.doneToday) ?? data.habits[0];
  return habit ? { text: TIPS[habit.category], category: habit.category } : null;
}
