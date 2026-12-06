import { z } from "zod";
import { CATEGORIES } from "@/domain/entities";
import type { HabitInput } from "@/infrastructure/api/habits.api";

/** The Plant / Edit form. Same rules as the API, with the copy from the mockup. */
export const habitFormSchema = z
  .object({
    name: z.string().trim().min(1, "Give your habit a name.").max(60, "Keep it under 60 characters."),
    description: z.string().trim().max(500, "Keep it under 500 characters."),
    category: z.enum(CATEGORIES),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
    schedule: z.enum(["DAILY", "DAYS"]),
    days: z.array(z.number()),
    dueTime: z.string(), // "" = any time of day
    startDate: z.string().min(1, "Pick a start date."),
    visibility: z.enum(["PUBLIC", "PRIVATE"]),
    remindDayBefore: z.boolean(),
    inDailySummary: z.boolean(),
    status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]),
  })
  .refine((f) => f.schedule === "DAILY" || f.days.length > 0, { path: ["days"], message: "Pick at least one day." });

export type HabitFormValues = z.infer<typeof habitFormSchema>;

/** Form values → API body: empty time becomes null, days only matter for "Specific days". */
export function toHabitInput(values: HabitFormValues): HabitInput {
  return {
    ...values,
    dueTime: values.dueTime || null,
    days: values.schedule === "DAYS" ? [...values.days].sort((a, b) => a - b) : [],
  };
}
