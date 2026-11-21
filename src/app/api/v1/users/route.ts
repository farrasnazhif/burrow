import { z } from "zod";
import { ValidationError } from "@/domain/errors";
import { CATEGORIES } from "@/domain/entities";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { isFollowing, userStats } from "@/mock-api/social";

const NeighborQuery = z.object({
  q: z.string().trim().default(""),
  following: z.enum(["true", "false"]).optional(),
  interest: z.enum(CATEGORIES).optional(),
  sort: z.enum(["deep", "active", "name"]).default("deep"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(6),
});

/** GET /users: search neighbors (only people who opted in to Neighbors, never yourself). */
export const GET = handle((req) => {
  const me = requireUser(req);
  const parsed = NeighborQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw new ValidationError(parsed.error.issues[0].message, parsed.error.issues[0].path.join("."));
  const { q, following, interest, sort, page, limit } = parsed.data;
  const query = q.toLowerCase().replace(/^@/, ""); // "@nadia" finds nadia

  const matches = db.users
    .filter((u) => u.id !== me.id && u.showInNeighbors)
    .filter((u) => !query || u.name.toLowerCase().includes(query) || u.username.includes(query))
    .filter((u) => !interest || u.interests.includes(interest))
    .filter((u) => following !== "true" || isFollowing(me.id, u.id))
    .map((u) => ({
      username: u.username,
      name: u.name,
      city: u.city,
      bio: u.bio,
      avatarUrl: u.avatarUrl,
      interests: u.interests,
      ...userStats(u),
      following: isFollowing(me.id, u.id),
    }));

  if (sort === "deep") matches.sort((a, b) => b.deepestDig - a.deepestDig || a.name.localeCompare(b.name));
  if (sort === "active") matches.sort((a, b) => b.habitCount - a.habitCount || a.name.localeCompare(b.name));
  if (sort === "name") matches.sort((a, b) => a.name.localeCompare(b.name));

  return Response.json({ items: matches.slice((page - 1) * limit, page * limit), total: matches.length, page, limit });
});
