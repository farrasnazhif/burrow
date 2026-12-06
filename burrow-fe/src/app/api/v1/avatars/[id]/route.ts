import { NotFoundError } from "@/domain/errors";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { avatarTypes } from "@/mock-api/avatars";

type Ctx = { params: Promise<{ id: string }> };

/** GET /avatars/:userId: public, like the real API's static /uploads/avatars/*. */
export const GET = handle(async (_req, { params }: Ctx) => {
  const { id } = await params;
  const body = db.files.get(`avatar-${id}`);
  if (!body) throw new NotFoundError();
  return new Response(Buffer.from(body), { headers: { "Content-Type": avatarTypes.get(id) ?? "image/jpeg", "Cache-Control": "private, max-age=3600" } });
});
