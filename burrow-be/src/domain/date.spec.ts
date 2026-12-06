import {
  addDays,
  clockIn,
  daysBetween,
  startOfWeek,
  todayIn,
  weekday,
} from './date';

describe('date helpers', () => {
  it('handles weekdays Monday-first', () => {
    expect(weekday('2026-11-16')).toBe(0); // Mon
    expect(weekday('2026-11-22')).toBe(6); // Sun
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(daysBetween('2026-11-01', '2026-11-20')).toBe(19);
    expect(startOfWeek('2026-11-20')).toBe('2026-11-16');
  });

  it("computes today in the user's timezone", () => {
    // 20:00 UTC on the 20th is already the 21st in Jakarta (UTC+7).
    expect(todayIn('Asia/Jakarta', new Date('2026-11-20T20:00:00Z'))).toBe(
      '2026-11-21',
    );
  });

  it("reads the clock in the user's timezone", () => {
    expect(clockIn('Asia/Jakarta', new Date('2026-11-20T17:30:00Z'))).toEqual({
      date: '2026-11-21',
      minutes: 30, // 00:30 the next day
    });
  });
});
