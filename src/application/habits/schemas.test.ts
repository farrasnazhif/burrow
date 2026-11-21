import { describe, expect, it } from "bun:test";
import { habitFormSchema, toHabitInput, type HabitFormValues } from "./schemas";

const values: HabitFormValues = {
  name: "Read 10 pages", description: "", category: "LEARNING", priority: "HIGH", schedule: "DAILY", days: [4, 0],
  dueTime: "", startDate: "2026-11-21", visibility: "PUBLIC", remindDayBefore: true, inDailySummary: true, status: "ACTIVE",
};

describe("habit form", () => {
  it("needs a name and, for specific days, at least one day", () => {
    expect(habitFormSchema.safeParse({ ...values, name: "  " }).error?.issues[0].message).toBe("Give your habit a name.");
    expect(habitFormSchema.safeParse({ ...values, schedule: "DAYS", days: [] }).error?.issues[0].message).toBe("Pick at least one day.");
  });
  it("turns an empty time into null and drops days for daily habits", () => {
    expect(toHabitInput(values)).toMatchObject({ dueTime: null, days: [] });
    expect(toHabitInput({ ...values, schedule: "DAYS", dueTime: "21:00" })).toMatchObject({ dueTime: "21:00", days: [0, 4] });
  });
});
