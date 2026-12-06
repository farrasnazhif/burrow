import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { CheckInsController } from './check-ins.controller';
import { CheckInsService } from './check-ins.service';
import { HabitsController } from './habits.controller';
import { HabitsService } from './habits.service';

@Module({
  imports: [NotificationsModule], // milestone emails on tend
  controllers: [HabitsController, CheckInsController],
  providers: [HabitsService, CheckInsService],
})
export class HabitsModule {}
