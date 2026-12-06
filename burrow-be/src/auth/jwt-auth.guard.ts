import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthRequest } from './current-user.decorator';
import { IS_PUBLIC } from './public.decorator';

export interface AccessPayload {
  sub: string; // user id
  username: string;
}

/** Registered globally: every route needs `Authorization: Bearer <access token>` unless marked @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthRequest>();
    const [type, token] = req.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token)
      throw new UnauthorizedException('Please log in again.');

    try {
      const payload = await this.jwt.verifyAsync<AccessPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });
      // A deleted account's token is still signed for up to 15 minutes; refuse it now.
      if ((await this.prisma.user.count({ where: { id: payload.sub } })) === 0)
        throw new Error('account deleted');
      req.user = { id: payload.sub, username: payload.username };
      return true;
    } catch {
      // Expired or forged. The web app answers a 401 by calling /auth/refresh once.
      throw new UnauthorizedException('Please log in again.');
    }
  }
}
