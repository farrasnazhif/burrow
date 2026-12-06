import { Module } from '@nestjs/common';
import { AvatarsController } from './avatars.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController, AvatarsController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
