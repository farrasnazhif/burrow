import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthRequest } from '../auth/current-user.decorator';
import type { Habit } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type HabitRequest = AuthRequest & { habit: Habit };

/**
 * For /habits/:id routes: 404 if the habit doesn't exist, 403 if it isn't the caller's.
 * Runs after the global JwtAuthGuard, so req.user is set. Leaves the habit on req.habit.
 */
@Injectable()
export class HabitOwnerGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<HabitRequest>();
    const habit = await this.prisma.habit.findUnique({
      where: { id: req.params.id as string },
    });
    if (!habit)
      throw new NotFoundException(
        "Wumbo dug everywhere but couldn't find that.",
      );
    if (habit.userId !== req.user.id) {
      throw new ForbiddenException(
        "This habit lives in someone else's burrow. Only its owner can change it.",
      );
    }
    req.habit = habit;
    return true;
  }
}

/** The habit HabitOwnerGuard loaded: `get(@OwnedHabit() habit: Habit)`. */
export const OwnedHabit = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Habit =>
    ctx.switchToHttp().getRequest<HabitRequest>().habit,
);
