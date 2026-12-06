import { NotFoundError } from "@/domain/errors";
import { db } from "./db";
import { ownedHabit } from "./habits";

/** An attachment the signed-in user owns (through its habit): 404 if missing, 403 if not theirs. */
export function ownedAttachment(req: Request, id: string) {
  const attachment = db.attachments.find((a) => a.id === id);
  if (!attachment) throw new NotFoundError("That file isn't in the burrow anymore.");
  ownedHabit(req, attachment.habitId);
  return attachment;
}
