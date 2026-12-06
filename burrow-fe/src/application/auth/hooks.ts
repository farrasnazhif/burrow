"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@/domain/entities";
import { authApi } from "@/infrastructure/api/auth.api";
import { ApiError, hasAccessToken } from "@/infrastructure/api/client";

export const sessionKey = ["session"] as const;

/** The signed-in user, or null. On first load it trades the refresh cookie for an access token. */
async function loadSession(): Promise<User | null> {
  if (!hasAccessToken() && !(await authApi.restoreSession())) return null;
  try {
    return await authApi.me();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function useSession() {
  return useQuery({ queryKey: sessionKey, queryFn: loadSession, staleTime: Infinity });
}

/** The session user inside private pages (AppShell guarantees it exists). */
export function useCurrentUser(): User {
  const { data } = useSession();
  if (!data) throw new Error("useCurrentUser must be used inside AppShell");
  return data;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ user }) => queryClient.setQueryData(sessionKey, user),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: ({ user }) => queryClient.setQueryData(sessionKey, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      // Set the session to null first (AppShell watches it and redirects), then drop the previous user's cached data.
      queryClient.setQueryData(sessionKey, null);
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] });
    },
  });
}

/** Only follow same-site paths after login (no open redirects to other domains). */
export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/today";
}
