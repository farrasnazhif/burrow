"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "@/domain/entities";
import { usersApi, type ProfileInput } from "@/infrastructure/api/users.api";
import { sessionKey } from "../auth/hooks";

/** Save profile fields or a single toggle. The session user updates at once, so the header avatar follows. */
export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: usersApi.update,
    onMutate: async (changes: ProfileInput) => {
      const previous = queryClient.getQueryData<User>(sessionKey);
      // Toggles flip instantly; profile text waits for the server (it may say the username is taken).
      const instant = Object.fromEntries(Object.entries(changes).filter(([, v]) => typeof v === "boolean" || /^\d\d:\d\d$/.test(String(v))));
      if (previous) queryClient.setQueryData(sessionKey, { ...previous, ...instant });
      return { previous };
    },
    onError: (_e, _v, context) => context?.previous && queryClient.setQueryData(sessionKey, context.previous),
    onSuccess: (user) => {
      queryClient.setQueryData(sessionKey, user);
      // Name, avatar and privacy show up on neighbor pages and the feed.
      return queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === "neighbors" || q.queryKey[0] === "feed" });
    },
  });
}

export function useChangePassword() {
  return useMutation({ mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => usersApi.changePassword(currentPassword, newPassword) });
}

function useAvatarMutation(fn: (file?: File) => Promise<User>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: (user) => queryClient.setQueryData(sessionKey, user) });
}
export const useUploadAvatar = () => useAvatarMutation((file) => usersApi.uploadAvatar(file!));
export const useRemoveAvatar = () => useAvatarMutation(() => usersApi.removeAvatar());

/** Deletes the account, forgets every cached query and leaves the session empty (AppShell redirects to /login). */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: usersApi.deleteAccount,
    onSuccess: () => {
      queryClient.setQueryData(sessionKey, null);
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] });
    },
  });
}
