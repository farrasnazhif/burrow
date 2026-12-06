import { z } from "zod";
import { CATEGORIES } from "@/domain/entities";

// Request body rules, like the API's CreateHabitDto / UpdateHabitDto (class-validator).
const fields = {
  name: z.string().trim().min(1, "Give your habit a name.").max(60, "Keep it under 60 characters."),
  description: z.string().trim().max(500),
  category: z.enum(CATEGORIES),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  schedule: z.enum(["DAILY", "DAYS"]),
  days: z.array(z.number().int().min(0).max(6)).max(7),
  dueTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM.").nullable(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
  remindDayBefore: z.boolean(),
  inDailySummary: z.boolean(),
};

export const needsDays = (b: { schedule?: string; days?: number[] }) => b.schedule !== "DAYS" || (b.days?.length ?? 0) > 0;
const daysRule = { path: ["days"], message: "Pick at least one day." };

export const CreateHabitBody = z
  .object({
    ...fields,
    description: fields.description.default(""),
    priority: fields.priority.default("MEDIUM"),
    schedule: fields.schedule.default("DAILY"),
    days: fields.days.default([]),
    dueTime: fields.dueTime.default(null),
    visibility: fields.visibility.optional(), // defaults to the user's setting
    remindDayBefore: fields.remindDayBefore.default(true),
    inDailySummary: fields.inDailySummary.default(true),
  })
  .refine(needsDays, daysRule);

// Partial: send only what changed. The days rule is checked on the merged habit in the route.
export const UpdateHabitBody = z.object({ ...fields, status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]) }).partial();
