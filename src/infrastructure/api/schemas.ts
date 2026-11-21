import { z } from "zod";
import type { User } from "@/domain/entities";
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
