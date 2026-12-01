import { describe, expect, it } from "bun:test";
import { POST as login } from "@/app/api/v1/auth/login/route";
import { GET as avatarFile } from "@/app/api/v1/avatars/[id]/route";
import { DELETE as removeAvatar, POST as uploadAvatar } from "@/app/api/v1/users/me/avatar/route";
import { PATCH as changePassword } from "@/app/api/v1/users/me/password/route";
import { DELETE as deleteMe, PATCH as updateMe } from "@/app/api/v1/users/me/route";
import { db } from "./db";
import { DEMO_PASSWORD } from "./seed";

const ctx = {} as never;
const signIn = async (email: string, password = DEMO_PASSWORD) =>
  login(new Request("http://t", { method: "POST", body: JSON.stringify({ email, password }) }), ctx);
const auth = async (email: string) => ({ authorization: `Bearer ${(await (await signIn(email)).json()).accessToken}` });
const json = (method: string, body: unknown, headers: Record<string, string>) =>
  new Request("http://t", { method, headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) });
const photo = (name: string, type: string, size: number, headers: Record<string, string>) => {
  const form = new FormData();
  form.append("file", new File([new Uint8Array(size)], name, { type }));
  return new Request("http://t", { method: "POST", headers, body: form });
};

describe("settings", async () => {
  const fajar = await auth("fajar@burrow.local");

  it("updates profile and toggles; rejects a taken username (409) and bad input (400)", async () => {
    const res = await updateMe(json("PATCH", { bio: "Hi!", notifyCheers: true, dailySummaryTime: "07:00" }, fajar), ctx);
    expect(await res.json()).toMatchObject({ bio: "Hi!", notifyCheers: true, dailySummaryTime: "07:00" });
    const taken = await updateMe(json("PATCH", { username: "nadia" }, fajar), ctx);
    expect(taken.status).toBe(409);
    expect((await taken.json()).field).toBe("username");
    expect((await updateMe(json("PATCH", { dailySummaryTime: "25:00" }, fajar), ctx)).status).toBe(400);
  });

  it("changes the password only with the right current one", async () => {
    const wrong = await changePassword(json("PATCH", { currentPassword: "nope", newPassword: "newpassword" }, fajar), ctx);
    expect(wrong.status).toBe(400);
    expect((await changePassword(json("PATCH", { currentPassword: DEMO_PASSWORD, newPassword: "newpassword" }, fajar), ctx)).status).toBe(200);
    expect((await signIn("fajar@burrow.local", "newpassword")).status).toBe(200);
  });

  it("uploads (201), serves and removes an avatar; 400 for PDFs, 413 over 2 MB", async () => {
    const res = await uploadAvatar(photo("me.png", "image/png", 10, fajar), ctx);
    expect(res.status).toBe(201);
    const { avatarUrl, id } = await res.json();
    expect(avatarUrl).toStartWith(`/api/v1/avatars/${id}`);
    expect((await avatarFile(new Request("http://t"), { params: Promise.resolve({ id }) })).headers.get("content-type")).toBe("image/png");
    expect((await uploadAvatar(photo("cv.pdf", "application/pdf", 10, fajar), ctx)).status).toBe(400);
    expect((await uploadAvatar(photo("big.jpg", "image/jpeg", 3 * 1024 * 1024, fajar), ctx)).status).toBe(413);
    expect((await (await removeAvatar(new Request("http://t", { method: "DELETE", headers: fajar }), ctx)).json()).avatarUrl).toBeNull();
  });

  it("deletes the account with all its habits; the user can't log in again", async () => {
    const maya = await auth("maya@burrow.local");
    expect((await deleteMe(new Request("http://t", { method: "DELETE", headers: maya }), ctx)).status).toBe(200);
    expect(db.habits.some((h) => h.userId === "user-maya")).toBe(false);
    expect((await signIn("maya@burrow.local")).status).toBe(401);
  });
});
