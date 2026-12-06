import { IsOptional, Matches } from 'class-validator';

/** GET /habits/:id/calendar?month=2026-11 */
export class CalendarQuery {
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'Use YYYY-MM.' })
  month?: string;
}
