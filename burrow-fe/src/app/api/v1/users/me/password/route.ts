import { z } from "zod";
import { ValidationError } from "@/domain/errors";
import { requireUser } from "@/mock-api/auth";
import { handle, parseBody } from "@/mock-api/http";
import { hashPassword, verifyPassword } from "@/mock-api/password";

const ChangePassword = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "Use at least 8 characters."),
});

/** PATCH /users/me/password: 400 (not 401) on a wrong current password, so the client doesn't treat it as a dead session. */
export const PATCH = handle(async (req) => {
  const me = requireUser(req);
  const { currentPassword, newPassword } = await parseBody(req, ChangePassword);
  if (!verifyPassword(currentPassword, me.passwordHash)) {
    throw new ValidationError("That's not your current password.", "currentPassword");
  }
  me.passwordHash = hashPassword(newPassword);
  return Response.json({ updated: true });
});
