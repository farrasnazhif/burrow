import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { DomainError } from "@/domain/errors";

/** "/api/v1" hits the dummy API inside Next. Set NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1 for the real one. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

/** Every failed request becomes an ApiError, so the UI can check `error.status === 403` etc. */
export class ApiError extends DomainError {
  constructor(message: string, status: number, readonly field?: string) {
    super(message, status);
  }
}

// withCredentials sends the httpOnly refresh cookie to /auth/* (needed when the API is on another port).
export const api = axios.create({ baseURL: API_URL, withCredentials: true });

// The access token lives in memory only (never localStorage), as the auth design requires.
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const hasAccessToken = () => accessToken !== null;

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

/** POST /auth/refresh once, even if many requests hit 401 at the same time. Resolves null when the session is gone. */
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= axios
    .post<{ accessToken: string }>(`${API_URL}/auth/refresh`, null, { withCredentials: true })
    .then((res) => res.data.accessToken)
    .catch(() => null)
    .then((token) => {
      setAccessToken(token);
      refreshing = null;
      return token;
    });
  return refreshing;
}

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(undefined, async (error: AxiosError<{ message?: string | string[]; field?: string }>) => {
  const config = error.config as RetryableConfig | undefined;
  const status = error.response?.status ?? 0;

  // Access token expired: refresh once and replay the request. Auth endpoints never retry.
  if (status === 401 && config && !config._retried && !config.url?.startsWith("/auth/")) {
    config._retried = true;
    if (await refreshAccessToken()) return api(config);
  }

  let data = error.response?.data;
  // File downloads ask for a Blob, so their JSON error body arrives as a Blob too.
  if (typeof Blob !== "undefined" && (data as unknown) instanceof Blob) {
    data = await (data as unknown as Blob).text().then(JSON.parse).catch(() => undefined);
  }
  const message = Array.isArray(data?.message) ? data.message[0] : data?.message;
  throw new ApiError(message ?? (status ? "Something went wrong." : "Can't reach the burrow. Check your connection."), status, data?.field);
});
