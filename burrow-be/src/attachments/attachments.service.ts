import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { extname, join } from 'node:path';
import type { Attachment, Habit } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** An attachment as the API returns it (never the path on disk). */
export const attachmentView = (a: Attachment) => ({
  id: a.id,
  habitId: a.habitId,
  name: a.name,
  mimeType: a.mimeType,
  size: a.size,
  createdAt: a.createdAt,
});

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Newest first. */
  async list(habit: Habit) {
    const items = await this.prisma.attachment.findMany({
      where: { habitId: habit.id },
      orderBy: { createdAt: 'desc' },
    });
    return { items: items.map(attachmentView) };
  }

  /** Saves an upload Multer already checked (type and size) to UPLOAD_DIR/attachments/<habitId>/<uuid>.<ext>. */
  async upload(habit: Habit, file: Express.Multer.File | undefined) {
    if (!file)
      throw new BadRequestException({
        message: 'Attach a file in the "file" field.',
        field: 'file',
      });

    // The name on disk is ours (a random uuid); the uploader's file name is only stored as text.
    const path = join(
      'attachments',
      habit.id,
      `${randomUUID()}${extname(file.originalname).toLowerCase()}`,
    );
    await mkdir(join(this.uploadDir(), 'attachments', habit.id), {
      recursive: true,
    });
    await writeFile(join(this.uploadDir(), path), file.buffer);

    const attachment = await this.prisma.attachment.create({
      data: {
        habitId: habit.id,
        name: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path,
      },
    });
    return attachmentView(attachment);
  }

  download(attachment: Attachment): StreamableFile {
    const file = join(this.uploadDir(), attachment.path);
    if (!existsSync(file))
      throw new NotFoundException("That file's body went missing.");
    return new StreamableFile(createReadStream(file), {
      type: attachment.mimeType,
      disposition: `attachment; filename="${encodeURIComponent(attachment.name)}"`,
    });
  }

  async remove(attachment: Attachment): Promise<{ deleted: true }> {
    await this.prisma.attachment.delete({ where: { id: attachment.id } });
    await rm(join(this.uploadDir(), attachment.path), { force: true });
    return { deleted: true };
  }

  private uploadDir() {
    return this.config.getOrThrow<string>('UPLOAD_DIR');
  }
}
