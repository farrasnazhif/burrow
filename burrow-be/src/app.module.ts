import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AttachmentsModule } from './attachments/attachments.module';
import { AuthModule } from './auth/auth.module';
import { HabitsModule } from './habits/habits.module';
import { PrismaModule } from './prisma/prisma.module';
import { SocialModule } from './social/social.module';
import { UsersModule } from './users/users.module';

@Module({
  // ConfigModule reads .env into ConfigService; PrismaModule provides the database client.
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    HabitsModule,
    AttachmentsModule,
    // After UsersModule, so GET /users/me is matched before GET /users/:username.
    SocialModule,
  ],
})
export class AppModule {}
