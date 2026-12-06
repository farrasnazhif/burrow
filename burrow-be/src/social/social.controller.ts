import {
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { NeighborsQuery } from './dto/neighbors.query';
import { SocialService } from './social.service';

@Controller()
export class SocialController {
  constructor(private readonly social: SocialService) {}

  /** GET /users: search Neighbors. */
  @Get('users')
  neighbors(@CurrentUser() me: AuthUser, @Query() query: NeighborsQuery) {
    return this.social.neighbors(me.id, query);
  }

  /** GET /users/:username: public profile. (GET /users/me is UsersController, registered first; "me" can't be a username.) */
  @Get('users/:username')
  profile(@CurrentUser() me: AuthUser, @Param('username') username: string) {
    return this.social.profile(me.id, username);
  }

  /** POST /users/:username/follow → 201 { following, followers }. */
  @Post('users/:username/follow')
  follow(@CurrentUser() me: AuthUser, @Param('username') username: string) {
    return this.social.follow(me.id, username, true);
  }

  /** DELETE /users/:username/follow → { following, followers }. */
  @Delete('users/:username/follow')
  unfollow(@CurrentUser() me: AuthUser, @Param('username') username: string) {
    return this.social.follow(me.id, username, false);
  }

  /** POST /habits/:id/cheer → 201 { cheers, cheered }. */
  @Post('habits/:id/cheer')
  cheer(@CurrentUser() me: AuthUser, @Param('id') habitId: string) {
    return this.social.cheer(me.id, habitId, true);
  }

  /** DELETE /habits/:id/cheer → { cheers, cheered }. */
  @Delete('habits/:id/cheer')
  uncheer(@CurrentUser() me: AuthUser, @Param('id') habitId: string) {
    return this.social.cheer(me.id, habitId, false);
  }

  /** GET /feed/neighbors?limit=4 (1–20). */
  @Get('feed/neighbors')
  feed(
    @CurrentUser() me: AuthUser,
    @Query('limit', new DefaultValuePipe(4), ParseIntPipe) limit: number,
  ) {
    return this.social.feed(me.id, Math.min(20, Math.max(1, limit)));
  }
}
