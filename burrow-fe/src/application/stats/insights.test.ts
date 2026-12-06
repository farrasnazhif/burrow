import { describe, expect, it } from "bun:test";
import type { LeaderboardRow } from "@/infrastructure/api/schemas";
import { heatLevel, wumboNoticed } from "./insights";

const week = [[9, 10], [8, 10], [10, 10], [8, 10], [5, 10], [7, 10], [8, 10]].map(([done, due], weekday) => ({ weekday, done, due }));
const row = (name: string, done: number, streak: number) => ({ id: name, name, category: "HEALTH", streak, bestStreak: streak, last30: { done, due: 30 } }) as LeaderboardRow;

describe("wumboNoticed", () => {
  it("names the best and toughest weekdays and the most consistent habit", () => {
    const noticed = wumboNoticed(week, [row("Walk", 20, 5), row("Read", 29, 29)]);
    expect(noticed?.tip).toBe("Wednesdays are your best days. Fridays... less so. Maybe plant the hard habits on a Wednesday?");
    expect(noticed?.facts).toEqual(["Best weekday: Wednesday (100%)", "Toughest weekday: Friday (50%)", "Most consistent: Read"]);
  });
  it("waits for data", () => {
    expect(wumboNoticed(week.map((w) => ({ ...w, due: 0 })), [])).toBeNull();
  });
});

describe("heatLevel", () => {
  it("scales counts into 5 shades", () => {
    expect([0, 1, 4, 6, 8].map((c) => heatLevel(c, 8))).toEqual([0, 1, 2, 3, 4]);
  });
});
