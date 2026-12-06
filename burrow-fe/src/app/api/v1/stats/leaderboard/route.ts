import { addDays } from "@/domain/date";
import { requireUser } from "@/mock-api/auth";
import { habitView } from "@/mock-api/habits";
import { handle } from "@/mock-api/http";
import { context, doneDue } from "@/mock-api/stats";

/** GET /stats/leaderboard: active habits by current streak, with best streak and 30-day rate. */
export const GET = handle((req) => {
  const user = requireUser(req);
  const { today, habits } = context(user);
  const items = habits
    .filter((h) => h.status === "ACTIVE")
    .map((h) => {
      const view = habitView(h);
      return { id: h.id, name: h.name, category: h.category, streak: view.streak, bestStreak: view.bestStreak, last30: doneDue([h], addDays(today, -29), today, today) };
    })
    .sort((a, b) => b.streak - a.streak || a.name.localeCompare(b.name));
  return Response.json({ items });
});
