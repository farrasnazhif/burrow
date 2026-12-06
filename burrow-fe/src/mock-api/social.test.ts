import { describe, expect, it } from "bun:test";
import { POST as login } from "@/app/api/v1/auth/login/route";
import { DELETE as unfollow, POST as follow } from "@/app/api/v1/users/[username]/follow/route";
import { GET as profile } from "@/app/api/v1/users/[username]/route";
import { GET as search } from "@/app/api/v1/users/route";
import { db } from "./db";
import { DEMO_PASSWORD } from "./seed";

const ctx = {} as never;
const userCtx = (username: string) => ({ params: Promise.resolve({ username }) });
const auth = async (email: string) => {
  const res = await login(new Request("http://t", { method: "POST", body: JSON.stringify({ email, password: DEMO_PASSWORD }) }), ctx);
  return { authorization: `Bearer ${(await res.json()).accessToken}` };
};

describe("neighbors", async () => {
  const rafi = await auth("rafi@student.ac.id");
  const find = async (query: string) => (await search(new Request(`http://t/api/v1/users?${query}`, { headers: rafi }), ctx)).json();

  it("pages 6 at a time, deepest dig first, without me", async () => {
    const body = await find("");
    expect(body.total).toBe(9);
    expect(body.items).toHaveLength(6);
    expect(body.items[0]).toMatchObject({ username: "putri", deepestDig: 103 });
    expect(body.items.some((u: { username: string }) => u.username === "rafi")).toBe(false);
  });
  it("searches by name or @username, filters by interest and following", async () => {
    expect((await find("q=%40nadia")).items[0].name).toBe("Nadia Putri");
    expect((await find("q=santoso")).items[0].username).toBe("bima");
    expect((await find("interest=MIND")).total).toBe(3); // bima, ayu, putri
    expect((await find("following=true")).items.map((u: { username: string }) => u.username).sort()).toEqual(["bima", "nadia"]);
  });
  it("hides people who opted out of Neighbors", async () => {
    db.users.find((u) => u.username === "maya")!.showInNeighbors = false;
    expect((await find("q=maya")).total).toBe(0);
    expect((await profile(new Request("http://t", { headers: rafi }), userCtx("maya"))).status).toBe(404);
    db.users.find((u) => u.username === "maya")!.showInNeighbors = true;
  });

  it("profile shows public habits only, with stats", async () => {
    const body = await (await profile(new Request("http://t", { headers: rafi }), userCtx("nadia"))).json();
    expect(body.habits.map((h: { name: string }) => h.name)).not.toContain("Sleep by 11"); // private
    expect(body.habits).toHaveLength(5);
    expect(body).toMatchObject({ deepestDig: 45, followers: 128, following: true, isMe: false });
    expect(body.habits[0].week).toHaveLength(7);
  });

  it("follow / unfollow updates the count; following yourself is a 400", async () => {
    const req = (method: string) => new Request("http://t", { method, headers: rafi });
    expect(await (await follow(req("POST"), userCtx("sari"))).json()).toEqual({ following: true, followers: 42 });
    expect(await (await unfollow(req("DELETE"), userCtx("sari"))).json()).toEqual({ following: false, followers: 41 });
    expect((await follow(req("POST"), userCtx("rafi"))).status).toBe(400);
  });
});
