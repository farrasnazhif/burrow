import { requireUser } from "@/mock-api/auth";
import { handle } from "@/mock-api/http";
import { buckets, context, doneDue, parseRange } from "@/mock-api/stats";

/** GET /stats/series?range=: completion per day (week, month) or per month (year). */
export const GET = handle((req) => {
  const user = requireUser(req);
  const range = parseRange(req);
  const { today, habits } = context(user);
  const points = buckets(range, today).map((b) => ({ key: b.key, ...doneDue(habits, b.from, b.to, today) }));
  return Response.json({ range, today, points });
});
