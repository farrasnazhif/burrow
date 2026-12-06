import { describe, expect, it } from "bun:test";
import { POST as login } from "@/app/api/v1/auth/login/route";
import { GET as categories } from "@/app/api/v1/stats/categories/route";
import { GET as heatmap } from "@/app/api/v1/stats/heatmap/route";
import { GET as leaderboard } from "@/app/api/v1/stats/leaderboard/route";
import { GET as series } from "@/app/api/v1/stats/series/route";
import { GET as summary } from "@/app/api/v1/stats/summary/route";
import { weekday } from "@/domain/date";
import { DEMO_PASSWORD } from "./seed";
import { buckets } from "./stats";

describe("stat buckets", () => {
  it("week runs Monday → today, month 1st → today", () => {
    expect(buckets("week", "2026-11-21").map((b) => b.key)).toEqual(["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21"]);
    expect(buckets("month", "2026-11-21")).toHaveLength(21);
  });
  it("year is the last 12 calendar months, the current one cut at today", () => {
    const year = buckets("year", "2026-11-21");
    expect(year.map((b) => b.key)).toEqual(["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
    expect(year[2]).toEqual({ key: "2026-02", from: "2026-02-01", to: "2026-02-28" });
    expect(year[11].to).toBe("2026-11-21");
  });
});

describe("stats routes", async () => {
  const res = await login(new Request("http://t", { method: "POST", body: JSON.stringify({ email: "rafi@student.ac.id", password: DEMO_PASSWORD }) }), {} as never);
  const headers = { authorization: `Bearer ${(await res.json()).accessToken}` };
  const get = async (fn: (r: Request, c: never) => Promise<Response> | Response, query = "") =>
    fn(new Request(`http://t/x?${query}`, { headers }), {} as never);

  it("summary counts the range and finds the deepest active dig", async () => {
    const body = await (await get(summary, "range=week")).json();
    expect(body.done).toBeLessThanOrEqual(body.due);
    expect(body.deepest).toMatchObject({ habitName: "Read 10 pages", streak: 29, layer: "ROOTS" });
    expect(body.habits).toMatchObject({ active: 10, paused: 1, archived: 1 });
    expect(body.weekdays).toHaveLength(7);
    expect((await get(summary, "range=decade")).status).toBe(400);
  });
  it("series has one point per bucket", async () => {
    expect((await (await get(series, "range=year")).json()).points).toHaveLength(12);
  });
  it("categories cover all five plants", async () => {
    const { items } = await (await get(categories, "range=month")).json();
    expect(items.map((i: { category: string }) => i.category)).toEqual(["HEALTH", "MIND", "LEARNING", "FITNESS", "CUSTOM"]);
  });
  it("heatmap starts on a Monday and ends today", async () => {
    const { days } = await (await get(heatmap, "weeks=26")).json();
    expect(weekday(days[0].date)).toBe(0);
    expect(days.length).toBeGreaterThan(175);
    expect((await get(heatmap, "weeks=99")).status).toBe(400);
  });
  it("leaderboard ranks active habits by current streak", async () => {
    const { items } = await (await get(leaderboard)).json();
    expect(items).toHaveLength(10);
    expect(items[0]).toMatchObject({ name: "Read 10 pages", streak: 29 });
  });
});
