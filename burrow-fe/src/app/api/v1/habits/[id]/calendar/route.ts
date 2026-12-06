import { ValidationError } from "@/domain/errors";
import { todayIn } from "@/domain/date";
import { dayState, doneDates, ownedHabit } from "@/mock-api/habits";
import { handle } from "@/mock-api/http";

type Ctx = { params: Promise<{ id: string }> };

/** GET /habits/:id/calendar?month=2026-11: one state per day of the month (defaults to this month). */
export const GET = handle(async (req, { params }: Ctx) => {
  const { user, habit } = ownedHabit(req, (await params).id);
  const today = todayIn(user.timezone);
  const month = new URL(req.url).searchParams.get("month") ?? today.slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new ValidationError("Use YYYY-MM.", "month");

  const [year, m] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const done = doneDates(habit.id);
  const days = Array.from({ length }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, "0")}`;
    return { date, state: dayState(habit, done, date, today) };
  });
  return Response.json({ month, days });
});
