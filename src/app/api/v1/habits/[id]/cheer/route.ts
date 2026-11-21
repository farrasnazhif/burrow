import { ForbiddenError, NotFoundError } from "@/domain/errors";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { cheerInfo } from "@/mock-api/social";

type Ctx = { params: Promise<{ id: string }> };

/** Cheer someone else's public habit. Never your own, and only if the owner allows cheers. */
function cheerable(req: Request, habitId: string) {
  const user = requireUser(req);
  const habit = db.habits.find((h) => h.id === habitId);
  if (!habit || habit.visibility !== "PUBLIC") throw new NotFoundError();
  if (habit.userId === user.id) throw new ForbiddenError("Cheering your own habit? Wumbo admires the confidence, but no.");
  const owner = db.users.find((u) => u.id === habit.userId)!;
  if (!owner.allowCheers) throw new ForbiddenError(`${owner.name.split(" ")[0]} has cheers turned off.`);
  return { user, habit };
}

export const POST = handle(async (req, ctx: Ctx) => {
  const { user, habit } = cheerable(req, (await ctx.params).id);
  if (!db.cheers.some((c) => c.userId === user.id && c.habitId === habit.id)) db.cheers.push({ userId: user.id, habitId: habit.id });
  return Response.json(cheerInfo(habit.id, user.id), { status: 201 });
});

export const DELETE = handle(async (req, ctx: Ctx) => {
  const { user, habit } = cheerable(req, (await ctx.params).id);
  db.cheers = db.cheers.filter((c) => !(c.userId === user.id && c.habitId === habit.id));
  return Response.json(cheerInfo(habit.id, user.id));
});
