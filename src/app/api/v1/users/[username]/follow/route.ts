import { ValidationError } from "@/domain/errors";
import { requireUser } from "@/mock-api/auth";
import { db } from "@/mock-api/db";
import { handle } from "@/mock-api/http";
import { followerCount, isFollowing, visibleUser } from "@/mock-api/social";

type Ctx = { params: Promise<{ username: string }> };

async function target(req: Request, { params }: Ctx) {
  const me = requireUser(req);
  const user = visibleUser((await params).username, me.id);
  if (user.id === me.id) throw new ValidationError("You're already your own biggest fan.");
  return { me, user };
}
const state = (meId: string, userId: string) => ({ following: isFollowing(meId, userId), followers: followerCount(userId) });

/** POST /users/:username/follow (idempotent). */
export const POST = handle(async (req, ctx: Ctx) => {
  const { me, user } = await target(req, ctx);
  if (!isFollowing(me.id, user.id)) db.follows.push({ followerId: me.id, followingId: user.id });
  return Response.json(state(me.id, user.id), { status: 201 });
});

/** DELETE /users/:username/follow */
export const DELETE = handle(async (req, ctx: Ctx) => {
  const { me, user } = await target(req, ctx);
  db.follows = db.follows.filter((f) => !(f.followerId === me.id && f.followingId === user.id));
  return Response.json(state(me.id, user.id));
});
