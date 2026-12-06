import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { TooLargeMessage } from '../common/too-large-message.interceptor';
import {
  ATTACHMENT_MAX_BYTES,
  attachmentError,
  TOO_BIG,
} from '../domain/attachments';
import type { Attachment, Habit } from '../generated/prisma/client';
import { HabitOwnerGuard, OwnedHabit } from '../habits/habit-owner.guard';
import {
  AttachmentOwnerGuard,
  OwnedAttachment,
} from './attachment-owner.guard';
import { AttachmentsService } from './attachments.service';

@Controller()
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  /** GET /habits/:id/attachments → { items }, newest first. Owner only. */
  @UseGuards(HabitOwnerGuard)
  @Get('habits/:id/attachments')
  list(@OwnedHabit() habit: Habit) {
    return this.attachments.list(habit);
  }

  /**
   * POST /habits/:id/attachments (multipart, field "file") → 201. Owner only.
   * Guards run before interceptors, so a stranger's upload is refused before it's read.
   */
  @UseGuards(HabitOwnerGuard)
  @UseInterceptors(
    new TooLargeMessage(TOO_BIG),
    FileInterceptor('file', {
      // No storage set: Multer keeps the file in memory and the service decides where it goes on disk.
      limits: { fileSize: ATTACHMENT_MAX_BYTES, files: 1 }, // over 5 MB → 413
      // Checks MIME type and extension together before the body is read (the size isn't known yet).
      fileFilter: (_req, file, accept) => {
        const problem = attachmentError({
          name: file.originalname,
          type: file.mimetype,
          size: 0,
        });
        if (problem)
          accept(
            new BadRequestException({
              message: problem.message,
              field: 'file',
            }),
            false,
          );
        else accept(null, true);
      },
    }),
  )
  @Post('habits/:id/attachments')
  upload(
    @OwnedHabit() habit: Habit,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.attachments.upload(habit, file);
  }

  /** GET /attachments/:id/download: the file itself. Owner only. */
  @UseGuards(AttachmentOwnerGuard)
  @Get('attachments/:id/download')
  download(@OwnedAttachment() attachment: Attachment) {
    return this.attachments.download(attachment);
  }

  /** DELETE /attachments/:id → { deleted: true }, file removed from disk. Owner only. */
  @UseGuards(AttachmentOwnerGuard)
  @Delete('attachments/:id')
  remove(@OwnedAttachment() attachment: Attachment) {
    return this.attachments.remove(attachment);
  }
}
