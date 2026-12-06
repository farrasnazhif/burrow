import { Injectable } from '@nestjs/common';
import { addDays, startOfWeek, todayIn, type ISODate } from '../domain/date';
import { bestStreak, currentStreak, layerFor } from '../domain/streak';
import { Category } from '../generated/prisma/enums';
import { habitFields, isoDate } from '../habits/habit.view';
import { PrismaService } from '../prisma/prisma.service';
import {
  buckets,
  doneDue,
  weekdayRates,
  type Range,
  type TrackedHabit,
} from './stats.math';

/** The user's habits with their tended days, and today where the user lives. */
export async function loadTracked(
  prisma: PrismaService,
  userId: string,
  now = new Date(),
) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { timezone: true, createdAt: true },
  });
  const rows = await prisma.habit.findMany({
    where: { userId },
    include: { checkIns: { select: { date: true } } },
    orderBy: { createdAt: 'asc' },
  });
  const habits = rows.map((h) => ({
    ...habitFields(h),
    done: new Set(h.checkIns.map((c) => isoDate(c.date))),
  }));
  return { user, today: todayIn(user.timezone, now), habits };
}

/** Check-ins between two days (inclusive). */
const tendedBetween = (habits: TrackedHabit[], from: ISODate, to: ISODate) =>
  habits.flatMap((h) => [...h.done].filter((d) => d >= from && d <= to));

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The four pinned notes plus weekday rates for "Wumbo noticed". */
  async summary(userId: string, range: Range) {
    const { today, habits } = await loadTracked(this.prisma, userId);
    const from = buckets(range, today)[0].from;
    const active = habits.filter((h) => h.status === 'ACTIVE');
    const deepest = active
      .map((h) => ({
        habitName: h.name,
        streak: currentStreak(h, h.done, today),
      }))
      .sort((a, b) => b.streak - a.streak)[0];

    return {
      range,
      from,
      to: today,
      tended: tendedBetween(habits, from, today).length,
      ...doneDue(habits, from, today, today),
      deepest:
        deepest && deepest.streak > 0
          ? { ...deepest, layer: layerFor(deepest.streak) }
          : null,
      habits: {
        active: active.length,
        paused: habits.filter((h) => h.status === 'PAUSED').length,
        archived: habits.filter((h) => h.status === 'ARCHIVED').length,
        tendedInRange: habits.filter(
          (h) => tendedBetween([h], from, today).length > 0,
        ).length,
      },
      weekdays: weekdayRates(habits, today),
    };
  }

  /** Completion per day (week, month) or per month (year). */
  async series(userId: string, range: Range) {
    const { today, habits } = await loadTracked(this.prisma, userId);
    const points = buckets(range, today).map((b) => ({
      key: b.key,
      ...doneDue(habits, b.from, b.to, today),
    }));
    return { range, today, points };
  }

  /** Times tended per category. */
  async categories(userId: string, range: Range) {
    const { today, habits } = await loadTracked(this.prisma, userId);
    const from = buckets(range, today)[0].from;
    const items = Object.values(Category).map((category) => ({
      category,
      tended: tendedBetween(
        habits.filter((h) => h.category === category),
        from,
        today,
      ).length,
    }));
    return { range, items };
  }

  /** Habits tended per day, starting on a Monday so columns are weeks. */
  async heatmap(userId: string, weeks: number) {
    const { user, today, habits } = await loadTracked(this.prisma, userId);
    const counts = new Map<ISODate, number>();
    for (const h of habits)
      for (const d of h.done) counts.set(d, (counts.get(d) ?? 0) + 1);

    const days: { date: ISODate; count: number }[] = [];
    for (
      let d = addDays(startOfWeek(today), -7 * (weeks - 1));
      d <= today;
      d = addDays(d, 1)
    )
      days.push({ date: d, count: counts.get(d) ?? 0 });
    return { weeks, joined: isoDate(user.createdAt), days };
  }

  /** Active habits by current streak, with best streak and 30-day rate. */
  async leaderboard(userId: string) {
    const { today, habits } = await loadTracked(this.prisma, userId);
    const items = habits
      .filter((h) => h.status === 'ACTIVE')
      .map((h) => ({
        id: h.id,
        name: h.name,
        category: h.category,
        streak: currentStreak(h, h.done, today),
        bestStreak: bestStreak(h, h.done, today),
        last30: doneDue([h], addDays(today, -29), today, today),
      }))
      .sort((a, b) => b.streak - a.streak || a.name.localeCompare(b.name));
    return { items };
  }
}
