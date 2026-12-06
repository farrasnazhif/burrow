import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  addDays,
  clockIn,
  startOfWeek,
  weekday,
  type ISODate,
} from '../domain/date';
import { currentStreak, isDue, type Milestone } from '../domain/streak';
import { PrismaService } from '../prisma/prisma.service';
import { doneDue } from '../stats/stats.math';
import { loadTracked } from '../stats/stats.service';
import {
  dailySummaryEmail,
  dueTomorrowEmail,
  milestoneEmail,
  weeklyReportEmail,
} from './emails';
import { MailService } from './mail.service';

type Tracked = Awaited<ReturnType<typeof loadTracked>>['habits'];
interface Recipient {
  id: string;
  email: string;
  name: string;
}

const TICK = 15; // minutes between cron runs
const sameTick = (a: number, b: number) =>
  Math.floor(a / TICK) === Math.floor(b / TICK);
const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const DUE_TOMORROW_AT = 8 * 60;
const WEEKLY_AT = 19 * 60; // Sundays

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  /**
   * Every 15 minutes, send each user the scheduled emails whose time has come where they live:
   * due tomorrow at 08:00, the daily summary at their chosen time, the weekly report Sunday 19:00.
   * Off under Jest (NODE_ENV=test): the tests call tick() with a fixed time instead.
   */
  @Cron(`*/${TICK} * * * *`, { disabled: process.env.NODE_ENV === 'test' })
  async tick(now = new Date()): Promise<void> {
    // shortcut: scans every user with a reminder on, each tick; filter by timezone in SQL if users grow past a few thousand.
    // shortcut: a restart inside a 15-minute window can send that window's emails twice; store a last-sent date to prevent it.
    const users = await this.prisma.user.findMany({
      where: {
        OR: [
          { notifyDueTomorrow: true },
          { notifyDailySummary: true },
          { notifyWeekly: true },
        ],
        habits: { some: { status: 'ACTIVE' } },
      },
    });
    for (const user of users) {
      const { date: today, minutes } = clockIn(user.timezone, now);
      const sunday = weekday(today) === 6;
      const weekly =
        user.notifyWeekly && sunday && sameTick(minutes, WEEKLY_AT);
      const dueTomorrow =
        user.notifyDueTomorrow && sameTick(minutes, DUE_TOMORROW_AT);
      // Settings promises "never more than two a day": on Sundays the weekly report stands in for the summary.
      const summary =
        user.notifyDailySummary &&
        !(sunday && user.notifyWeekly) &&
        sameTick(minutes, minutesOf(user.dailySummaryTime));
      if (!weekly && !dueTomorrow && !summary) continue;

      try {
        const { habits } = await loadTracked(this.prisma, user.id, now);
        if (dueTomorrow) await this.dueTomorrow(user, habits, today);
        if (summary) await this.dailySummary(user, habits, today);
        if (weekly) await this.weeklyReport(user, habits, today);
      } catch (err) {
        this.logger.error(`Scheduled emails for user ${user.id} failed`, err);
      }
    }
  }

  /** "30 days deep!" when a tend crosses into a new layer. Never throws: a mail problem must not fail the tend. */
  async milestone(
    habit: { userId: string; name: string },
    milestone: Milestone,
  ): Promise<void> {
    try {
      const user = await this.prisma.user.findUniqueOrThrow({
        where: { id: habit.userId },
      });
      if (user.notifyMilestones)
        await this.mail.send(milestoneEmail(user, habit.name, milestone));
    } catch (err) {
      this.logger.error(`Milestone email for user ${habit.userId} failed`, err);
    }
  }

  private async dueTomorrow(user: Recipient, habits: Tracked, today: ISODate) {
    const tomorrow = addDays(today, 1);
    const due = habits.filter((h) => h.remindDayBefore && isDue(h, tomorrow));
    if (due.length) await this.mail.send(dueTomorrowEmail(user, due));
  }

  private async dailySummary(user: Recipient, habits: Tracked, today: ISODate) {
    const pending = habits
      .filter((h) => h.inDailySummary && isDue(h, today) && !h.done.has(today))
      .map((h) => ({ name: h.name, streak: currentStreak(h, h.done, today) }));
    if (pending.length) await this.mail.send(dailySummaryEmail(user, pending));
  }

  private async weeklyReport(user: Recipient, habits: Tracked, today: ISODate) {
    const monday = startOfWeek(today);
    const { done, due } = doneDue(habits, monday, today, today);
    if (!due) return;

    let bestDay: number | null = null;
    let bestRate = -1;
    for (let d = monday; d <= today; d = addDays(d, 1)) {
      const day = doneDue(habits, d, d, today);
      if (day.due && day.done / day.due > bestRate) {
        bestRate = day.done / day.due;
        bestDay = weekday(d);
      }
    }
    const [deepest] = habits
      .filter((h) => h.status === 'ACTIVE')
      .map((h) => ({ name: h.name, streak: currentStreak(h, h.done, today) }))
      .filter((h) => h.streak > 0)
      .sort((a, b) => b.streak - a.streak);
    await this.mail.send(
      weeklyReportEmail(user, { done, due, bestDay, deepest: deepest ?? null }),
    );
  }
}
