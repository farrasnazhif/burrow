import { describe, expect, it } from "bun:test";
import { POST as login } from "@/app/api/v1/auth/login/route";
import { POST as logout } from "@/app/api/v1/auth/logout/route";
import { POST as refresh } from "@/app/api/v1/auth/refresh/route";
import { POST as register } from "@/app/api/v1/auth/register/route";
import { GET as me } from "@/app/api/v1/users/me/route";
import { todayIn } from "@/domain/date";
import { bestStreak, currentStreak } from "@/domain/streak";
import { db } from "./db";
import { DEMO_PASSWORD } from "./seed";

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://test/api", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
const cookieOf = (res: Response) => res.headers.get("set-cookie")!.split(";")[0];
const ctx = {} as never;

describe("seed matches the mockups", () => {
  const today = todayIn("Asia/Jakarta");
  const streakOf = (id: string) => {
    const habit = db.habits.find((h) => h.id === id)!;
    const done = new Set(db.checkIns.filter((c) => c.habitId === id).map((c) => c.date));
    return { current: currentStreak(habit, done, today), best: bestStreak(habit, done, today) };
  };

  it("gives Rafi 12 habits: 10 active, 1 paused, 1 archived", () => {
    const mine = db.habits.filter((h) => h.userId === "user-rafi");
    expect(mine.length).toBe(12);
    expect(mine.filter((h) => h.status === "ACTIVE").length).toBe(10);
  });
  it("has Read 10 pages one day away from the fossil layer", () => {
    expect(streakOf("rafi-2").current).toBe(29);
  });
  it("has the 41-day personal best on Drink 8 glasses", () => {
    expect(streakOf("rafi-6")).toEqual({ current: 20, best: 41 });
  });
  it("has 9 neighbors with Nadia's 45-day dig", () => {
    expect(db.users.length).toBe(10);
    expect(streakOf("nadia-1").current).toBe(45);
  });
});

describe("auth flow", () => {
  it("logs in the demo user and reads /users/me", async () => {
    const res = await login(post({ email: "rafi@student.ac.id", password: DEMO_PASSWORD }), ctx);
    expect(res.status).toBe(200);
    const { accessToken } = await res.json();
    const profile = await me(new Request("http://test", { headers: { authorization: `Bearer ${accessToken}` } }), ctx);
    expect((await profile.json()).username).toBe("rafi");
  });

  it("rejects a wrong password with 401", async () => {
    const res = await login(post({ email: "rafi@student.ac.id", password: "nope-nope" }), ctx);
    expect(res.status).toBe(401);
  });

  it("rejects /users/me without a token with 401", async () => {
    expect((await me(new Request("http://test"), ctx)).status).toBe(401);
  });

  it("registers, rejects duplicates with 409 and validates input with 400", async () => {
    const body = { name: "Tester", username: "tester_1", email: "tester@example.com", password: "longenough" };
    expect((await register(post(body), ctx)).status).toBe(201);
    const dup = await register(post(body), ctx);
    expect(dup.status).toBe(409);
    expect((await dup.json()).field).toBe("email");
    const short = await register(post({ ...body, email: "new@example.com", username: "new_one", password: "short" }), ctx);
    expect(short.status).toBe(400);
  });

  it("rotates refresh tokens and revokes everything when an old one is reused", async () => {
    const first = cookieOf(await login(post({ email: "nadia@burrow.local", password: DEMO_PASSWORD }), ctx));
    const rotated = await refresh(post(null, { cookie: first }), ctx);
    expect(rotated.status).toBe(200);
    const second = cookieOf(rotated);
    expect(second).not.toBe(first);

    expect((await refresh(post(null, { cookie: first }), ctx)).status).toBe(401); // reuse detected
    expect((await refresh(post(null, { cookie: second }), ctx)).status).toBe(401); // so the new one died too
  });

  it("logout revokes the refresh token", async () => {
    const cookie = cookieOf(await login(post({ email: "bima@burrow.local", password: DEMO_PASSWORD }), ctx));
    expect((await logout(post(null, { cookie }), ctx)).status).toBe(204);
    expect((await refresh(post(null, { cookie }), ctx)).status).toBe(401);
  });
});

import { GET as listHabits } from "@/app/api/v1/habits/route";

describe("GET /habits", () => {
  const asRafi = async (query: string) => {
    const login = await (await import("@/app/api/v1/auth/login/route")).POST(post({ email: "rafi@student.ac.id", password: DEMO_PASSWORD }), ctx);
    const { accessToken } = await login.json();
    return listHabits(new Request(`http://test/api/v1/habits?${query}`, { headers: { authorization: `Bearer ${accessToken}` } }), ctx);
  };

  it("pages 5 at a time, longest streak first, with status counts", async () => {
    const body = await (await asRafi("")).json();
    expect(body.items.length).toBe(5);
    expect(body.total).toBe(12);
    expect(body.items[0].name).toBe("Read 10 pages");
    expect(body.counts).toEqual({ ACTIVE: 10, PAUSED: 1, ARCHIVED: 1 });
  });
  it("searches, filters and sorts", async () => {
    expect((await (await asRafi("q=stretch")).json()).total).toBe(2);
    expect((await (await asRafi("category=MIND&status=ACTIVE")).json()).total).toBe(1);
    const page3 = await (await asRafi("sort=name&page=3")).json();
    expect(page3.items.map((h: { name: string }) => h.name)).toEqual(["Read 10 pages", "Stretch before bed"]);
  });
  it("rejects a bad query with 400 and no token with 401", async () => {
    expect((await asRafi("sort=random")).status).toBe(400);
    expect((await listHabits(new Request("http://test/api/v1/habits"), ctx)).status).toBe(401);
  });
});
