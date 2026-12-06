import { Controller, Get } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** GET /users/me: the signed-in user's account and settings. */
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.users.me(user.id);
  }
}
