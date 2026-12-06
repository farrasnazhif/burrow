import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import type { Habit } from '../generated/prisma/client';
import { CreateHabitDto } from './dto/create-habit.dto';
import { ListHabitsQuery } from './dto/list-habits.query';
import { UpdateHabitDto } from './dto/update-habit.dto';
import { HabitOwnerGuard, OwnedHabit } from './habit-owner.guard';
import { HabitsService } from './habits.service';

@Controller('habits')
export class HabitsController {
  constructor(private readonly habits: HabitsService) {}

  /** GET /habits: your habits, searched, filtered, sorted and paged. */
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListHabitsQuery) {
    return this.habits.list(user.id, query);
  }

  /** POST /habits → 201: plant a new habit. */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateHabitDto) {
    return this.habits.create(user.id, dto);
  }

  /** GET /habits/:id: owner only. */
  @UseGuards(HabitOwnerGuard)
  @Get(':id')
  get(@OwnedHabit() habit: Habit) {
    return this.habits.detail(habit);
  }

  /** PATCH /habits/:id: change any field, including status (pause, archive). */
  @UseGuards(HabitOwnerGuard)
  @Patch(':id')
  update(@OwnedHabit() habit: Habit, @Body() dto: UpdateHabitDto) {
    return this.habits.update(habit, dto);
  }

  /** DELETE /habits/:id → { deleted: true }, with its check-ins and files. */
  @UseGuards(HabitOwnerGuard)
  @Delete(':id')
  remove(@OwnedHabit() habit: Habit) {
    return this.habits.remove(habit);
  }
}
