import { ValidateIf } from 'class-validator';

/**
 * The field may be left out, but if sent it must be valid, so `null` is rejected.
 * (class-validator's @IsOptional() also lets null through, which would reach the database.)
 */
export const Optional = () =>
  ValidateIf((_object, value) => value !== undefined);
