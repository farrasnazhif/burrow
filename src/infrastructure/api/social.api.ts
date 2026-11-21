import type { Category } from "@/domain/entities";
import { api } from "./client";
import { cheerSchema, feedSchema, followStateSchema, neighborListSchema, profileSchema } from "./schemas";

export interface NeighborParams {
  q?: string;
  following?: boolean;
  interest?: Category | null;
  sort?: "deep" | "active" | "name";
  page?: number;
  limit?: number;
}

export const socialApi = {
  feed: async (limit = 4) => feedSchema.parse((await api.get("/feed/neighbors", { params: { limit } })).data).items,
  cheer: async (habitId: string, on: boolean) => {
    const url = `/habits/${habitId}/cheer`;
    return cheerSchema.parse((on ? await api.post(url) : await api.delete(url)).data);
  },
  neighbors: async ({ q, following, interest, ...rest }: NeighborParams) => {
    const params = { ...rest, q: q || undefined, following: following || undefined, interest: interest ?? undefined };
    return neighborListSchema.parse((await api.get("/users", { params })).data);
  },
  profile: async (username: string) => profileSchema.parse((await api.get(`/users/${encodeURIComponent(username)}`)).data),
  follow: async (username: string, on: boolean) => {
    const url = `/users/${encodeURIComponent(username)}/follow`;
    return followStateSchema.parse((on ? await api.post(url) : await api.delete(url)).data);
  },
};
