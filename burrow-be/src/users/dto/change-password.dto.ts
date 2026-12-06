import { IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @MinLength(1, { message: 'Enter your current password.' })
  @IsString({ message: 'Enter your current password.' })
  currentPassword: string;

  @MinLength(8, { message: 'Use at least 8 characters.' })
  @IsString({ message: 'Use at least 8 characters.' })
  newPassword: string;
}
