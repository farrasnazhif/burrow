"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { StatsRange } from "@/infrastructure/api/schemas";
import { statsApi } from "@/infrastructure/api/stats.api";

// Under "habits" so tending or editing a habit refreshes the stats too.
const key = (...parts: unknown[]) => ["habits", "stats", ...parts];
const keep = { placeholderData: keepPreviousData };

export const useStatsSummary = (range: StatsRange) => useQuery({ queryKey: key("summary", range), queryFn: () => statsApi.summary(range), ...keep });
export const useStatsSeries = (range: StatsRange) => useQuery({ queryKey: key("series", range), queryFn: () => statsApi.series(range), ...keep });
export const useStatsCategories = (range: StatsRange) =>
  useQuery({ queryKey: key("categories", range), queryFn: () => statsApi.categories(range), ...keep });
export const useHeatmap = () => useQuery({ queryKey: key("heatmap"), queryFn: () => statsApi.heatmap(26) });
export const useLeaderboard = () => useQuery({ queryKey: key("leaderboard"), queryFn: statsApi.leaderboard });
