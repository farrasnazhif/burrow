import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Category } from '../../generated/prisma/enums';

/** GET /users?q=&following=true&interest=&sort=&page=&limit= */
export class NeighborsQuery {
  // "@nadia" finds nadia.
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/^@/, '') : value,
  )
  @IsString()
  q: string = '';

  /** Only people you follow. */
  @IsOptional()
  @IsIn(['true', 'false'])
  following?: 'true' | 'false';

  @IsOptional()
  @IsIn(Object.values(Category))
  interest?: Category;

  @IsOptional()
  @IsIn(['deep', 'active', 'name'])
  sort: 'deep' | 'active' | 'name' = 'deep';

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
  limit: number = 6;
}
