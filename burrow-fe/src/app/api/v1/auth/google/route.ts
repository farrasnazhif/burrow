import { issueSession } from "@/mock-api/auth";
import { handle } from "@/mock-api/http";

// The real API redirects to Google, then its callback sets the refresh cookie and redirects to the web app.
// shortcut: the dummy skips Google and signs in as the demo user Rafi.
export const GET = handle(() => {
  const { setCookie } = issueSession("user-rafi", false);
  return new Response(null, { status: 302, headers: { Location: "/today", "Set-Cookie": setCookie } });
});
