"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { habitsApi, type HabitListParams } from "@/infrastructure/api/habits.api";

/** Query keys in one place so mutations can invalidate everything about habits at once. */
export const habitKeys = {
  all: ["habits"] as const,
  list: (params: HabitListParams) => ["habits", "list", params] as const,
};

export function useHabitList(params: HabitListParams) {
  // keepPreviousData: the table keeps showing the old page while the next one loads (no flicker).
  return useQuery({ queryKey: habitKeys.list(params), queryFn: () => habitsApi.list(params), placeholderData: keepPreviousData });
}
