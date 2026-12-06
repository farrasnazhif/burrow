import { api } from "./client";
import { heatmapSchema, leaderboardSchema, statsCategoriesSchema, statsSeriesSchema, statsSummarySchema, type StatsRange } from "./schemas";

export const statsApi = {
  summary: async (range: StatsRange) => statsSummarySchema.parse((await api.get("/stats/summary", { params: { range } })).data),
  series: async (range: StatsRange) => statsSeriesSchema.parse((await api.get("/stats/series", { params: { range } })).data),
  categories: async (range: StatsRange) => statsCategoriesSchema.parse((await api.get("/stats/categories", { params: { range } })).data).items,
  heatmap: async (weeks = 26) => heatmapSchema.parse((await api.get("/stats/heatmap", { params: { weeks } })).data),
  leaderboard: async () => leaderboardSchema.parse((await api.get("/stats/leaderboard")).data).items,
};
