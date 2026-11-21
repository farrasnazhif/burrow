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
