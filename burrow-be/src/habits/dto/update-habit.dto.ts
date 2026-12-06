import { PartialType } from '@nestjs/mapped-types';
import { IsIn } from 'class-validator';
import { Optional } from '../../common/optional.decorator';
import { HabitStatus } from '../../generated/prisma/enums';
import { CreateHabitDto } from './create-habit.dto';

// Same rules as create, every field optional: send only what changed. Null is still rejected (except dueTime).
export class UpdateHabitDto extends PartialType(CreateHabitDto, {
  skipNullProperties: false,
}) {
  /** Pause or archive (or bring back) a habit. */
  @Optional()
  @IsIn(Object.values(HabitStatus))
  status?: HabitStatus;
}
