import { todayIn } from "@/domain/date";
import { ValidationError } from "@/domain/errors";
import { currentStreak, milestoneCrossed } from "@/domain/streak";
import { db } from "@/mock-api/db";
import { doneDates, habitView, ownedHabit } from "@/mock-api/habits";
import { handle } from "@/mock-api/http";

type Ctx = { params: Promise<{ id: string; date: string }> };

async function checkIn(req: Request, { params }: Ctx, tend: boolean) {
  const { id, date } = await params;
  const { user, habit } = ownedHabit(req, id);
  const today = todayIn(user.timezone);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today || date < habit.startDate) {
    throw new ValidationError("That day isn't in this habit's calendar.", "date");
  }
  if (habit.status !== "ACTIVE") throw new ValidationError("Resume this habit before tending it.");

  const before = currentStreak(habit, doneDates(id), today);
  const exists = db.checkIns.some((c) => c.habitId === id && c.date === date);
  if (tend && !exists) db.checkIns.push({ habitId: id, date }); // idempotent, like the unique (habitId, date) index
  if (!tend) db.checkIns = db.checkIns.filter((c) => !(c.habitId === id && c.date === date));

  const view = habitView(habit);
  // shortcut: the real API also queues the milestone email here.
  return Response.json({
    habitId: id,
    date,
    done: tend,
    streak: view.streak,
    bestStreak: view.bestStreak,
    layer: view.layer,
    milestone: milestoneCrossed(before, view.streak),
  });
}

/** PUT /habits/:id/check-ins/:date: tend. DELETE: untend. Owner only. */
export const PUT = handle((req, ctx: Ctx) => checkIn(req, ctx, true));
export const DELETE = handle((req, ctx: Ctx) => checkIn(req, ctx, false));
