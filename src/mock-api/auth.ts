import { randomBytes } from "node:crypto";
import { UnauthorizedError } from "@/domain/errors";
import { db, type UserRecord } from "./db";

const ACCESS_TTL_MS = 15 * 60 * 1000;
const DAY_MS = 86_400_000;
export const REFRESH_COOKIE = "burrow_refresh";

/** Issue a 15-minute access token and a 7-day (or 30-day "keep me logged in") refresh token. */
export function issueSession(userId: string, remember: boolean) {
  const now = Date.now();
  // shortcut: opaque random tokens instead of signed JWTs, the client treats both the same way.
  const accessToken = randomBytes(24).toString("hex");
  db.accessTokens.set(accessToken, { userId, expiresAt: now + ACCESS_TTL_MS });
  const refreshToken = randomBytes(32).toString("hex");
  const days = remember ? 30 : 7;
  db.refreshTokens.push({ token: refreshToken, userId, remember, expiresAt: now + days * DAY_MS, revokedAt: null });
  return { accessToken, setCookie: refreshCookie(refreshToken, days * 86_400) };
}

/** Swap a refresh token for a new session. Reusing a revoked token revokes every session of that user. */
export function rotateSession(token: string | null) {
  const record = db.refreshTokens.find((t) => t.token === token);
  if (!record || record.expiresAt < Date.now()) throw new UnauthorizedError();
  if (record.revokedAt) {
    db.refreshTokens.filter((t) => t.userId === record.userId).forEach((t) => (t.revokedAt ??= Date.now()));
    throw new UnauthorizedError();
  }
  record.revokedAt = Date.now();
  return { userId: record.userId, ...issueSession(record.userId, record.remember) };
}

export function revokeSession(token: string | null) {
  const record = db.refreshTokens.find((t) => t.token === token);
  if (record) record.revokedAt ??= Date.now();
}

/** Like the API's JwtAuthGuard: reads `Authorization: Bearer <token>` or throws 401. */
export function requireUser(req: Request): UserRecord {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const session = token ? db.accessTokens.get(token) : undefined;
  const user = session && session.expiresAt > Date.now() && db.users.find((u) => u.id === session.userId);
  if (!user) throw new UnauthorizedError();
  return user;
}

export function refreshCookie(token: string, maxAgeSeconds: number): string {
  // Secure is omitted because the dummy API runs on http://localhost.
  return `${REFRESH_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/api/v1/auth; Max-Age=${maxAgeSeconds}`;
}

export const clearRefreshCookie = () => refreshCookie("", 0);

/** The signed-in user's own view of their account (never includes the password hash). */
export function toMe({ passwordHash: _omit, ...user }: UserRecord) {
  return user;
}
