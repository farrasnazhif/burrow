import { ValidationError } from "@/domain/errors";
import { UpdateHabitBody, needsDays } from "@/mock-api/habit-body";
import { db } from "@/mock-api/db";
import { habitDetail, habitView, ownedHabit } from "@/mock-api/habits";
import { handle, parseBody } from "@/mock-api/http";

type Ctx = { params: Promise<{ id: string }> };

/** GET /habits/:id: owner only (403), 404 if missing. Includes the detail page numbers. */
export const GET = handle(async (req, { params }: Ctx) => {
  const { habit } = ownedHabit(req, (await params).id);
  return Response.json(habitDetail(habit));
});

/** PATCH /habits/:id: update any field, including status (pause / archive). */
export const PATCH = handle(async (req, { params }: Ctx) => {
  const { habit } = ownedHabit(req, (await params).id);
  const changes = await parseBody(req, UpdateHabitBody);
  const merged = { ...habit, ...changes };
  if (!needsDays(merged)) throw new ValidationError("Pick at least one day.", "days");
  Object.assign(habit, changes, { days: merged.schedule === "DAYS" ? [...new Set(merged.days)].sort((a, b) => a - b) : [] });
  return Response.json(habitView(habit));
});

/** DELETE /habits/:id: removes the habit with its check-ins, attachments (and their files) and cheers. */
export const DELETE = handle(async (req, { params }: Ctx) => {
  const { habit } = ownedHabit(req, (await params).id);
  db.habits = db.habits.filter((h) => h.id !== habit.id);
  db.checkIns = db.checkIns.filter((c) => c.habitId !== habit.id);
  db.attachments.filter((a) => a.habitId === habit.id).forEach((a) => db.files.delete(a.id));
  db.attachments = db.attachments.filter((a) => a.habitId !== habit.id);
  db.cheers = db.cheers.filter((c) => c.habitId !== habit.id);
  db.wins = db.wins.filter((w) => w.habitId !== habit.id);
  return Response.json({ deleted: true });
});
