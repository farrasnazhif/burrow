import type { User } from '../generated/prisma/client';

/** The signed-in user's view of their own account, as the web app's userSchema expects. */
export interface Me {
  id: string;
  email: string;
  username: string;
  name: string;
  bio: string;
  city: string;
  avatarUrl: string | null;
  interests: User['interests'];
  timezone: string;
  createdAt: Date;
  notifyDueTomorrow: boolean;
  notifyDailySummary: boolean;
  dailySummaryTime: string;
  notifyWeekly: boolean;
  notifyMilestones: boolean;
  notifyCheers: boolean;
  defaultVisibility: User['defaultVisibility'];
  showInNeighbors: boolean;
  allowCheers: boolean;
}

/** Absolute, because the web app (another port) puts it straight into <img src>. `?v=` busts the cache after a change. */
export function avatarUrl(
  user: Pick<User, 'id' | 'avatarPath' | 'updatedAt'>,
  apiUrl: string,
): string | null {
  return user.avatarPath
    ? `${apiUrl}/avatars/${user.id}?v=${user.updatedAt.getTime()}`
    : null;
}

// Lists every field on purpose: a new column (or the password hash) never leaks by accident.
export function toMe(user: User, apiUrl: string): Me {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    name: user.name,
    bio: user.bio,
    city: user.city,
    avatarUrl: avatarUrl(user, apiUrl),
    interests: user.interests,
    timezone: user.timezone,
    createdAt: user.createdAt,
    notifyDueTomorrow: user.notifyDueTomorrow,
    notifyDailySummary: user.notifyDailySummary,
    dailySummaryTime: user.dailySummaryTime,
    notifyWeekly: user.notifyWeekly,
    notifyMilestones: user.notifyMilestones,
    notifyCheers: user.notifyCheers,
    defaultVisibility: user.defaultVisibility,
    showInNeighbors: user.showInNeighbors,
    allowCheers: user.allowCheers,
  };
}
