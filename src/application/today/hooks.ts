"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { habitsApi } from "@/infrastructure/api/habits.api";
import type { CheckInResult, FeedItem, HabitDetail, Today } from "@/infrastructure/api/schemas";
import { socialApi } from "@/infrastructure/api/social.api";
import { applyDetailCheckIn } from "../habits/detail";
import { habitKeys } from "../habits/hooks";
import { applyCheckIn } from "./today";

// Under habitKeys.all, so any habit change (create, edit, tend) refreshes the dashboard too.
export const todayKey = [...habitKeys.all, "today"] as const;
export const feedKey = ["feed"] as const;

export function useToday() {
  return useQuery({ queryKey: todayKey, queryFn: habitsApi.today });
}

/** Tend / untend with an optimistic update: the UI changes instantly and rolls back if the server says no. */
export function useCheckIn(onMilestone?: (result: CheckInResult, habitName: string) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, date, done }: { habitId: string; date: string; done: boolean; habitName: string }) =>
      habitsApi.checkIn(habitId, date, done),
    // Patch both screens that can tend: the dashboard and the habit's detail page.
    onMutate: async ({ habitId, done }) => {
      const detailKey = habitKeys.detail(habitId);
      await queryClient.cancelQueries({ queryKey: habitKeys.all });
      const previous = queryClient.getQueryData<Today>(todayKey);
      const previousDetail = queryClient.getQueryData<HabitDetail>(detailKey);
      if (previous) queryClient.setQueryData(todayKey, applyCheckIn(previous, habitId, done));
      if (previousDetail) queryClient.setQueryData(detailKey, applyDetailCheckIn(previousDetail, done));
      return { previous, previousDetail };
    },
    onError: (_error, { habitId }, context) => {
      if (context?.previous) queryClient.setQueryData(todayKey, context.previous);
      if (context?.previousDetail) queryClient.setQueryData(habitKeys.detail(habitId), context.previousDetail);
    },
    onSuccess: (result, { habitName }) => result.milestone && onMilestone?.(result, habitName),
    onSettled: () => queryClient.invalidateQueries({ queryKey: habitKeys.all }),
  });
}

export function useFeed() {
  return useQuery({ queryKey: feedKey, queryFn: () => socialApi.feed(4) });
}

/** Cheer toggle on a neighbor's win, optimistic like check-ins. */
export function useCheer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, on }: { habitId: string; on: boolean }) => socialApi.cheer(habitId, on),
    onMutate: async ({ habitId, on }) => {
      await queryClient.cancelQueries({ queryKey: feedKey });
      const previous = queryClient.getQueryData<FeedItem[]>(feedKey);
      queryClient.setQueryData<FeedItem[]>(feedKey, (items) =>
        items?.map((item) =>
          item.habit?.id === habitId && item.habit.cheered !== on
            ? { ...item, habit: { ...item.habit, cheered: on, cheers: item.habit.cheers + (on ? 1 : -1) } }
            : item,
        ),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => context?.previous && queryClient.setQueryData(feedKey, context.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: feedKey }),
  });
}
