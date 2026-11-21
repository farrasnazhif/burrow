import { currentStreak, layerFor } from "@/domain/streak";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { doneDates } from "@/mock-api/habits";
import { handle } from "@/mock-api/http";
import { buckets, context, doneDue, parseRange, weekdayRates } from "@/mock-api/stats";

/** GET /stats/summary?range=week|month|year: the four pinned notes plus weekday rates for "Wumbo noticed". */
export const GET = handle((req) => {
  const user = requireUser(req);
  const range = parseRange(req);
  const { today, habits } = context(user);
  const span = buckets(range, today);
  const from = span[0].from;
  const ids = new Set(habits.map((h) => h.id));
  const inRange = db.checkIns.filter((c) => ids.has(c.habitId) && c.date >= from && c.date <= today);

  const active = habits.filter((h) => h.status === "ACTIVE");
  const deepest = active
    .map((h) => ({ habitName: h.name, streak: currentStreak(h, doneDates(h.id), today) }))
    .sort((a, b) => b.streak - a.streak)[0];

  return Response.json({
    range,
    from,
    to: today,
    tended: inRange.length,
    ...doneDue(habits, from, today, today),
    deepest: deepest && deepest.streak > 0 ? { ...deepest, layer: layerFor(deepest.streak) } : null,
    habits: {
      active: active.length,
      paused: habits.filter((h) => h.status === "PAUSED").length,
      archived: habits.filter((h) => h.status === "ARCHIVED").length,
      tendedInRange: new Set(inRange.map((c) => c.habitId)).size,
    },
    weekdays: weekdayRates(habits, today),
  });
});
