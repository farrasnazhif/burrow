import { ValidationError } from "@/domain/errors";
import { UpdateHabitBody, needsDays } from "@/mock-api/habit-body";
import { habitView, ownedHabit } from "@/mock-api/habits";
import { handle, parseBody } from "@/mock-api/http";

type Ctx = { params: Promise<{ id: string }> };

/** GET /habits/:id: owner only (403), 404 if missing. */
export const GET = handle(async (req, { params }: Ctx) => {
  const { habit } = ownedHabit(req, (await params).id);
  return Response.json(habitView(habit));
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
