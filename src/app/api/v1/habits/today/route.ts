import { addDays, startOfWeek, todayIn } from "@/domain/date";
import { bestRun, isDue, isScheduled } from "@/domain/streak";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { doneDates, habitView } from "@/mock-api/habits";
import { handle } from "@/mock-api/http";

/**
 * GET /habits/today: everything the dashboard needs in one call.
 * Each active habit comes with `dueToday` and 7 week cells (Mon–Sun): DONE · MISSED · TODAY (due, not yet) · REST · AHEAD.
 */
export const GET = handle((req) => {
  const user = requireUser(req);
  const today = todayIn(user.timezone);
  const monday = startOfWeek(today);
  const mine = db.habits.filter((h) => h.userId === user.id);

  const habits = mine
    .filter((h) => h.status === "ACTIVE")
    .map((h) => {
      const done = doneDates(h.id);
      const week = Array.from({ length: 7 }, (_, i) => {
        const day = addDays(monday, i);
        if (day > today) return "AHEAD";
        if (!isScheduled(h, day)) return "REST";
        if (done.has(day)) return "DONE";
        return day === today ? "TODAY" : "MISSED";
      });
      return { ...habitView(h), dueToday: isDue(h, today), week };
    });

  // Personal best across every habit, including paused and archived ones.
  let personalBest: { days: number; habitName: string; endedOn: string } | null = null;
  for (const h of mine) {
    const run = bestRun(h, doneDates(h.id), today);
    if (run.end && run.length > (personalBest?.days ?? 0)) personalBest = { days: run.length, habitName: h.name, endedOn: run.end };
  }

  return Response.json({ date: today, habits, personalBest });
});
