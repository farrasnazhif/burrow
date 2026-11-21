import { CATEGORIES } from "@/domain/entities";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { buckets, context, parseRange } from "@/mock-api/stats";

/** GET /stats/categories?range=: times tended per category. */
export const GET = handle((req) => {
  const user = requireUser(req);
  const range = parseRange(req);
  const { today, habits } = context(user);
  const from = buckets(range, today)[0].from;
  const items = CATEGORIES.map((category) => {
    const ids = new Set(habits.filter((h) => h.category === category).map((h) => h.id));
    return { category, tended: db.checkIns.filter((c) => ids.has(c.habitId) && c.date >= from && c.date <= today).length };
  });
  return Response.json({ range, items });
});
