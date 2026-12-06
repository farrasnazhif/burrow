import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { HeatmapQuery, RangeQuery } from './dto/stats.query';
import { StatsService } from './stats.service';

@Controller('stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  /** GET /stats/summary?range=week|month|year */
  @Get('summary')
  summary(@CurrentUser() me: AuthUser, @Query() { range }: RangeQuery) {
    return this.stats.summary(me.id, range);
  }

  /** GET /stats/series?range= */
  @Get('series')
  series(@CurrentUser() me: AuthUser, @Query() { range }: RangeQuery) {
    return this.stats.series(me.id, range);
  }

  /** GET /stats/categories?range= */
  @Get('categories')
  categories(@CurrentUser() me: AuthUser, @Query() { range }: RangeQuery) {
    return this.stats.categories(me.id, range);
  }

  /** GET /stats/heatmap?weeks=26 */
  @Get('heatmap')
  heatmap(@CurrentUser() me: AuthUser, @Query() { weeks }: HeatmapQuery) {
    return this.stats.heatmap(me.id, weeks);
  }

  /** GET /stats/leaderboard */
  @Get('leaderboard')
  leaderboard(@CurrentUser() me: AuthUser) {
    return this.stats.leaderboard(me.id);
  }
}
