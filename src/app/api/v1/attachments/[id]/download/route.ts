import { NotFoundError } from "@/domain/errors";
import { ownedAttachment } from "@/mock-api/attachments";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";

type Ctx = { params: Promise<{ id: string }> };

/** GET /attachments/:id/download: the file itself, owner only. */
export const GET = handle(async (req, { params }: Ctx) => {
  const attachment = ownedAttachment(req, (await params).id);
  const body = db.files.get(attachment.id);
  if (!body) throw new NotFoundError("That file's body went missing.");
  return new Response(Buffer.from(body), {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(attachment.name)}"`,
    },
  });
});
