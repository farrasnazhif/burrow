import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { createHash, randomUUID } from 'node:crypto';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { Me } from '../users/user.view';
import { UsersService } from '../users/users.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { GoogleProfile } from './google/google.strategy';
import type { AccessPayload } from './jwt-auth.guard';

const DAY_MS = 86_400_000;

interface RefreshPayload {
  sub: string;
  jti: string; // random id; only its sha256 is stored
}

/** What a successful register, login or refresh produces. The controller puts refreshToken in a cookie. */
export interface Session {
  accessToken: string;
  refreshToken: string;
  refreshMaxAgeMs: number; // how long the refresh cookie lives
  user: Me;
}

const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  async register(dto: RegisterDto): Promise<Session> {
    const email = dto.email.toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException({
        message: 'That email already has a burrow. Try logging in.',
        field: 'email',
      });
    }
    if (
      await this.prisma.user.findUnique({ where: { username: dto.username } })
    ) {
      throw new ConflictException({
        message: 'That username is taken. Try another.',
        field: 'username',
      });
    }
    const user = await this.prisma.user.create({
      data: {
        email,
        username: dto.username,
        name: dto.name,
        passwordHash: await hash(dto.password, 10),
      },
    });
    return this.startSession(user, false);
  }

  async login(dto: LoginDto): Promise<Session> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    // Same message for an unknown email and a wrong password, so nobody can probe which emails exist.
    // Google-only accounts have no password hash and can't log in this way.
    if (
      !user?.passwordHash ||
      !(await compare(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException("That email and password don't match.");
    }
    return this.startSession(user, dto.remember ?? false);
  }

  /**
   * Signs in with Google: the account with this Google id, else the account with this email (linked from now on),
   * else a new account without a password. Null when Google gave no verified email.
   */
  async loginWithGoogle(profile: GoogleProfile): Promise<Session | null> {
    const byGoogleId = await this.prisma.user.findUnique({
      where: { googleId: profile.googleId },
    });
    if (byGoogleId) return this.startSession(byGoogleId, false);
    // Linking by email is safe only because Google verified the address belongs to this person.
    if (!profile.email) return null;

    const byEmail = await this.prisma.user.findUnique({
      where: { email: profile.email },
    });
    const user = byEmail
      ? await this.prisma.user.update({
          where: { id: byEmail.id },
          data: { googleId: profile.googleId },
        })
      : await this.prisma.user.create({
          data: {
            email: profile.email,
            googleId: profile.googleId,
            username: await this.freeUsername(profile.email),
            name: (profile.name || profile.email.split('@')[0]).slice(0, 60),
          },
        });
    return this.startSession(user, false);
  }

  /** Swaps a refresh token for a new session. Reusing a revoked token revokes every session of that user. */
  async refresh(token: string | undefined): Promise<Session> {
    const jti = await this.readRefreshToken(token);
    const record = jti
      ? await this.prisma.refreshToken.findUnique({
          where: { tokenHash: sha256(jti) },
          include: { user: true },
        })
      : null;
    if (!record || record.expiresAt < new Date())
      throw new UnauthorizedException('Please log in again.');

    // Revoke only if still active, in one query, so two requests can't both use the same token.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) {
      // Already used: someone may have stolen it. End every session of this user.
      await this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Please log in again.');
    }
    return this.startSession(record.user, record.remember);
  }

  async logout(token: string | undefined): Promise<void> {
    const jti = await this.readRefreshToken(token);
    if (!jti) return;
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(jti), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async startSession(user: User, remember: boolean): Promise<Session> {
    const days = remember ? 30 : 7;
    const jti = randomUUID();
    const refreshMaxAgeMs = days * DAY_MS;
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(jti),
        remember,
        expiresAt: new Date(Date.now() + refreshMaxAgeMs),
      },
    });

    const access: AccessPayload = { sub: user.id, username: user.username };
    const refresh: RefreshPayload = { sub: user.id, jti };
    return {
      accessToken: await this.jwt.signAsync(access, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      }),
      refreshToken: await this.jwt.signAsync(refresh, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: `${days}d`,
      }),
      refreshMaxAgeMs,
      user: this.users.toMe(user),
    };
  }

  /** A username from the email's local part that follows the register rules: rafi.p@gmail.com → "rafip", then "rafip1"… */
  private async freeUsername(email: string): Promise<string> {
    const base = email
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 16)
      .padEnd(3, '_');
    for (let n = 0; ; n++) {
      const candidate = n === 0 ? base : `${base}${n}`;
      if (
        !(await this.prisma.user.findUnique({ where: { username: candidate } }))
      )
        return candidate;
    }
  }

  /** The token's jti, or null when it's missing, forged or expired. */
  private async readRefreshToken(
    token: string | undefined,
  ): Promise<string | null> {
    if (!token) return null;
    try {
      const payload = await this.jwt.verifyAsync<RefreshPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      return payload.jti;
    } catch {
      return null;
    }
  }
}
