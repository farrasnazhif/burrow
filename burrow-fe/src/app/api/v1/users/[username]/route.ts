import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { isFollowing, publicHabit, userStats, visibleUser } from "@/mock-api/social";

type Ctx = { params: Promise<{ username: string }> };

/** GET /users/:username: public profile. Private habits are never included. */
export const GET = handle(async (req, { params }: Ctx) => {
  const me = requireUser(req);
  const user = visibleUser((await params).username, me.id);
  const habits = db.habits
    .filter((h) => h.userId === user.id && h.visibility === "PUBLIC" && h.status !== "ARCHIVED")
    .map((h) => publicHabit(h.id, me.id))
    .sort((a, b) => b.streak - a.streak);
  const wins = db.wins
    .filter((w) => w.userId === user.id)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5)
    .map((w) => {
      const habit = db.habits.find((h) => h.id === w.habitId && h.visibility === "PUBLIC");
      return { id: w.id, text: w.text, at: w.at, habit: habit ? { name: habit.name, category: habit.category } : null };
    });

  return Response.json({
    username: user.username,
    name: user.name,
    city: user.city,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    interests: user.interests,
    createdAt: user.createdAt,
    allowCheers: user.allowCheers,
    isMe: user.id === me.id,
    following: isFollowing(me.id, user.id),
    ...userStats(user),
    habits,
    wins,
  });
});
