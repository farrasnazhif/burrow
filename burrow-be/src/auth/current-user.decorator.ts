import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Who is calling, taken from the access token by JwtAuthGuard. */
export interface AuthUser {
  id: string;
  username: string;
}

export type AuthRequest = Request & { user: AuthUser };

/** Injects the signed-in user into a route handler: `me(@CurrentUser() user: AuthUser)`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<AuthRequest>().user,
);
