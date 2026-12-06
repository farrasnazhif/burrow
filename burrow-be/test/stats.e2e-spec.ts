import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { addDays, todayIn, weekday } from '../src/domain/date';
import { dbDate } from '../src/habits/habit.view';
import { PrismaService } from '../src/prisma/prisma.service';
import { registerUser, type TestUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

describe('Stats (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let rafi: TestUser;
  const today = todayIn('Asia/Jakarta');

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  // Run: daily for the last 10 days, tended the 2 days before today (today still waiting).
  // Stretch: daily too, tended once 3 days ago, then paused: its done day counts, its missed days don't.
  beforeEach(async () => {
    await resetDb(prisma);
    rafi = await registerUser(app, 'Rafi Pratama');
    const run = await plant({ name: 'Morning run', category: 'FITNESS' });
    const stretch = await plant({ name: 'Stretch', category: 'HEALTH' });
    await prisma.checkIn.createMany({
      data: [
        { habitId: run, date: dbDate(addDays(today, -2)) },
        { habitId: run, date: dbDate(addDays(today, -1)) },
        { habitId: stretch, date: dbDate(addDays(today, -3)) },
      ],
    });
    await prisma.habit.update({
      where: { id: stretch },
      data: { status: 'PAUSED' },
    });
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  async function plant(body: object) {
    const res = await get('/api/v1/habits', 'post')
      .send({ startDate: addDays(today, -9), ...body })
      .expect(201);
    return (res.body as { id: string }).id;
  }
  function get(url: string, method: 'get' | 'post' = 'get') {
    return request(app.getHttpServer())
      [method](url)
      .set('Authorization', `Bearer ${rafi.accessToken}`);
  }

  it('summarises the year: paused habits keep their done days but never count as missed', async () => {
    const res = await get('/api/v1/stats/summary?range=year').expect(200);
    const body = res.body as {
      tended: number;
      done: number;
      due: number;
      to: string;
      weekdays: { done: number; due: number }[];
    };

    expect(body).toMatchObject({
      range: 'year',
      to: today,
      tended: 3,
      done: 3,
      due: 11, // Run: 10 days incl. today; Stretch: its 1 done day
      deepest: { habitName: 'Morning run', streak: 2, layer: 'TOPSOIL' },
      habits: { active: 1, paused: 1, archived: 0, tendedInRange: 2 },
    });
    expect(body.weekdays).toHaveLength(7);
    expect(body.weekdays.reduce((n, w) => n + w.done, 0)).toBe(3);
  });

  it('defaults to this month and buckets the series by day, or by month for a year', async () => {
    const month = (await get('/api/v1/stats/series').expect(200)).body as {
      range: string;
      points: { key: string; done: number; due: number }[];
    };
    expect(month.range).toBe('month');
    expect(month.points).toHaveLength(Number(today.slice(8)));
    expect(month.points.at(-1)).toEqual({ key: today, done: 0, due: 1 });

    const year = (await get('/api/v1/stats/series?range=year').expect(200))
      .body as typeof month;
    expect(year.points).toHaveLength(12);
    expect(year.points.at(-1)!.key).toBe(today.slice(0, 7));
  });

  it('counts tends per category, every category listed', async () => {
    const { items } = (
      await get('/api/v1/stats/categories?range=year').expect(200)
    ).body as {
      items: { category: string; tended: number }[];
    };
    expect(items).toEqual([
      { category: 'HEALTH', tended: 1 },
      { category: 'MIND', tended: 0 },
      { category: 'LEARNING', tended: 0 },
      { category: 'FITNESS', tended: 2 },
      { category: 'CUSTOM', tended: 0 },
    ]);
  });

  it('draws the heatmap from a Monday, so columns are weeks', async () => {
    const body = (await get('/api/v1/stats/heatmap?weeks=2').expect(200))
      .body as {
      weeks: number;
      days: { date: string; count: number }[];
    };
    expect(body.weeks).toBe(2);
    expect(body.days).toHaveLength(7 + weekday(today) + 1);
    expect(weekday(body.days[0].date)).toBe(0);
    expect(body.days.find((d) => d.date === addDays(today, -1))!.count).toBe(1);
  });

  it('ranks active habits by streak, with the 30-day rate', async () => {
    const { items } = (await get('/api/v1/stats/leaderboard').expect(200))
      .body as { items: unknown[] };
    expect(items).toEqual([
      expect.objectContaining({
        name: 'Morning run',
        streak: 2,
        bestStreak: 2,
        last30: { done: 2, due: 10 },
      }),
    ]);
  });

  it('rejects a bad range or week count → 400 with the field', async () => {
    const range = await get('/api/v1/stats/summary?range=decade').expect(400);
    expect(range.body).toEqual({
      statusCode: 400,
      message: 'range must be week, month or year.',
      field: 'range',
    });
    const weeks = await get('/api/v1/stats/heatmap?weeks=54').expect(400);
    expect((weeks.body as { message: string }).message).toBe(
      'weeks must be 1–53.',
    );
  });

  it('needs a login → 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/stats/summary').expect(401);
  });
});
