import type { ISODate } from "./date";

// Enum values match the backend's Prisma enums so the API can be swapped in later.
export type Category = "HEALTH" | "MIND" | "LEARNING" | "FITNESS" | "CUSTOM";
export type Priority = "LOW" | "MEDIUM" | "HIGH";
export type Schedule = "DAILY" | "DAYS";
export type Visibility = "PUBLIC" | "PRIVATE";
export type HabitStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";
export type Layer = "TOPSOIL" | "ROOTS" | "FOSSIL" | "CRYSTAL";
export type Milestone = Exclude<Layer, "TOPSOIL">;

export const CATEGORIES: Category[] = ["HEALTH", "MIND", "LEARNING", "FITNESS", "CUSTOM"];

export interface UserSettings {
  notifyDueTomorrow: boolean;
  notifyDailySummary: boolean;
  dailySummaryTime: string; // "20:00"
  notifyWeekly: boolean;
  notifyMilestones: boolean;
  notifyCheers: boolean;
  defaultVisibility: Visibility;
  showInNeighbors: boolean;
  allowCheers: boolean;
}

export interface User extends UserSettings {
  id: string;
  email: string;
  username: string;
  name: string;
  bio: string;
  city: string;
  avatarUrl: string | null;
  interests: Category[]; // shown as chips and used by the Neighbors interest filter
  timezone: string;
  createdAt: string; // ISO timestamp
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  description: string;
  category: Category;
  priority: Priority;
  schedule: Schedule;
  days: number[]; // 0 = Mon … 6 = Sun, used when schedule = DAYS
  dueTime: string | null; // "21:00"
  startDate: ISODate;
  visibility: Visibility;
  status: HabitStatus;
  remindDayBefore: boolean;
  inDailySummary: boolean;
  createdAt: string;
}

export interface CheckIn {
  habitId: string;
  date: ISODate;
}

export interface Attachment {
  id: string;
  habitId: string;
  name: string;
  mimeType: string;
  size: number; // bytes
  createdAt: string;
}

export interface Follow {
  followerId: string;
  followingId: string;
}

export interface Cheer {
  userId: string;
  habitId: string;
}
