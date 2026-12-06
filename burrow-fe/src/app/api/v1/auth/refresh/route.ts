import { REFRESH_COOKIE, rotateSession, toMe } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle, readCookie } from "@/mock-api/http";

export const POST = handle((req) => {
  const { userId, accessToken, setCookie } = rotateSession(readCookie(req, REFRESH_COOKIE));
  const user = db.users.find((u) => u.id === userId)!;
  return Response.json({ accessToken, user: toMe(user) }, { headers: { "Set-Cookie": setCookie } });
});
