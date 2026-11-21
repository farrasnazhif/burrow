import type { LeaderboardRow, StatsSummary } from "@/infrastructure/api/schemas";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const percent = (done: number, due: number) => (due ? Math.round((done / due) * 100) : 0);

/** "Wumbo noticed": best and toughest weekday plus the most consistent habit. Null until there's enough data. */
export function wumboNoticed(weekdays: StatsSummary["weekdays"], board: LeaderboardRow[]) {
  const rated = weekdays.filter((w) => w.due > 0).map((w) => ({ name: DAY_NAMES[w.weekday], rate: percent(w.done, w.due) }));
  if (rated.length < 2) return null;
  const best = rated.reduce((a, b) => (b.rate > a.rate ? b : a));
  const worst = rated.reduce((a, b) => (b.rate < a.rate ? b : a));
  const consistent = [...board].sort((a, b) => percent(b.last30.done, b.last30.due) - percent(a.last30.done, a.last30.due) || b.streak - a.streak)[0];
  const tip =
    best.rate === worst.rate
      ? `Every day looks the same to you. ${best.rate}% all week. Steady digging!`
      : `${best.name}s are your best days. ${worst.name}s... less so. Maybe plant the hard habits on a ${best.name}?`;
  return { tip, facts: [`Best weekday: ${best.name} (${best.rate}%)`, `Toughest weekday: ${worst.name} (${worst.rate}%)`, ...(consistent ? [`Most consistent: ${consistent.name}`] : [])] };
}

/** Heatmap shade 0–4: 0 = nothing tended, 4 = your busiest days. */
export function heatLevel(count: number, max: number): number {
  return count === 0 || max === 0 ? 0 : Math.max(1, Math.ceil((count / max) * 4));
}
