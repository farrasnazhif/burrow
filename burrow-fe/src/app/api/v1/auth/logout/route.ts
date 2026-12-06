import { clearRefreshCookie, REFRESH_COOKIE, revokeSession } from "@/mock-api/auth";
import { handle, readCookie } from "@/mock-api/http";

export const POST = handle((req) => {
  revokeSession(readCookie(req, REFRESH_COOKIE));
  return new Response(null, { status: 204, headers: { "Set-Cookie": clearRefreshCookie() } });
});
