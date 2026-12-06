import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

@Module({
  // Reads .env into ConfigService for every module.
  imports: [ConfigModule.forRoot({ isGlobal: true })],
})
export class AppModule {}
