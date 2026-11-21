import { z } from "zod";
import { ValidationError } from "@/domain/errors";
import { CATEGORIES } from "@/domain/entities";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { habitView } from "@/mock-api/habits";
import { handle } from "@/mock-api/http";

const ListQuery = z.object({
  q: z.string().trim().default(""),
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
  sort: z.enum(["streak", "name", "newest"]).default("streak"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(5),
});

/** GET /habits: the signed-in user's habits with search, filters, sort and pagination. */
export const GET = handle((req) => {
  const user = requireUser(req);
  const parsed = ListQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw new ValidationError(parsed.error.issues[0].message, parsed.error.issues[0].path.join("."));
  const { q, category, status, sort, page, limit } = parsed.data;

  const mine = db.habits.filter((h) => h.userId === user.id);
  const matches = mine
    .filter((h) => (!category || h.category === category) && (!status || h.status === status))
    .filter((h) => h.name.toLowerCase().includes(q.toLowerCase()))
    .map(habitView);

  if (sort === "streak") matches.sort((a, b) => b.streak - a.streak || a.name.localeCompare(b.name));
  if (sort === "name") matches.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "newest") matches.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // `counts` covers all of the user's habits (ignores filters) for the "12 habits · 10 active…" summary.
  const counts = { ACTIVE: 0, PAUSED: 0, ARCHIVED: 0 };
  mine.forEach((h) => counts[h.status]++);

  return Response.json({
    items: matches.slice((page - 1) * limit, page * limit),
    total: matches.length,
    page,
    limit,
    counts,
  });
});
