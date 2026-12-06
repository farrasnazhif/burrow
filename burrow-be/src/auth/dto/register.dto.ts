import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

// Messages are copied from the web app's dummy API, which the forms already show.
// Type checks sit just above the field: decorators run bottom-up, so a wrong type is reported first.
export class RegisterDto {
  // Trimmed first, so a name of only spaces fails MinLength.
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @MinLength(1, { message: 'Tell us your name.' })
  @MaxLength(60, { message: 'Keep your name under 60 characters.' })
  @IsString({ message: 'Tell us your name.' })
  name: string;

  @Matches(/^[a-z0-9_]{3,20}$/, {
    message: 'Use 3–20 lowercase letters, numbers or _.',
  })
  @IsString({ message: 'Use 3–20 lowercase letters, numbers or _.' })
  username: string;

  @IsEmail({}, { message: 'That email looks off. Check for a typo.' })
  email: string;

  @MinLength(8, { message: 'Use at least 8 characters.' })
  @IsString({ message: 'Use at least 8 characters.' })
  password: string;
}
