"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FeedItem, NeighborList, Profile } from "@/infrastructure/api/schemas";
import { socialApi, type NeighborParams } from "@/infrastructure/api/social.api";

export const socialKeys = {
  feed: ["feed"] as const,
  neighbors: ["neighbors"] as const,
  neighborList: (params: NeighborParams) => ["neighbors", "list", params] as const,
  profile: (username: string) => ["neighbors", "profile", username] as const,
};

export function useFeed() {
  return useQuery({ queryKey: socialKeys.feed, queryFn: () => socialApi.feed(4) });
}

export function useNeighbors(params: NeighborParams) {
  return useQuery({ queryKey: socialKeys.neighborList(params), queryFn: () => socialApi.neighbors(params), placeholderData: keepPreviousData });
}

export function useProfile(username: string) {
  return useQuery({ queryKey: socialKeys.profile(username), queryFn: () => socialApi.profile(username) });
}

/** Follow / unfollow, shown instantly on every neighbor card and the profile, then confirmed by the server. */
export function useFollow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ username, on }: { username: string; on: boolean }) => socialApi.follow(username, on),
    onMutate: async ({ username, on }) => {
      await queryClient.cancelQueries({ queryKey: socialKeys.neighbors });
      const snapshot = queryClient.getQueriesData({ queryKey: socialKeys.neighbors });
      const step = on ? 1 : -1;
      queryClient.setQueriesData<NeighborList>({ queryKey: [...socialKeys.neighbors, "list"] }, (list) =>
        list && {
          ...list,
          items: list.items.map((n) => (n.username === username && n.following !== on ? { ...n, following: on, followers: n.followers + step } : n)),
        },
      );
      queryClient.setQueryData<Profile>(socialKeys.profile(username), (p) =>
        p && p.following !== on ? { ...p, following: on, followers: p.followers + step } : p,
      );
      return { snapshot };
    },
    onError: (_e, _v, context) => context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data)),
    // Following changes whose wins appear on the dashboard feed.
    onSettled: () => queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === "neighbors" || q.queryKey[0] === "feed" }),
  });
}

/** Cheer toggle, shown instantly in the dashboard feed and on profiles. */
export function useCheer() {
  const queryClient = useQueryClient();
  const isCheerData = (q: { queryKey: readonly unknown[] }) => q.queryKey[0] === "feed" || q.queryKey[1] === "profile";
  return useMutation({
    mutationFn: ({ habitId, on }: { habitId: string; on: boolean }) => socialApi.cheer(habitId, on),
    onMutate: async ({ habitId, on }) => {
      await queryClient.cancelQueries({ predicate: isCheerData });
      const snapshot = queryClient.getQueriesData({ predicate: isCheerData });
      const flip = <T extends { cheered: boolean; cheers: number }>(h: T): T =>
        h.cheered === on ? h : { ...h, cheered: on, cheers: h.cheers + (on ? 1 : -1) };
      queryClient.setQueriesData<FeedItem[]>({ queryKey: socialKeys.feed }, (items) =>
        items?.map((item) => (item.habit?.id === habitId ? { ...item, habit: flip(item.habit) } : item)),
      );
      queryClient.setQueriesData<Profile>({ queryKey: [...socialKeys.neighbors, "profile"] }, (p) =>
        p && { ...p, habits: p.habits.map((h) => (h.id === habitId ? flip(h) : h)) },
      );
      return { snapshot };
    },
    onError: (_e, _v, context) => context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data)),
    onSettled: () => queryClient.invalidateQueries({ predicate: isCheerData }),
  });
}
