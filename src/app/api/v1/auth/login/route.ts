import { z } from "zod";
import { UnauthorizedError } from "@/domain/errors";
import { issueSession, toMe } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle, parseBody } from "@/mock-api/http";
import { verifyPassword } from "@/mock-api/password";

const LoginBody = z.object({
  email: z.email(),
  password: z.string().min(1),
  remember: z.boolean().default(false),
});

export const POST = handle(async (req) => {
  const body = await parseBody(req, LoginBody);
  const user = db.users.find((u) => u.email === body.email.toLowerCase());
  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    throw new UnauthorizedError("That email and password don't match.");
  }
  const { accessToken, setCookie } = issueSession(user.id, body.remember);
  return Response.json({ accessToken, user: toMe(user) }, { headers: { "Set-Cookie": setCookie } });
});
