import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'That email looks off. Check for a typo.' })
  email: string;

  @MinLength(1, { message: 'Enter your password.' })
  @IsString({ message: 'Enter your password.' })
  password: string;

  /** "Keep me logged in": the refresh token lasts 30 days instead of 7. */
  @IsOptional()
  @IsBoolean()
  remember?: boolean;
}
