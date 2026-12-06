import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Optional } from '../../common/optional.decorator';
import {
  Category,
  Priority,
  Schedule,
  Visibility,
} from '../../generated/prisma/enums';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Left-out fields get the database defaults (MEDIUM, DAILY, reminders on); visibility follows the user's setting.
export class CreateHabitDto {
  @Transform(trim)
  @MinLength(1, { message: 'Give your habit a name.' })
  @MaxLength(60, { message: 'Keep it under 60 characters.' })
  @IsString({ message: 'Give your habit a name.' })
  name: string;

  @Optional()
  @Transform(trim)
  @MaxLength(500, { message: 'Keep the description under 500 characters.' })
  @IsString()
  description?: string;

  @IsIn(Object.values(Category), { message: 'Pick a category.' })
  category: Category;

  @Optional()
  @IsIn(Object.values(Priority))
  priority?: Priority;

  @Optional()
  @IsIn(Object.values(Schedule))
  schedule?: Schedule;

  /** Weekdays, 0 = Mon … 6 = Sun. Required when schedule is DAYS, checked whenever sent. */
  @ValidateIf(
    (dto: CreateHabitDto) => dto.schedule === 'DAYS' || dto.days !== undefined,
  )
  // Decorators run bottom-up, so the array checks below are reported first.
  @Max(6, { each: true })
  @Min(0, { each: true })
  @IsInt({ each: true })
  @ArrayMaxSize(7)
  @ArrayMinSize(1, { message: 'Pick at least one day.' })
  @IsArray({ message: 'Pick at least one day.' })
  days?: number[];

  /** "21:00", or null for no set time. */
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Use HH:MM.' })
  dueTime?: string | null;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use YYYY-MM-DD.' })
  startDate: string;

  @Optional()
  @IsIn(Object.values(Visibility))
  visibility?: Visibility;

  @Optional()
  @IsBoolean()
  remindDayBefore?: boolean;

  @Optional()
  @IsBoolean()
  inDailySummary?: boolean;
}
