import { describe, expect, it } from "bun:test";
import { POST as login } from "@/app/api/v1/auth/login/route";
import { POST as upload } from "@/app/api/v1/habits/[id]/attachments/route";
import { GET as getHabit, PATCH as patchHabit } from "@/app/api/v1/habits/[id]/route";
import { POST as createHabit } from "@/app/api/v1/habits/route";
import { DEMO_PASSWORD } from "./seed";

const ctx = {} as never;
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) });

async function tokenFor(email: string) {
  const res = await login(new Request("http://t", { method: "POST", body: JSON.stringify({ email, password: DEMO_PASSWORD }) }), ctx);
  return { authorization: `Bearer ${(await res.json()).accessToken}` };
}
const json = (method: string, body: unknown, headers: Record<string, string>) =>
  new Request("http://t", { method, headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) });
const fileUpload = (file: File, headers: Record<string, string>) => {
  const form = new FormData();
  form.append("file", file);
  return new Request("http://t", { method: "POST", headers, body: form });
};

describe("habits CRUD", async () => {
  const rafi = await tokenFor("rafi@student.ac.id");
  const nadia = await tokenFor("nadia@burrow.local");
  const valid = { name: "Floss", category: "HEALTH", startDate: "2026-11-21" };

  it("creates with defaults → 201", async () => {
    const res = await createHabit(json("POST", valid, rafi), ctx);
    expect(res.status).toBe(201);
    const habit = await res.json();
    expect(habit).toMatchObject({ name: "Floss", priority: "MEDIUM", schedule: "DAILY", visibility: "PUBLIC", status: "ACTIVE", streak: 0 });
  });
  it("rejects missing name → 400, specific days without days → 400", async () => {
    expect((await createHabit(json("POST", { ...valid, name: " " }, rafi), ctx)).status).toBe(400);
    expect((await createHabit(json("POST", { ...valid, schedule: "DAYS", days: [] }, rafi), ctx)).status).toBe(400);
  });
  it("reads own habit 200, someone else's 403, missing 404", async () => {
    expect((await getHabit(new Request("http://t", { headers: rafi }), idCtx("rafi-2"))).status).toBe(200);
    expect((await getHabit(new Request("http://t", { headers: rafi }), idCtx("nadia-1"))).status).toBe(403);
    expect((await getHabit(new Request("http://t", { headers: rafi }), idCtx("nope"))).status).toBe(404);
  });
  it("updates as owner 200 (pause), as non-owner 403", async () => {
    const res = await patchHabit(json("PATCH", { status: "PAUSED", priority: "HIGH" }, rafi), idCtx("rafi-5"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "PAUSED", priority: "HIGH" });
    expect((await patchHabit(json("PATCH", { name: "Mine now" }, nadia), idCtx("rafi-5"))).status).toBe(403);
  });
});

describe("attachments upload", async () => {
  const rafi = await tokenFor("rafi@student.ac.id");
  const png = new File([new Uint8Array([137, 80, 78, 71])], "page.png", { type: "image/png" });

  it("uploads an image → 201", async () => {
    const res = await upload(fileUpload(png, rafi), idCtx("rafi-2"));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ name: "page.png", mimeType: "image/png", size: 4 });
  });
  it("without auth → 401", async () => {
    expect((await upload(fileUpload(png, {}), idCtx("rafi-2"))).status).toBe(401);
  });
  it("non-image → 400, over 5 MB → 413", async () => {
    const exe = new File(["MZ"], "setup.exe", { type: "application/octet-stream" });
    expect((await upload(fileUpload(exe, rafi), idCtx("rafi-2"))).status).toBe(400);
    const big = new File([new Uint8Array(6 * 1024 * 1024)], "scan.pdf", { type: "application/pdf" });
    expect((await upload(fileUpload(big, rafi), idCtx("rafi-2"))).status).toBe(413);
  });
});

import { PUT as tend, DELETE as untend } from "@/app/api/v1/habits/[id]/check-ins/[date]/route";
import { POST as cheer, DELETE as uncheer } from "@/app/api/v1/habits/[id]/cheer/route";
import { GET as today } from "@/app/api/v1/habits/today/route";
import { GET as feed } from "@/app/api/v1/feed/neighbors/route";
import { todayIn } from "@/domain/date";

describe("today, check-ins and cheers", async () => {
  const rafi = await tokenFor("rafi@student.ac.id");
  const nadia = await tokenFor("nadia@burrow.local");
  const date = todayIn("Asia/Jakarta");
  const dateCtx = (id: string, d = date) => ({ params: Promise.resolve({ id, date: d }) });
  const req = (method: string, headers: Record<string, string>) => new Request("http://t", { method, headers });

  it("lists active habits with week cells and the personal best", async () => {
    const body = await (await today(req("GET", rafi), ctx)).json();
    expect(body.date).toBe(date);
    expect(body.habits.every((h: { status: string }) => h.status === "ACTIVE")).toBe(true);
    expect(body.habits[0].week).toHaveLength(7);
    expect(body.personalBest).toMatchObject({ days: 41, habitName: "Drink 8 glasses" });
  });

  it("tending Read 10 pages on day 29 reaches the fossil layer; untending takes it back", async () => {
    const res = await tend(req("PUT", rafi), dateCtx("rafi-2"));
    expect(await res.json()).toMatchObject({ done: true, streak: 30, layer: "FOSSIL", milestone: "FOSSIL" });
    expect(await (await tend(req("PUT", rafi), dateCtx("rafi-2"))).json()).toMatchObject({ streak: 30, milestone: null }); // idempotent
    expect(await (await untend(req("DELETE", rafi), dateCtx("rafi-2"))).json()).toMatchObject({ done: false, streak: 29, milestone: null });
  });

  it("refuses future dates (400) and other people's habits (403)", async () => {
    expect((await tend(req("PUT", rafi), dateCtx("rafi-2", "2999-01-01"))).status).toBe(400);
    expect((await tend(req("PUT", nadia), dateCtx("rafi-2"))).status).toBe(403);
  });

  it("cheers a neighbor's public habit, never your own or a private one", async () => {
    expect(await (await cheer(req("POST", rafi), idCtx("nadia-1"))).json()).toEqual({ cheers: 25, cheered: true });
    expect(await (await uncheer(req("DELETE", rafi), idCtx("nadia-1"))).json()).toEqual({ cheers: 24, cheered: false });
    expect((await cheer(req("POST", rafi), idCtx("rafi-2"))).status).toBe(403);
    expect((await cheer(req("POST", rafi), idCtx("nadia-6"))).status).toBe(404); // Sleep by 11 is private
  });

  it("feed shows wins of people you follow (Nadia and Bima)", async () => {
    const { items } = await (await feed(new Request("http://t/api/v1/feed/neighbors?limit=10", { headers: rafi }), ctx)).json();
    expect(new Set(items.map((i: { user: { username: string } }) => i.user.username))).toEqual(new Set(["nadia", "bima"]));
    expect(items[0].text).toBe("tended Morning run · 45-day dig");
  });
});

import { GET as calendar } from "@/app/api/v1/habits/[id]/calendar/route";
import { GET as listFiles } from "@/app/api/v1/habits/[id]/attachments/route";
import { DELETE as deleteFile } from "@/app/api/v1/attachments/[id]/route";
import { GET as download } from "@/app/api/v1/attachments/[id]/download/route";
import { DELETE as deleteHabit } from "@/app/api/v1/habits/[id]/route";

describe("habit detail, calendar, attachments and delete", async () => {
  const rafi = await tokenFor("rafi@student.ac.id");
  const nadia = await tokenFor("nadia@burrow.local");
  const get = (headers: Record<string, string>, url = "http://t") => new Request(url, { headers });
  const del = (headers: Record<string, string>) => new Request("http://t", { method: "DELETE", headers });

  it("returns the pinned-note numbers", async () => {
    const habit = await (await getHabit(get(rafi), idCtx("rafi-2"))).json();
    expect(habit.today).toBe(todayIn("Asia/Jakarta"));
    expect(habit.totalTended).toBeGreaterThanOrEqual(29);
    expect(habit.last30.due).toBe(29); // today is still pending, so it doesn't count yet
  });

  it("returns one state per day of the month", async () => {
    const res = await calendar(get(rafi, "http://t?month=2026-02"), idCtx("rafi-2"));
    const body = await res.json();
    expect(body.days).toHaveLength(28);
    expect((await calendar(get(rafi, "http://t?month=2026-13"), idCtx("rafi-2"))).status).toBe(400);
  });

  it("lists, downloads and deletes attachments for the owner only", async () => {
    const { items } = await (await listFiles(get(rafi), idCtx("rafi-2"))).json();
    expect(items.map((a: { name: string }) => a.name)).toContain("reading-log-october.pdf");
    const file = await download(get(rafi), idCtx("att-3"));
    expect(file.headers.get("content-type")).toBe("application/pdf");
    expect((await file.text()).startsWith("%PDF")).toBe(true);
    expect((await download(get(nadia), idCtx("att-3"))).status).toBe(403);
    expect((await deleteFile(del(nadia), idCtx("att-3"))).status).toBe(403);
    expect((await deleteFile(del(rafi), idCtx("att-3"))).status).toBe(200);
    expect((await download(get(rafi), idCtx("att-3"))).status).toBe(404);
  });

  it("deletes a habit as owner (200), then it is gone (404); non-owner gets 403", async () => {
    expect((await deleteHabit(del(nadia), idCtx("rafi-9"))).status).toBe(403);
    expect((await deleteHabit(del(rafi), idCtx("rafi-9"))).status).toBe(200);
    expect((await getHabit(get(rafi), idCtx("rafi-9"))).status).toBe(404);
  });
});
