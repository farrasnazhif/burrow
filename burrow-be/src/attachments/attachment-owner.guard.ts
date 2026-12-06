import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthRequest } from '../auth/current-user.decorator';
import type { Attachment } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type AttachmentRequest = AuthRequest & { attachment: Attachment };

/** For /attachments/:id routes: 404 if it's gone, 403 unless the caller owns its habit. Leaves it on req.attachment. */
@Injectable()
export class AttachmentOwnerGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AttachmentRequest>();
    const attachment = await this.prisma.attachment.findUnique({
      where: { id: req.params.id as string },
      include: { habit: { select: { userId: true } } },
    });
    if (!attachment)
      throw new NotFoundException("That file isn't in the burrow anymore.");
    if (attachment.habit.userId !== req.user.id) {
      throw new ForbiddenException(
        "This habit lives in someone else's burrow. Only its owner can change it.",
      );
    }
    req.attachment = attachment;
    return true;
  }
}

/** The attachment AttachmentOwnerGuard loaded. */
export const OwnedAttachment = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Attachment =>
    ctx.switchToHttp().getRequest<AttachmentRequest>().attachment,
);
