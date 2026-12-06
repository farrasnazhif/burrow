import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { addDays, startOfWeek, todayIn } from '../domain/date';
import { dayState } from '../domain/streak';
import type { Habit, Prisma, User } from '../generated/prisma/client';
import { habitFields, habitView, isoDate } from '../habits/habit.view';
import { PrismaService } from '../prisma/prisma.service';
import { avatarUrl } from '../users/user.view';
import type { NeighborsQuery } from './dto/neighbors.query';

type HabitWithDates = Habit & { checkIns: { date: Date }[] };
type UserWithHabits = User & {
  habits: HabitWithDates[];
  _count: { followers: number };
};

// What every neighbor card and profile needs: all habits with their check-in days, and the follower count.
const withHabits = {
  habits: { include: { checkIns: { select: { date: true } } } },
  _count: { select: { followers: true } },
} satisfies Prisma.UserInclude;

const doneSet = (habit: HabitWithDates) =>
  new Set(habit.checkIns.map((c) => isoDate(c.date)));

@Injectable()
export class SocialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** GET /users: people who opted in to Neighbors, never yourself. */
  async neighbors(meId: string, query: NeighborsQuery) {
    const { q, following, interest, sort, page, limit } = query;
    const users = await this.prisma.user.findMany({
      where: {
        id: { not: meId },
        showInNeighbors: true,
        OR: q
          ? [
              { name: { contains: q, mode: 'insensitive' } },
              { username: { contains: q.toLowerCase() } },
            ]
          : undefined,
        interests: interest ? { has: interest } : undefined,
        followers:
          following === 'true' ? { some: { followerId: meId } } : undefined,
      },
      include: withHabits,
    });
    const followed = await this.followedIds(meId);

    const items = users.map((u) => ({
      ...this.card(u),
      ...this.stats(u),
      following: followed.has(u.id),
    }));
    // Streaks come from check-ins, so this sort happens here rather than in SQL.
    if (sort === 'deep')
      items.sort(
        (a, b) => b.deepestDig - a.deepestDig || a.name.localeCompare(b.name),
      );
    if (sort === 'active')
      items.sort(
        (a, b) => b.habitCount - a.habitCount || a.name.localeCompare(b.name),
      );
    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));

    return {
      items: items.slice((page - 1) * limit, page * limit),
      total: items.length,
      page,
      limit,
    };
  }

  /** GET /users/:username: the public profile. Private and archived habits never appear. */
  async profile(meId: string, username: string) {
    const user = await this.visibleUser(meId, username, withHabits);
    const followed = await this.followedIds(meId);

    const habits = await Promise.all(
      user.habits
        .filter((h) => h.visibility === 'PUBLIC' && h.status !== 'ARCHIVED')
        .map((h) => this.publicHabit(h, user.timezone, meId)),
    );
    habits.sort((a, b) => b.streak - a.streak);

    const wins = await this.prisma.win.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { habit: true },
    });

    return {
      ...this.card(user),
      createdAt: user.createdAt,
      allowCheers: user.allowCheers,
      isMe: user.id === meId,
      following: followed.has(user.id),
      ...this.stats(user),
      habits,
      wins: wins.map((w) => ({
        id: w.id,
        text: w.text,
        at: w.createdAt,
        // A win about a private habit keeps its text but not the habit's details.
        habit:
          w.habit?.visibility === 'PUBLIC'
            ? { name: w.habit.name, category: w.habit.category }
            : null,
      })),
    };
  }

  /** POST / DELETE /users/:username/follow. Idempotent. */
  async follow(meId: string, username: string, on: boolean) {
    const user = await this.visibleUser(meId, username);
    if (user.id === meId)
      throw new BadRequestException("You're already your own biggest fan.");
    const pair = { followerId: meId, followingId: user.id };
    if (on)
      await this.prisma.follow.createMany({ data: pair, skipDuplicates: true });
    else await this.prisma.follow.deleteMany({ where: pair });
    return {
      following: on,
      followers: await this.prisma.follow.count({
        where: { followingId: user.id },
      }),
    };
  }

  /** POST / DELETE /habits/:id/cheer: someone else's public habit, if its owner allows cheers. */
  async cheer(meId: string, habitId: string, on: boolean) {
    const habit = await this.prisma.habit.findUnique({
      where: { id: habitId },
      include: { user: true },
    });
    if (!habit || habit.visibility !== 'PUBLIC')
      throw new NotFoundException(
        "Wumbo dug everywhere but couldn't find that.",
      );
    if (habit.userId === meId) {
      throw new ForbiddenException(
        'Cheering your own habit? Wumbo admires the confidence, but no.',
      );
    }
    if (!habit.user.allowCheers)
      throw new ForbiddenException(
        `${habit.user.name.split(' ')[0]} has cheers turned off.`,
      );

    const pair = { userId: meId, habitId };
    if (on)
      await this.prisma.cheer.createMany({ data: pair, skipDuplicates: true });
    else await this.prisma.cheer.deleteMany({ where: pair });
    return this.cheerInfo(habitId, meId);
  }

  /** GET /feed/neighbors?limit=4: recent wins of the people you follow, newest first. */
  async feed(meId: string, limit: number) {
    const wins = await this.prisma.win.findMany({
      where: { user: { followers: { some: { followerId: meId } } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { user: true, habit: true },
    });
    const items = await Promise.all(
      wins.map(async (w) => ({
        id: w.id,
        text: w.text,
        at: w.createdAt,
        user: {
          username: w.user.username,
          name: w.user.name,
          avatarUrl: this.avatar(w.user),
        },
        habit:
          w.habit?.visibility === 'PUBLIC'
            ? {
                id: w.habit.id,
                name: w.habit.name,
                ...(await this.cheerInfo(w.habit.id, meId)),
              }
            : null,
      })),
    );
    return { items };
  }

  /** Someone you can see: 404 if they don't exist or chose to stay out of Neighbors (unless it's you). */
  private async visibleUser<I extends Prisma.UserInclude>(
    meId: string,
    username: string,
    include?: I,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      include,
    });
    if (!user || (!user.showInNeighbors && user.id !== meId))
      throw new NotFoundException('No burrow by that name.');
    return user as Prisma.UserGetPayload<{ include: I }>;
  }

  private card(user: User) {
    return {
      username: user.username,
      name: user.name,
      city: user.city,
      bio: user.bio,
      avatarUrl: this.avatar(user),
      interests: user.interests,
    };
  }

  /** Totals only: they never reveal what a private habit is. */
  private stats(user: UserWithHabits) {
    const today = todayIn(user.timezone);
    const month = today.slice(0, 7);
    return {
      habitCount: user.habits.length,
      deepestDig: Math.max(
        0,
        ...user.habits.map((h) => habitView(h, doneSet(h), today).streak),
      ),
      tendedThisMonth: user.habits.reduce(
        (n, h) =>
          n +
          h.checkIns.filter((c) => isoDate(c.date).startsWith(month)).length,
        0,
      ),
      followers: user._count.followers,
    };
  }

  /** A public habit as a visitor sees it: streak, this week's cells and cheers. */
  private async publicHabit(
    habit: HabitWithDates,
    timezone: string,
    meId: string,
  ) {
    const today = todayIn(timezone);
    const done = doneSet(habit);
    const fields = habitFields(habit);
    const monday = startOfWeek(today);
    const { streak, doneToday } = habitView(habit, done, today);
    return {
      id: habit.id,
      name: habit.name,
      category: habit.category,
      schedule: habit.schedule,
      days: habit.days,
      dueTime: habit.dueTime,
      streak,
      doneToday,
      week: Array.from({ length: 7 }, (_, i) =>
        dayState(fields, done, addDays(monday, i), today),
      ),
      ...(await this.cheerInfo(habit.id, meId)),
    };
  }

  private async cheerInfo(habitId: string, meId: string) {
    const [cheers, mine] = await Promise.all([
      this.prisma.cheer.count({ where: { habitId } }),
      this.prisma.cheer.count({ where: { habitId, userId: meId } }),
    ]);
    return { cheers, cheered: mine > 0 };
  }

  private async followedIds(meId: string): Promise<Set<string>> {
    const rows = await this.prisma.follow.findMany({
      where: { followerId: meId },
      select: { followingId: true },
    });
    return new Set(rows.map((r) => r.followingId));
  }

  private avatar(user: User) {
    return avatarUrl(user, this.config.getOrThrow<string>('API_URL'));
  }
}
