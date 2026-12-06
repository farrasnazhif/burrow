// shortcut: the real API stores avatars as files on disk; the dummy keeps the MIME type next to the bytes in memory.
const g = globalThis as typeof globalThis & { __burrowAvatarTypes?: Map<string, string> };
export const avatarTypes = (g.__burrowAvatarTypes ??= new Map<string, string>());
