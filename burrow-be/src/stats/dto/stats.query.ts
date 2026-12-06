import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { RANGES, type Range } from '../stats.math';

/** ?range=week|month|year, default month. */
export class RangeQuery {
  @IsOptional()
  @IsIn(RANGES, { message: 'range must be week, month or year.' })
  range: Range = 'month';
}

/** GET /stats/heatmap?weeks=26 */
export class HeatmapQuery {
  @IsOptional()
  @Max(53, { message: 'weeks must be 1–53.' })
  @Min(1, { message: 'weeks must be 1–53.' })
  @IsInt({ message: 'weeks must be 1–53.' })
  @Type(() => Number)
  weeks: number = 26;
}
