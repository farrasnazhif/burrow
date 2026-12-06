import { beforeEach, describe, expect, it } from "bun:test";
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { api, ApiError, setAccessToken } from "./client";

// Fake server: /users/me only accepts the token "fresh"; /auth/refresh hands it out unless `refreshWorks` is off.
let refreshCalls = 0;
let refreshWorks = true;

const reply = (config: InternalAxiosRequestConfig, status: number, data: unknown) => {
  const response = { data, status, statusText: "", headers: {}, config };
  if (status >= 400) throw new AxiosError("fail", undefined, config, null, response);
  return Promise.resolve(response);
};

const fakeServer: AxiosAdapter = async (config) => {
  if (config.url?.endsWith("/auth/refresh")) {
    refreshCalls++;
    return refreshWorks ? reply(config, 200, { accessToken: "fresh" }) : reply(config, 401, { message: "Please log in again." });
  }
  const auth = config.headers.Authorization;
  return auth === "Bearer fresh" ? reply(config, 200, { ok: true }) : reply(config, 401, { message: "Please log in again." });
};
api.defaults.adapter = fakeServer;
axios.defaults.adapter = fakeServer; // the refresh call uses the bare axios instance

beforeEach(() => {
  refreshCalls = 0;
  refreshWorks = true;
  setAccessToken("expired");
});

describe("api client", () => {
  it("refreshes an expired access token and replays the request", async () => {
    const res = await api.get("/users/me");
    expect(res.data).toEqual({ ok: true });
    expect(refreshCalls).toBe(1);
  });

  it("refreshes only once for parallel 401s", async () => {
    await Promise.all([api.get("/users/me"), api.get("/users/me"), api.get("/users/me")]);
    expect(refreshCalls).toBe(1);
  });

  it("gives up with ApiError 401 when the refresh token is gone", async () => {
    refreshWorks = false;
    const error = await api.get("/users/me").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(401);
  });

  it("reads the error message of a failed file download (Blob body)", async () => {
    setAccessToken("fresh");
    api.defaults.adapter = async (config) =>
      reply(config, 404, new Blob([JSON.stringify({ message: "That file's body went missing." })], { type: "application/json" }));
    const error = await api.get("/attachments/x/download", { responseType: "blob" }).catch((e) => e);
    api.defaults.adapter = fakeServer;
    expect(error.message).toBe("That file's body went missing.");
  });

  it("does not try to refresh on auth endpoints (wrong password stays a 401)", async () => {
    await api.post("/auth/login").catch(() => {});
    expect(refreshCalls).toBe(0);
  });
});
