import { addDays, startOfWeek } from "@/domain/date";
import { ValidationError } from "@/domain/errors";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { context } from "@/mock-api/stats";

/** GET /stats/heatmap?weeks=26: habits tended per day, starting on a Monday so columns are weeks. */
export const GET = handle((req) => {
  const user = requireUser(req);
  const weeks = Number(new URL(req.url).searchParams.get("weeks") ?? 26);
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 53) throw new ValidationError("weeks must be 1–53.", "weeks");
  const { today, habits } = context(user);
  const ids = new Set(habits.map((h) => h.id));
  const counts = new Map<string, number>();
  for (const c of db.checkIns) if (ids.has(c.habitId)) counts.set(c.date, (counts.get(c.date) ?? 0) + 1);

  const days = [];
  for (let d = addDays(startOfWeek(today), -7 * (weeks - 1)); d <= today; d = addDays(d, 1)) {
    days.push({ date: d, count: counts.get(d) ?? 0 });
  }
  return Response.json({ weeks, joined: user.createdAt.slice(0, 10), days });
});
