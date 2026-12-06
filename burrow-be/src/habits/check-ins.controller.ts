import { Controller, Delete, Param, Put, UseGuards } from '@nestjs/common';
import type { Habit } from '../generated/prisma/client';
import { CheckInsService } from './check-ins.service';
import { HabitOwnerGuard, OwnedHabit } from './habit-owner.guard';

/** Tending a habit on a calendar day. Owner only. */
@UseGuards(HabitOwnerGuard)
@Controller('habits/:id/check-ins')
export class CheckInsController {
  constructor(private readonly checkIns: CheckInsService) {}

  /** PUT /habits/:id/check-ins/:date: tend. */
  @Put(':date')
  tend(@OwnedHabit() habit: Habit, @Param('date') date: string) {
    return this.checkIns.set(habit, date, true);
  }

  /** DELETE /habits/:id/check-ins/:date: untend. */
  @Delete(':date')
  untend(@OwnedHabit() habit: Habit, @Param('date') date: string) {
    return this.checkIns.set(habit, date, false);
  }
}
