import { addDays, startOfWeek, todayIn } from "@/domain/date";
import { NotFoundError } from "@/domain/errors";
import { db, type UserRecord } from "./db";
import { dayState, doneDates, habitView } from "./habits";

/** Cheer count on a habit and whether `viewerId` is one of the cheerers. */
export function cheerInfo(habitId: string, viewerId: string) {
  const cheers = db.cheers.filter((c) => c.habitId === habitId);
  return { cheers: cheers.length, cheered: cheers.some((c) => c.userId === viewerId) };
}


export const followerCount = (userId: string) => db.follows.filter((f) => f.followingId === userId).length;
export const isFollowing = (followerId: string, userId: string) =>
  db.follows.some((f) => f.followerId === followerId && f.followingId === userId);

/** Someone you can see in Neighbors: 404 if they don't exist or chose to stay hidden. */
export function visibleUser(username: string, viewerId: string): UserRecord {
  const user = db.users.find((u) => u.username === username);
  if (!user || (!user.showInNeighbors && user.id !== viewerId)) throw new NotFoundError("No burrow by that name.");
  return user;
}

/** Numbers shown on neighbor cards and profiles. Totals only: they never reveal what a private habit is. */
export function userStats(user: UserRecord) {
  const habits = db.habits.filter((h) => h.userId === user.id);
  const month = todayIn(user.timezone).slice(0, 7);
  return {
    habitCount: habits.length,
    deepestDig: Math.max(0, ...habits.map((h) => habitView(h).streak)),
    tendedThisMonth: db.checkIns.filter((c) => c.date.startsWith(month) && habits.some((h) => h.id === c.habitId)).length,
    followers: followerCount(user.id),
  };
}

/** A public habit as a visitor sees it: streak, this week's cells and cheers. */
export function publicHabit(habitId: string, viewerId: string) {
  const habit = db.habits.find((h) => h.id === habitId)!;
  const owner = db.users.find((u) => u.id === habit.userId)!;
  const today = todayIn(owner.timezone);
  const done = doneDates(habit.id);
  const monday = startOfWeek(today);
  const { streak, doneToday } = habitView(habit);
  return {
    id: habit.id,
    name: habit.name,
    category: habit.category,
    schedule: habit.schedule,
    days: habit.days,
    dueTime: habit.dueTime,
    streak,
    doneToday,
    week: Array.from({ length: 7 }, (_, i) => dayState(habit, done, addDays(monday, i), today)),
    ...cheerInfo(habit.id, viewerId),
  };
}
