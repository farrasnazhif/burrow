import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { addDays, startOfWeek, todayIn, type ISODate } from '../domain/date';
import { bestRun, dayState, isDue } from '../domain/streak';
import type { Habit, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateHabitDto } from './dto/create-habit.dto';
import type { ListHabitsQuery } from './dto/list-habits.query';
import type { UpdateHabitDto } from './dto/update-habit.dto';
import {
  dbDate,
  habitFields,
  habitView,
  isoDate,
  type HabitView,
} from './habit.view';

/** Weekdays without duplicates, in order; none for daily habits. */
const normalizeDays = (schedule: string, days: number[] = []) =>
  schedule === 'DAYS' ? [...new Set(days)].sort((a, b) => a - b) : [];

@Injectable()
export class HabitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** The user's habits with search, filters, sort and pagination, plus status counts over all of them. */
  async list(userId: string, query: ListHabitsQuery) {
    const { q, category, status, sort, page, limit } = query;
    const where: Prisma.HabitWhereInput = {
      userId,
      category,
      status,
      name: q ? { contains: q, mode: 'insensitive' } : undefined,
    };
    const [today, habits, byStatus] = await Promise.all([
      this.todayFor(userId),
      this.prisma.habit.findMany({
        where,
        include: { checkIns: { select: { date: true } } },
      }),
      this.prisma.habit.groupBy({
        by: ['status'],
        where: { userId },
        _count: true,
      }),
    ]);

    // Streaks come from check-ins, so sorting by streak happens here rather than in SQL.
    const views = habits.map((h) =>
      habitView(h, this.doneSet(h.checkIns), today),
    );
    if (sort === 'streak')
      views.sort((a, b) => b.streak - a.streak || a.name.localeCompare(b.name));
    if (sort === 'name') views.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'newest')
      views.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    // For the "12 habits · 10 active · 1 paused" summary, so it ignores the filters.
    const counts = { ACTIVE: 0, PAUSED: 0, ARCHIVED: 0 };
    for (const row of byStatus) counts[row.status] = row._count;

    return {
      items: views.slice((page - 1) * limit, page * limit),
      total: views.length,
      page,
      limit,
      counts,
    };
  }

  async create(userId: string, dto: CreateHabitDto): Promise<HabitView> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const habit = await this.prisma.habit.create({
      data: {
        ...dto,
        userId,
        days: normalizeDays(dto.schedule ?? 'DAILY', dto.days),
        startDate: dbDate(dto.startDate),
        visibility: dto.visibility ?? user.defaultVisibility,
      },
    });
    return habitView(habit, new Set(), todayIn(user.timezone));
  }

  /** The detail page: the view plus the numbers on its pinned notes. */
  async detail(habit: Habit) {
    const [today, done, attachmentCount] = await Promise.all([
      this.todayFor(habit.userId),
      this.doneDates(habit.id),
      this.prisma.attachment.count({ where: { habitId: habit.id } }),
    ]);
    const fields = habitFields(habit);
    let due = 0;
    let tended = 0;
    for (let i = 0; i < 30; i++) {
      const state = dayState(fields, done, addDays(today, -i), today);
      if (state === 'DONE' || state === 'MISSED') due++;
      if (state === 'DONE') tended++;
    }
    return {
      ...habitView(habit, done, today),
      today,
      totalTended: done.size,
      last30: { done: tended, due },
      attachmentCount,
    };
  }

  /**
   * GET /habits/today: everything the dashboard needs in one call. Each active habit comes with
   * `dueToday` and 7 week cells (Mon–Sun): DONE · MISSED · TODAY (due, not yet) · REST · AHEAD.
   */
  async today(userId: string) {
    const [today, habits] = await Promise.all([
      this.todayFor(userId),
      this.prisma.habit.findMany({
        where: { userId },
        include: { checkIns: { select: { date: true } } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
    ]);
    const monday = startOfWeek(today);
    const withDone = habits.map((habit) => ({
      habit,
      fields: habitFields(habit),
      done: this.doneSet(habit.checkIns),
    }));

    const active = withDone
      .filter(({ habit }) => habit.status === 'ACTIVE')
      .map(({ habit, fields, done }) => ({
        ...habitView(habit, done, today),
        dueToday: isDue(fields, today),
        week: Array.from({ length: 7 }, (_, i) =>
          dayState(fields, done, addDays(monday, i), today),
        ),
      }));

    // Personal best across every habit, including paused and archived ones.
    let personalBest: {
      days: number;
      habitName: string;
      endedOn: ISODate;
    } | null = null;
    for (const { habit, fields, done } of withDone) {
      const run = bestRun(fields, done, today);
      if (run.end && run.length > (personalBest?.days ?? 0)) {
        personalBest = {
          days: run.length,
          habitName: habit.name,
          endedOn: run.end,
        };
      }
    }

    return { date: today, habits: active, personalBest };
  }

  /** GET /habits/:id/calendar?month=YYYY-MM: one state per day of the month (this month by default). */
  async calendar(habit: Habit, month?: string) {
    const [today, done] = await Promise.all([
      this.todayFor(habit.userId),
      this.doneDates(habit.id),
    ]);
    const shown = month ?? today.slice(0, 7);
    const [year, m] = shown.split('-').map(Number);
    const length = new Date(Date.UTC(year, m, 0)).getUTCDate(); // day 0 of next month = last day of this one
    const fields = habitFields(habit);
    const days = Array.from({ length }, (_, i) => {
      const date = `${shown}-${String(i + 1).padStart(2, '0')}`;
      return { date, state: dayState(fields, done, date, today) };
    });
    return { month: shown, days };
  }

  async update(habit: Habit, dto: UpdateHabitDto): Promise<HabitView> {
    const schedule = dto.schedule ?? habit.schedule;
    const days = normalizeDays(schedule, dto.days ?? habit.days);
    // Checked on the merged habit: switching to DAYS without days, or clearing them, isn't allowed.
    if (schedule === 'DAYS' && days.length === 0) {
      throw new BadRequestException({
        message: 'Pick at least one day.',
        field: 'days',
      });
    }
    const updated = await this.prisma.habit.update({
      where: { id: habit.id },
      data: {
        ...dto,
        days,
        startDate: dto.startDate ? dbDate(dto.startDate) : undefined,
      },
    });
    const [today, done] = await Promise.all([
      this.todayFor(habit.userId),
      this.doneDates(habit.id),
    ]);
    return habitView(updated, done, today);
  }

  /** Deletes the habit; the database cascades to its check-ins, cheers, wins and attachment rows. */
  async remove(habit: Habit): Promise<{ deleted: true }> {
    await this.prisma.habit.delete({ where: { id: habit.id } });
    // The attachment files themselves live on disk, one folder per habit.
    await rm(
      join(
        this.config.getOrThrow<string>('UPLOAD_DIR'),
        'attachments',
        habit.id,
      ),
      {
        recursive: true,
        force: true,
      },
    );
    return { deleted: true };
  }

  /** Today's date where the user lives. */
  async todayFor(userId: string): Promise<ISODate> {
    const { timezone } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timezone: true },
    });
    return todayIn(timezone);
  }

  /** Every day this habit was tended. */
  async doneDates(habitId: string): Promise<Set<ISODate>> {
    const checkIns = await this.prisma.checkIn.findMany({
      where: { habitId },
      select: { date: true },
    });
    return this.doneSet(checkIns);
  }

  private doneSet(checkIns: { date: Date }[]): Set<ISODate> {
    return new Set(checkIns.map((c) => isoDate(c.date)));
  }
}
