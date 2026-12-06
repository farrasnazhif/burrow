import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Category, HabitStatus } from '../../generated/prisma/enums';

/** GET /habits?q=&category=&status=&sort=&page=&limit= */
export class ListHabitsQuery {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  q: string = '';

  @IsOptional()
  @IsIn(Object.values(Category))
  category?: Category;

  @IsOptional()
  @IsIn(Object.values(HabitStatus))
  status?: HabitStatus;

  @IsOptional()
  @IsIn(['streak', 'name', 'newest'])
  sort: 'streak' | 'name' | 'newest' = 'streak';

  // Query strings arrive as text; @Type turns "2" into 2 before validation.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 5;
}
