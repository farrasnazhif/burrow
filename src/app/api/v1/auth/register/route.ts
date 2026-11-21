import { z } from "zod";
import { ConflictError } from "@/domain/errors";
import { issueSession, toMe } from "@/mock-api/auth";
import { db, newId } from "@/mock-api/db";
import { handle, parseBody } from "@/mock-api/http";
import { hashPassword } from "@/mock-api/password";

const RegisterBody = z.object({
  name: z.string().trim().min(1, "Tell us your name.").max(60),
  username: z.string().regex(/^[a-z0-9_]{3,20}$/, "Use 3–20 lowercase letters, numbers or _."),
  email: z.email("That email looks off. Check for a typo."),
  password: z.string().min(8, "Use at least 8 characters."),
});

export const POST = handle(async (req) => {
  const body = await parseBody(req, RegisterBody);
  const email = body.email.toLowerCase();
  if (db.users.some((u) => u.email === email)) throw new ConflictError("That email already has a burrow. Try logging in.", "email");
  if (db.users.some((u) => u.username === body.username)) throw new ConflictError("That username is taken. Try another.", "username");

  const user = {
    id: newId(), email, username: body.username, name: body.name, bio: "", city: "", avatarUrl: null,
    interests: [], timezone: "Asia/Jakarta", createdAt: new Date().toISOString(), passwordHash: hashPassword(body.password),
    notifyDueTomorrow: true, notifyDailySummary: true, dailySummaryTime: "20:00", notifyWeekly: true,
    notifyMilestones: true, notifyCheers: false, defaultVisibility: "PUBLIC" as const, showInNeighbors: true, allowCheers: true,
  };
  db.users.push(user);
  const { accessToken, setCookie } = issueSession(user.id, false);
  return Response.json({ accessToken, user: toMe(user) }, { status: 201, headers: { "Set-Cookie": setCookie } });
});
