import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Optional } from '../../common/optional.decorator';
import { Visibility } from '../../generated/prisma/enums';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** PATCH /users/me: profile and settings. Send only what changed. */
export class UpdateMeDto {
  @Optional()
  @Transform(trim)
  @MinLength(1, { message: 'Tell us your name.' })
  @MaxLength(60, { message: 'Keep your name under 60 characters.' })
  @IsString({ message: 'Tell us your name.' })
  name?: string;

  @Optional()
  @Matches(/^[a-z0-9_]{3,20}$/, {
    message: 'Use 3–20 lowercase letters, numbers or _.',
  })
  @IsString({ message: 'Use 3–20 lowercase letters, numbers or _.' })
  username?: string;

  @Optional()
  @IsEmail({}, { message: 'That email looks off. Check for a typo.' })
  email?: string;

  @Optional()
  @Transform(trim)
  @MaxLength(280, { message: 'Keep your bio under 280 characters.' })
  @IsString()
  bio?: string;

  @Optional()
  @Transform(trim)
  @MaxLength(60, { message: 'Keep your city under 60 characters.' })
  @IsString()
  city?: string;

  @Optional()
  @IsBoolean()
  notifyDueTomorrow?: boolean;

  @Optional()
  @IsBoolean()
  notifyDailySummary?: boolean;

  @Optional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Use HH:MM.' })
  dailySummaryTime?: string;

  @Optional()
  @IsBoolean()
  notifyWeekly?: boolean;

  @Optional()
  @IsBoolean()
  notifyMilestones?: boolean;

  @Optional()
  @IsBoolean()
  notifyCheers?: boolean;

  @Optional()
  @IsIn(Object.values(Visibility))
  defaultVisibility?: Visibility;

  @Optional()
  @IsBoolean()
  showInNeighbors?: boolean;

  @Optional()
  @IsBoolean()
  allowCheers?: boolean;
}
