import { api, refreshAccessToken, setAccessToken } from "./client";
import { authResponseSchema, userSchema, type AuthResponse } from "./schemas";

export interface LoginInput {
  email: string;
  password: string;
  remember: boolean;
}

export interface RegisterInput {
  name: string;
  username: string;
  email: string;
  password: string;
}

function startSession(data: unknown): AuthResponse {
  const session = authResponseSchema.parse(data);
  setAccessToken(session.accessToken);
  return session;
}

export const authApi = {
  login: async (input: LoginInput) => startSession((await api.post("/auth/login", input)).data),
  register: async (input: RegisterInput) => startSession((await api.post("/auth/register", input)).data),
  logout: async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setAccessToken(null); // forget the token even if the request failed
    }
  },
  me: async () => userSchema.parse((await api.get("/users/me")).data),
  /** On page load: trade the refresh cookie for an access token. Resolves false when logged out. */
  restoreSession: async () => (await refreshAccessToken()) !== null,
  /** Full-page redirect: Google OAuth can't run inside an XHR. */
  googleUrl: () => `${api.defaults.baseURL}/auth/google`,
};
