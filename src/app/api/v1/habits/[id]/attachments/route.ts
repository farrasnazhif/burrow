import { attachmentError } from "@/domain/attachments";
import { PayloadTooLargeError, ValidationError } from "@/domain/errors";
import { db, newId } from "@/mock-api/db";
import { ownedHabit } from "@/mock-api/habits";
import { handle } from "@/mock-api/http";

type Ctx = { params: Promise<{ id: string }> };

/** GET /habits/:id/attachments: newest first. */
export const GET = handle(async (req, { params }: Ctx) => {
  const { habit } = ownedHabit(req, (await params).id);
  const items = db.attachments.filter((a) => a.habitId === habit.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ items });
});

/** POST /habits/:id/attachments (multipart field "file"): 400 wrong type, 413 over 5 MB. */
export const POST = handle(async (req, { params }: Ctx) => {
  const { habit } = ownedHabit(req, (await params).id);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new ValidationError("Attach a file in the \"file\" field.", "file");

  const problem = attachmentError(file);
  if (problem?.status === 400) throw new ValidationError(problem.message, "file");
  if (problem?.status === 413) throw new PayloadTooLargeError(problem.message);

  // Like the real API, the stored name never comes from the user's file name.
  const attachment = { id: newId(), habitId: habit.id, name: file.name, mimeType: file.type, size: file.size, createdAt: new Date().toISOString() };
  db.attachments.push(attachment);
  db.files.set(attachment.id, new Uint8Array(await file.arrayBuffer()));
  return Response.json(attachment, { status: 201 });
});
