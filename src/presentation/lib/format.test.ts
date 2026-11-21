import { describe, expect, it } from "bun:test";
import { formatTime, scheduleLabel, streakLabel } from "./format";

describe("format", () => {
  it("formats times in 12-hour clock", () => {
    expect(["07:30", "21:00", "00:05", "12:00"].map(formatTime)).toEqual(["7:30 AM", "9:00 PM", "12:05 AM", "12:00 PM"]);
  });
  it("describes schedules like the mockups", () => {
    expect(scheduleLabel({ schedule: "DAILY", days: [], dueTime: "21:00" })).toBe("Daily · 9:00 PM");
    expect(scheduleLabel({ schedule: "DAILY", days: [], dueTime: null })).toBe("Daily");
    expect(scheduleLabel({ schedule: "DAYS", days: [4, 0, 2], dueTime: null })).toBe("Mon, Wed, Fri");
    expect(scheduleLabel({ schedule: "DAYS", days: [6], dueTime: null })).toBe("Sundays");
  });
  it("counts weekly habits in weeks", () => {
    expect(streakLabel({ schedule: "DAILY", days: [] }, 12)).toBe("12 days");
    expect(streakLabel({ schedule: "DAYS", days: [6] }, 4)).toBe("4 weeks");
    expect(streakLabel({ schedule: "DAILY", days: [] }, 0)).toBe("—");
  });
});

import { longDate, partOfDay, timeAgo } from "./format";

describe("dates", () => {
  it("formats the greeting date", () => expect(longDate("2026-11-20")).toBe("Friday, 20 November"));
  it("says how long ago", () => {
    const now = Date.parse("2026-11-21T12:00:00Z");
    expect(timeAgo("2026-11-21T11:58:00Z", now)).toBe("2 min ago");
    expect(timeAgo("2026-11-21T11:00:00Z", now)).toBe("1 hour ago");
    expect(timeAgo("2026-11-18T12:00:00Z", now)).toBe("3 days ago");
  });
  it("greets by the user's local hour", () => {
    expect(partOfDay("Asia/Jakarta", new Date("2026-11-21T01:00:00Z"))).toBe("Morning"); // 08:00 WIB
    expect(partOfDay("Asia/Jakarta", new Date("2026-11-21T12:00:00Z"))).toBe("Evening"); // 19:00 WIB
  });
});
