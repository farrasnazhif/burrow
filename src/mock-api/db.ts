// TEMPORARY dummy backend. Delete this folder (and src/app/api) when the real API is live.
import type { Attachment, Cheer, CheckIn, Follow, Habit, User } from "@/domain/entities";
import { seed } from "./seed";

export interface UserRecord extends User {
  passwordHash: string | null;
}

export interface RefreshTokenRecord {
  token: string;
  userId: string;
  remember: boolean;
  expiresAt: number;
  revokedAt: number | null;
}

/** A neighbor's recent win shown in the feed and on their profile. */
export interface WinRecord {
  id: string;
  userId: string;
  habitId: string | null;
  text: string; // e.g. "tended Morning run · 45-day dig"
  at: string;
}

export interface Db {
  users: UserRecord[];
  habits: Habit[];
  checkIns: CheckIn[];
  attachments: Attachment[];
  files: Map<string, Uint8Array>; // attachment/avatar id → file body
  follows: Follow[];
  cheers: Cheer[];
  wins: WinRecord[];
  accessTokens: Map<string, { userId: string; expiresAt: number }>;
  refreshTokens: RefreshTokenRecord[];
}

// Kept on globalThis so the data survives Next's hot reloads. Restarting `bun dev` resets it to the seed.
const g = globalThis as typeof globalThis & { __burrowDb?: Db };
export const db: Db = (g.__burrowDb ??= seed());

export const newId = () => crypto.randomUUID();
