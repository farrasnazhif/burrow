import type { Category, HabitStatus } from "@/domain/entities";
import { api } from "./client";
import { habitListSchema } from "./schemas";

export interface HabitListParams {
  q?: string;
  category?: Category | null;
  status?: HabitStatus | null;
  sort?: "streak" | "name" | "newest";
  page?: number;
  limit?: number;
}

export const habitsApi = {
  list: async ({ category, status, ...rest }: HabitListParams) => {
    // Leave out empty filters so the URL stays clean (axios drops undefined params).
    const params = { ...rest, category: category ?? undefined, status: status ?? undefined, q: rest.q || undefined };
    return habitListSchema.parse((await api.get("/habits", { params })).data);
  },
};
