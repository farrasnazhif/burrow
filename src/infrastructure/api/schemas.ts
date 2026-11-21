import { z } from "zod";
import type { Attachment, Habit, User } from "@/domain/entities";
import { CATEGORIES } from "@/domain/entities";

// Responses are parsed with these before they reach the UI. `satisfies` keeps them in sync with domain types.

export const categorySchema = z.enum(CATEGORIES);
export const visibilitySchema = z.enum(["PUBLIC", "PRIVATE"]);

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  username: z.string(),
  name: z.string(),
  bio: z.string(),
  city: z.string(),
  avatarUrl: z.string().nullable(),
  interests: z.array(categorySchema),
  timezone: z.string(),
  createdAt: z.string(),
  notifyDueTomorrow: z.boolean(),
  notifyDailySummary: z.boolean(),
  dailySummaryTime: z.string(),
  notifyWeekly: z.boolean(),
  notifyMilestones: z.boolean(),
  notifyCheers: z.boolean(),
  defaultVisibility: visibilitySchema,
  showInNeighbors: z.boolean(),
  allowCheers: z.boolean(),
}) satisfies z.ZodType<User>;

export const authResponseSchema = z.object({ accessToken: z.string(), user: userSchema });
export type AuthResponse = z.infer<typeof authResponseSchema>;

export const habitSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  description: z.string(),
  category: categorySchema,
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  schedule: z.enum(["DAILY", "DAYS"]),
  days: z.array(z.number().int().min(0).max(6)),
  dueTime: z.string().nullable(),
  startDate: z.string(),
  visibility: visibilitySchema,
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]),
  remindDayBefore: z.boolean(),
  inDailySummary: z.boolean(),
  createdAt: z.string(),
}) satisfies z.ZodType<Habit>;

/** A habit as the API returns it: the stored fields plus computed streak numbers. */
export const habitViewSchema = habitSchema.extend({
  streak: z.number(),
  bestStreak: z.number(),
  layer: z.enum(["TOPSOIL", "ROOTS", "FOSSIL", "CRYSTAL"]),
  doneToday: z.boolean(),
});
export type HabitView = z.infer<typeof habitViewSchema>;

export const habitListSchema = z.object({
  items: z.array(habitViewSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  counts: z.object({ ACTIVE: z.number(), PAUSED: z.number(), ARCHIVED: z.number() }),
});
export type HabitList = z.infer<typeof habitListSchema>;

export const attachmentSchema = z.object({
  id: z.string(),
  habitId: z.string(),
  name: z.string(),
  mimeType: z.string(),
  size: z.number(),
  createdAt: z.string(),
}) satisfies z.ZodType<Attachment>;

export const weekCellSchema = z.enum(["DONE", "MISSED", "TODAY", "REST", "AHEAD"]);
export type WeekCell = z.infer<typeof weekCellSchema>;

export const todayHabitSchema = habitViewSchema.extend({ dueToday: z.boolean(), week: z.array(weekCellSchema).length(7) });
export type TodayHabit = z.infer<typeof todayHabitSchema>;

export const todaySchema = z.object({
  date: z.string(),
  habits: z.array(todayHabitSchema),
  personalBest: z.object({ days: z.number(), habitName: z.string(), endedOn: z.string() }).nullable(),
});
export type Today = z.infer<typeof todaySchema>;

export const checkInResultSchema = z.object({
  habitId: z.string(),
  date: z.string(),
  done: z.boolean(),
  streak: z.number(),
  bestStreak: z.number(),
  layer: z.enum(["TOPSOIL", "ROOTS", "FOSSIL", "CRYSTAL"]),
  milestone: z.enum(["ROOTS", "FOSSIL", "CRYSTAL"]).nullable(),
});
export type CheckInResult = z.infer<typeof checkInResultSchema>;

export const cheerSchema = z.object({ cheers: z.number(), cheered: z.boolean() });

export const feedSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      at: z.string(),
      user: z.object({ username: z.string(), name: z.string(), avatarUrl: z.string().nullable() }),
      habit: z.object({ id: z.string(), name: z.string(), cheers: z.number(), cheered: z.boolean() }).nullable(),
    }),
  ),
});
export type FeedItem = z.infer<typeof feedSchema>["items"][number];

/** GET /habits/:id: the view plus the numbers on the detail page's pinned notes. */
export const habitDetailSchema = habitViewSchema.extend({
  today: z.string(),
  totalTended: z.number(),
  last30: z.object({ done: z.number(), due: z.number() }),
  attachmentCount: z.number(),
});
export type HabitDetail = z.infer<typeof habitDetailSchema>;

export const calendarSchema = z.object({
  month: z.string(),
  days: z.array(z.object({ date: z.string(), state: weekCellSchema })),
});
export type Calendar = z.infer<typeof calendarSchema>;

export const attachmentListSchema = z.object({ items: z.array(attachmentSchema) });

export const neighborSchema = z.object({
  username: z.string(),
  name: z.string(),
  city: z.string(),
  bio: z.string(),
  avatarUrl: z.string().nullable(),
  interests: z.array(categorySchema),
  habitCount: z.number(),
  deepestDig: z.number(),
  tendedThisMonth: z.number(),
  followers: z.number(),
  following: z.boolean(),
});
export type Neighbor = z.infer<typeof neighborSchema>;

export const neighborListSchema = z.object({ items: z.array(neighborSchema), total: z.number(), page: z.number(), limit: z.number() });
export type NeighborList = z.infer<typeof neighborListSchema>;

export const publicHabitSchema = habitSchema
  .pick({ id: true, name: true, category: true, schedule: true, days: true, dueTime: true })
  .extend({ streak: z.number(), doneToday: z.boolean(), week: z.array(weekCellSchema).length(7), cheers: z.number(), cheered: z.boolean() });
export type PublicHabit = z.infer<typeof publicHabitSchema>;

export const profileSchema = neighborSchema.omit({ following: true }).extend({
  createdAt: z.string(),
  allowCheers: z.boolean(),
  isMe: z.boolean(),
  following: z.boolean(),
  habits: z.array(publicHabitSchema),
  wins: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      at: z.string(),
      habit: z.object({ name: z.string(), category: categorySchema }).nullable(),
    }),
  ),
});
export type Profile = z.infer<typeof profileSchema>;

export const followStateSchema = z.object({ following: z.boolean(), followers: z.number() });

export const statsRangeSchema = z.enum(["week", "month", "year"]);
export type StatsRange = z.infer<typeof statsRangeSchema>;

export const statsSummarySchema = z.object({
  range: statsRangeSchema,
  from: z.string(),
  to: z.string(),
  tended: z.number(),
  done: z.number(),
  due: z.number(),
  deepest: z.object({ habitName: z.string(), streak: z.number(), layer: z.enum(["TOPSOIL", "ROOTS", "FOSSIL", "CRYSTAL"]) }).nullable(),
  habits: z.object({ active: z.number(), paused: z.number(), archived: z.number(), tendedInRange: z.number() }),
  weekdays: z.array(z.object({ weekday: z.number(), done: z.number(), due: z.number() })),
});
export type StatsSummary = z.infer<typeof statsSummarySchema>;

export const statsSeriesSchema = z.object({
  range: statsRangeSchema,
  today: z.string(),
  points: z.array(z.object({ key: z.string(), done: z.number(), due: z.number() })),
});

export const statsCategoriesSchema = z.object({ items: z.array(z.object({ category: categorySchema, tended: z.number() })) });

export const heatmapSchema = z.object({ weeks: z.number(), joined: z.string(), days: z.array(z.object({ date: z.string(), count: z.number() })) });

export const leaderboardSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      category: categorySchema,
      streak: z.number(),
      bestStreak: z.number(),
      last30: z.object({ done: z.number(), due: z.number() }),
    }),
  ),
});
export type LeaderboardRow = z.infer<typeof leaderboardSchema>["items"][number];
