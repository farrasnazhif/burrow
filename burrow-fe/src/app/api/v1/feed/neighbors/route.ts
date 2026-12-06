import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { cheerInfo } from "@/mock-api/social";

/** GET /feed/neighbors?limit=4: recent wins of the people you follow, newest first. */
export const GET = handle((req) => {
  const user = requireUser(req);
  const limit = Math.min(20, Math.max(1, Number(new URL(req.url).searchParams.get("limit")) || 4));
  const following = new Set(db.follows.filter((f) => f.followerId === user.id).map((f) => f.followingId));

  const items = db.wins
    .filter((w) => following.has(w.userId))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit)
    .map((w) => {
      const author = db.users.find((u) => u.id === w.userId)!;
      const habit = db.habits.find((h) => h.id === w.habitId && h.visibility === "PUBLIC");
      return {
        id: w.id,
        text: w.text,
        at: w.at,
        user: { username: author.username, name: author.name, avatarUrl: author.avatarUrl },
        habit: habit ? { id: habit.id, name: habit.name, ...cheerInfo(habit.id, user.id) } : null,
      };
    });
  return Response.json({ items });
});
