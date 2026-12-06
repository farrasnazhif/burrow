import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  StreamableFile,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { compare, hash } from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { AVATAR_TYPES } from '../domain/attachments';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { UpdateMeDto } from './dto/update-me.dto';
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

  /** Profile and settings. 409 when the new email or username belongs to someone else. */
  async update(userId: string, dto: UpdateMeDto): Promise<Me> {
    const email = dto.email?.toLowerCase();
    if (
      email &&
      (await this.prisma.user.findFirst({
        where: { email, id: { not: userId } },
      }))
    ) {
      throw new ConflictException({
        message: 'That email already has a burrow.',
        field: 'email',
      });
    }
    if (
      dto.username &&
      (await this.prisma.user.findFirst({
        where: { username: dto.username, id: { not: userId } },
      }))
    ) {
      throw new ConflictException({
        message: 'That username is taken. Try another.',
        field: 'username',
      });
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { ...dto, email },
    });
    return this.toMe(user);
  }

  /** 400 (not 401) on a wrong current password, so the web app doesn't take it for an expired session. */
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ updated: true }> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    // Google-only accounts have no password, so any "current password" is wrong.
    if (
      !user.passwordHash ||
      !(await compare(dto.currentPassword, user.passwordHash))
    ) {
      throw new BadRequestException({
        message: "That's not your current password.",
        field: 'currentPassword',
      });
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hash(dto.newPassword, 10) },
    });
    return { updated: true };
  }

  /** Saves a checked photo to UPLOAD_DIR/avatars/<userId>/<uuid>.<ext> and removes the old one. */
  async setAvatar(
    userId: string,
    file: Express.Multer.File | undefined,
  ): Promise<Me> {
    if (!file)
      throw new BadRequestException({
        message: 'Attach a photo in the "file" field.',
        field: 'file',
      });

    const path = join(
      'avatars',
      userId,
      `${randomUUID()}${extname(file.originalname).toLowerCase()}`,
    );
    await mkdir(join(this.uploadDir(), 'avatars', userId), { recursive: true });
    await writeFile(join(this.uploadDir(), path), file.buffer);

    const before = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { avatarPath: path },
    });
    await this.removeFile(before.avatarPath);
    return this.toMe(user);
  }

  /** Back to the initial. */
  async removeAvatar(userId: string): Promise<Me> {
    const before = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { avatarPath: null },
    });
    await this.removeFile(before.avatarPath);
    return this.toMe(user);
  }

  /** GET /avatars/:userId: public, so <img> tags can load it without a token. */
  async avatarFile(userId: string): Promise<StreamableFile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarPath: true },
    });
    const file = user?.avatarPath && join(this.uploadDir(), user.avatarPath);
    if (!file || !existsSync(file))
      throw new NotFoundException(
        "Wumbo dug everywhere but couldn't find that.",
      );
    const ext = extname(file).slice(1);
    const type = Object.keys(AVATAR_TYPES).find((mime) =>
      AVATAR_TYPES[mime].includes(ext),
    );
    return new StreamableFile(createReadStream(file), { type });
  }

  /** Deletes the account; the database cascades to everything in it. Then the files go too. */
  async deleteAccount(userId: string): Promise<{ deleted: true }> {
    const habits = await this.prisma.habit.findMany({
      where: { userId },
      select: { id: true },
    });
    await this.prisma.user.delete({ where: { id: userId } });
    await rm(join(this.uploadDir(), 'avatars', userId), {
      recursive: true,
      force: true,
    });
    for (const habit of habits) {
      await rm(join(this.uploadDir(), 'attachments', habit.id), {
        recursive: true,
        force: true,
      });
    }
    return { deleted: true };
  }

  toMe(user: User): Me {
    return toMe(user, this.config.getOrThrow<string>('API_URL'));
  }

  private async removeFile(path: string | null) {
    if (path) await rm(join(this.uploadDir(), path), { force: true });
  }

  private uploadDir() {
    return this.config.getOrThrow<string>('UPLOAD_DIR');
  }
}
