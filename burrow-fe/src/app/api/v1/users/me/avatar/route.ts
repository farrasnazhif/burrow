import { avatarError } from "@/domain/attachments";
import { PayloadTooLargeError, ValidationError } from "@/domain/errors";
import { requireUser, toMe } from "@/mock-api/auth";
import { avatarTypes } from "@/mock-api/avatars";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";

/** POST /users/me/avatar (multipart "file"): JPG/PNG/WebP ≤ 2 MB. 400 wrong type, 413 too big. */
export const POST = handle(async (req) => {
  const me = requireUser(req);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new ValidationError("Attach a photo in the \"file\" field.", "file");
  const problem = avatarError(file);
  if (problem?.status === 400) throw new ValidationError(problem.message, "file");
  if (problem?.status === 413) throw new PayloadTooLargeError(problem.message);

  db.files.set(`avatar-${me.id}`, new Uint8Array(await file.arrayBuffer()));
  // ?v= busts the browser cache when the photo changes under the same URL.
  me.avatarUrl = `/api/v1/avatars/${me.id}?v=${Date.now()}`;
  avatarTypes.set(me.id, file.type);
  return Response.json(toMe(me), { status: 201 });
});

/** DELETE /users/me/avatar: back to the initial. */
export const DELETE = handle((req) => {
  const me = requireUser(req);
  db.files.delete(`avatar-${me.id}`);
  me.avatarUrl = null;
  return Response.json(toMe(me));
});
