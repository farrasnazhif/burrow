"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { habitsApi, type HabitInput, type HabitListParams } from "@/infrastructure/api/habits.api";

/** Query keys in one place so mutations can invalidate everything about habits at once. */
export const habitKeys = {
  all: ["habits"] as const,
  list: (params: HabitListParams) => ["habits", "list", params] as const,
  detail: (id: string) => ["habits", "detail", id] as const,
  calendar: (id: string) => ["habits", "detail", id, "calendar"] as const,
  attachments: (id: string) => ["habits", "detail", id, "attachments"] as const,
};

export function useHabitList(params: HabitListParams) {
  // keepPreviousData: the table keeps showing the old page while the next one loads (no flicker).
  return useQuery({ queryKey: habitKeys.list(params), queryFn: () => habitsApi.list(params), placeholderData: keepPreviousData });
}

export function useHabit(id: string) {
  return useQuery({ queryKey: habitKeys.detail(id), queryFn: () => habitsApi.get(id), enabled: !!id });
}

export function useCalendar(id: string) {
  return useQuery({ queryKey: habitKeys.calendar(id), queryFn: () => habitsApi.calendar(id) });
}

export function useAttachments(habitId: string) {
  return useQuery({ queryKey: habitKeys.attachments(habitId), queryFn: () => habitsApi.attachments(habitId) });
}

export function useUploadAttachment(habitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => habitsApi.uploadAttachment(habitId, file),
    onSettled: () => queryClient.invalidateQueries({ queryKey: habitKeys.detail(habitId) }),
  });
}

export function useRemoveAttachment(habitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: habitsApi.removeAttachment,
    onSettled: () => queryClient.invalidateQueries({ queryKey: habitKeys.detail(habitId) }),
  });
}

export function useDeleteHabit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: habitsApi.remove,
    onSuccess: (_data, id) => {
      // Drop the deleted habit's own queries (refetching them would 404), refresh the rest.
      queryClient.removeQueries({ queryKey: habitKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: habitKeys.all });
    },
  });
}

/**
 * Create or update a habit, then upload any new files. Everything cached about habits is refreshed after,
 * because lists, today, stats and the detail page all show habit data.
 */
export function useSaveHabit(habitId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ input, files }: { input: HabitInput; files: File[] }) => {
      const habit = habitId ? await habitsApi.update(habitId, input) : await habitsApi.create(input);
      const uploads = await Promise.allSettled(files.map((f) => habitsApi.uploadAttachment(habit.id, f)));
      const failed = files.filter((_, i) => uploads[i].status === "rejected").map((f) => f.name);
      return { habit, failed };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: habitKeys.all }),
  });
}
