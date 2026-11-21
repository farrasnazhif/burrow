import { db } from "./db";

/** Cheer count on a habit and whether `viewerId` is one of the cheerers. */
export function cheerInfo(habitId: string, viewerId: string) {
  const cheers = db.cheers.filter((c) => c.habitId === habitId);
  return { cheers: cheers.length, cheered: cheers.some((c) => c.userId === viewerId) };
}
