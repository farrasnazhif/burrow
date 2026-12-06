import { Controller, Get, Header, Param } from '@nestjs/common';
import { Public } from '../auth/public.decorator';
import { UsersService } from './users.service';

@Controller('avatars')
export class AvatarsController {
  constructor(private readonly users: UsersService) {}

  /** GET /avatars/:userId: the photo itself. Public, because <img> tags can't send a token. */
  @Public()
  @Header('Cache-Control', 'private, max-age=3600')
  @Get(':id')
  avatar(@Param('id') userId: string) {
    return this.users.avatarFile(userId);
  }
}
