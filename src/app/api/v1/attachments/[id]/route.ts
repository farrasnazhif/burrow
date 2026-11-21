import { ownedAttachment } from "@/mock-api/attachments";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";

type Ctx = { params: Promise<{ id: string }> };

/** DELETE /attachments/:id: owner only. Also removes the stored file. */
export const DELETE = handle(async (req, { params }: Ctx) => {
  const attachment = ownedAttachment(req, (await params).id);
  db.attachments = db.attachments.filter((a) => a.id !== attachment.id);
  db.files.delete(attachment.id);
  return Response.json({ deleted: true });
});
