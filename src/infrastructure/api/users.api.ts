import type { User, UserSettings } from "@/domain/entities";
import { api, setAccessToken } from "./client";
import { userSchema } from "./schemas";

export type ProfileInput = Partial<Pick<User, "name" | "username" | "email" | "bio" | "city"> & UserSettings>;

export const usersApi = {
  update: async (changes: ProfileInput) => userSchema.parse((await api.patch("/users/me", changes)).data),
  changePassword: async (currentPassword: string, newPassword: string) => {
    await api.patch("/users/me/password", { currentPassword, newPassword });
  },
  uploadAvatar: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return userSchema.parse((await api.post("/users/me/avatar", form)).data);
  },
  removeAvatar: async () => userSchema.parse((await api.delete("/users/me/avatar")).data),
  deleteAccount: async () => {
    await api.delete("/users/me");
    setAccessToken(null);
  },
};
