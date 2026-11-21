import { api } from "./client";
import { cheerSchema, feedSchema } from "./schemas";

export const socialApi = {
  feed: async (limit = 4) => feedSchema.parse((await api.get("/feed/neighbors", { params: { limit } })).data).items,
  cheer: async (habitId: string, on: boolean) => {
    const url = `/habits/${habitId}/cheer`;
    return cheerSchema.parse((on ? await api.post(url) : await api.delete(url)).data);
  },
};
