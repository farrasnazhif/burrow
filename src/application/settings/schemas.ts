import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Tell us your name.").max(60, "Keep it under 60 characters."),
  username: z.string().min(1, "Pick a username.").regex(/^[a-z0-9_]{3,20}$/, "3–20 lowercase letters, numbers or _"),
  email: z.string().min(1, "Enter your email.").pipe(z.email("That email looks off. Check for a typo.")),
  bio: z.string().trim().max(280, "Keep your bio under 280 characters."),
});
export type ProfileForm = z.infer<typeof profileSchema>;

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "Use at least 8 characters."),
});
export type PasswordForm = z.infer<typeof passwordSchema>;
