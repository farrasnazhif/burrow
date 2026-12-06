import { z } from "zod";
import { ConflictError } from "@/domain/errors";
import { clearRefreshCookie, requireUser, toMe } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle, parseBody } from "@/mock-api/http";

export const GET = handle((req) => Response.json(toMe(requireUser(req))));

// Like UpdateMeDto: every field optional, unknown keys stripped.
const UpdateMe = z
  .object({
    name: z.string().trim().min(1, "Tell us your name.").max(60),
    username: z.string().regex(/^[a-z0-9_]{3,20}$/, "Use 3–20 lowercase letters, numbers or _."),
    email: z.email("That email looks off. Check for a typo."),
    bio: z.string().trim().max(280, "Keep your bio under 280 characters."),
    city: z.string().trim().max(60),
    notifyDueTomorrow: z.boolean(),
    notifyDailySummary: z.boolean(),
    dailySummaryTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM."),
    notifyWeekly: z.boolean(),
    notifyMilestones: z.boolean(),
    notifyCheers: z.boolean(),
    defaultVisibility: z.enum(["PUBLIC", "PRIVATE"]),
    showInNeighbors: z.boolean(),
    allowCheers: z.boolean(),
  })
  .partial();

/** PATCH /users/me: profile and settings. 409 when the email or username belongs to someone else. */
export const PATCH = handle(async (req) => {
  const me = requireUser(req);
  const changes = await parseBody(req, UpdateMe);
  if (changes.email) changes.email = changes.email.toLowerCase();
  if (changes.email && db.users.some((u) => u.id !== me.id && u.email === changes.email)) {
    throw new ConflictError("That email already has a burrow.", "email");
  }
  if (changes.username && db.users.some((u) => u.id !== me.id && u.username === changes.username)) {
    throw new ConflictError("That username is taken. Try another.", "username");
  }
  Object.assign(me, changes);
  return Response.json(toMe(me));
});

/** DELETE /users/me: removes the account and everything in it, and ends the session. */
export const DELETE = handle((req) => {
  const me = requireUser(req);
  const habitIds = new Set(db.habits.filter((h) => h.userId === me.id).map((h) => h.id));
  db.attachments.filter((a) => habitIds.has(a.habitId)).forEach((a) => db.files.delete(a.id));
  db.attachments = db.attachments.filter((a) => !habitIds.has(a.habitId));
  db.checkIns = db.checkIns.filter((c) => !habitIds.has(c.habitId));
  db.cheers = db.cheers.filter((c) => c.userId !== me.id && !habitIds.has(c.habitId));
  db.wins = db.wins.filter((w) => w.userId !== me.id);
  db.habits = db.habits.filter((h) => h.userId !== me.id);
  db.follows = db.follows.filter((f) => f.followerId !== me.id && f.followingId !== me.id);
  db.refreshTokens = db.refreshTokens.filter((t) => t.userId !== me.id);
  for (const [token, session] of db.accessTokens) if (session.userId === me.id) db.accessTokens.delete(token);
  if (me.avatarUrl) db.files.delete(`avatar-${me.id}`);
  db.users = db.users.filter((u) => u.id !== me.id);
  return Response.json({ deleted: true }, { headers: { "Set-Cookie": clearRefreshCookie() } });
});
