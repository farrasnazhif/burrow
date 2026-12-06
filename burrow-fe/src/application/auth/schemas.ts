import { z } from "zod";

// Form rules shown inline under each field. The API validates the same rules again.

export const loginSchema = z.object({
  email: z.string().min(1, "Enter your email.").pipe(z.email("That email looks off. Check for a typo.")),
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean(),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Tell us your name.").max(60, "Keep it under 60 characters."),
    username: z.string().min(1, "Pick a username.").regex(/^[a-z0-9_]{3,20}$/, "3–20 lowercase letters, numbers or _"),
    email: z.string().min(1, "Enter your email.").pipe(z.email("That email looks off.")),
    password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string(),
    agree: z.boolean().refine((v) => v, "Please accept the terms to continue."),
  })
  .refine((f) => f.confirm === f.password, { path: ["confirm"], message: "Passwords don't match yet." });
export type RegisterForm = z.infer<typeof registerSchema>;
