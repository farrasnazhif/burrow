import { BadRequestException, Injectable } from '@nestjs/common';
import {
  currentStreak,
  milestoneCrossed,
  type Layer,
  type Milestone,
} from '../domain/streak';
import type { Habit } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { dbDate, habitFields, habitView, isoDate } from './habit.view';
import { HabitsService } from './habits.service';

export interface CheckInResult {
  habitId: string;
  date: string;
  done: boolean;
  streak: number;
  bestStreak: number;
  layer: Layer;
  milestone: Milestone | null; // set when this tend crossed into Roots, Fossil or Crystal
}

/** "2026-11-31" matches YYYY-MM-DD but isn't a day; round-tripping through Date catches it. */
const isRealDay = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && isoDate(dbDate(date)) === date;

@Injectable()
export class CheckInsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly habits: HabitsService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Tend (done = true) or untend a habit on a day. Both are idempotent: doing it twice changes nothing. */
  async set(habit: Habit, date: string, done: boolean): Promise<CheckInResult> {
    const today = await this.habits.todayFor(habit.userId);
    if (!isRealDay(date) || date > today || date < isoDate(habit.startDate)) {
      throw new BadRequestException({
        message: "That day isn't in this habit's calendar.",
        field: 'date',
      });
    }
    if (habit.status !== 'ACTIVE')
      throw new BadRequestException('Resume this habit before tending it.');

    const fields = habitFields(habit);
    const before = currentStreak(
      fields,
      await this.habits.doneDates(habit.id),
      today,
    );
    if (done) {
      // skipDuplicates + the unique (habitId, date) index: a double click can't create two check-ins.
      await this.prisma.checkIn.createMany({
        data: { habitId: habit.id, date: dbDate(date) },
        skipDuplicates: true,
      });
    } else {
      await this.prisma.checkIn.deleteMany({
        where: { habitId: habit.id, date: dbDate(date) },
      });
    }

    const view = habitView(habit, await this.habits.doneDates(habit.id), today);
    const milestone = milestoneCrossed(before, view.streak);
    // Not awaited: a slow or down mail server never holds up the tend.
    if (milestone) void this.notifications.milestone(habit, milestone);
    return {
      habitId: habit.id,
      date,
      done,
      streak: view.streak,
      bestStreak: view.bestStreak,
      layer: view.layer,
      milestone,
    };
  }
}
