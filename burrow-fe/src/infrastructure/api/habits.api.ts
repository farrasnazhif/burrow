import type { Category, Habit, HabitStatus } from "@/domain/entities";
import { api } from "./client";
import {
  attachmentListSchema,
  attachmentSchema,
  calendarSchema,
  checkInResultSchema,
  habitDetailSchema,
  habitListSchema,
  habitViewSchema,
  todaySchema,
} from "./schemas";

export interface HabitListParams {
  q?: string;
  category?: Category | null;
  status?: HabitStatus | null;
  sort?: "streak" | "name" | "newest";
  page?: number;
  limit?: number;
}

/** The fields a user can set when planting or editing a habit. */
export type HabitInput = Pick<
  Habit,
  "name" | "description" | "category" | "priority" | "schedule" | "days" | "dueTime" | "startDate" | "visibility" | "remindDayBefore" | "inDailySummary"
> & { status?: HabitStatus };

export const habitsApi = {
  list: async ({ category, status, ...rest }: HabitListParams) => {
    // Leave out empty filters so the URL stays clean (axios drops undefined params).
    const params = { ...rest, category: category ?? undefined, status: status ?? undefined, q: rest.q || undefined };
    return habitListSchema.parse((await api.get("/habits", { params })).data);
  },
  get: async (id: string) => habitDetailSchema.parse((await api.get(`/habits/${id}`)).data),
  create: async (input: HabitInput) => habitViewSchema.parse((await api.post("/habits", input)).data),
  update: async (id: string, input: Partial<HabitInput>) => habitViewSchema.parse((await api.patch(`/habits/${id}`, input)).data),
  uploadAttachment: async (habitId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return attachmentSchema.parse((await api.post(`/habits/${habitId}/attachments`, form)).data);
  },
  today: async () => todaySchema.parse((await api.get("/habits/today")).data),
  /** Tend (done = true) or untend a habit on a calendar day. */
  checkIn: async (habitId: string, date: string, done: boolean) => {
    const url = `/habits/${habitId}/check-ins/${date}`;
    return checkInResultSchema.parse((done ? await api.put(url) : await api.delete(url)).data);
  },
  remove: async (id: string) => {
    await api.delete(`/habits/${id}`);
  },
  calendar: async (id: string, month?: string) =>
    calendarSchema.parse((await api.get(`/habits/${id}/calendar`, { params: { month } })).data),
  attachments: async (habitId: string) => attachmentListSchema.parse((await api.get(`/habits/${habitId}/attachments`)).data).items,
  removeAttachment: async (id: string) => {
    await api.delete(`/attachments/${id}`);
  },
  /** The file as a Blob (the request needs the auth header, so a plain <a href> can't download it). */
  downloadAttachment: async (id: string) => (await api.get<Blob>(`/attachments/${id}/download`, { responseType: "blob" })).data,
};
