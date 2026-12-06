import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { toMe, type Me } from './user.view';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async me(userId: string): Promise<Me> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    // The token is valid but the account was deleted since.
    if (!user) throw new UnauthorizedException('Please log in again.');
    return this.toMe(user);
  }

  toMe(user: User): Me {
    return toMe(user, this.config.getOrThrow<string>('API_URL'));
  }
}
