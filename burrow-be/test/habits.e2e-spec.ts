import { INestApplication } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { addDays, todayIn } from '../src/domain/date';
import { PrismaService } from '../src/prisma/prisma.service';
import { registerUser, type TestUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

interface HabitBody {
  id: string;
  name: string;
  streak: number;
  [key: string]: unknown;
}
interface ListBody {
  items: HabitBody[];
  total: number;
  page: number;
  limit: number;
  counts: Record<string, number>;
}

describe('Habits (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let rafi: TestUser;
  let nadia: TestUser;
  const today = todayIn('Asia/Jakarta');
  const valid = {
    name: 'Read 10 pages',
    category: 'LEARNING',
    startDate: '2026-11-01',
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDb(prisma);
    rafi = await registerUser(app, 'Rafi');
    nadia = await registerUser(app, 'Nadia');
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  const as = (user: TestUser) => ({
    get: (url: string) =>
      request(app.getHttpServer())
        .get(url)
        .set('Authorization', `Bearer ${user.accessToken}`),
    post: (url: string, body: object) =>
      request(app.getHttpServer())
        .post(url)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send(body),
    patch: (url: string, body: object) =>
      request(app.getHttpServer())
        .patch(url)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send(body),
    delete: (url: string) =>
      request(app.getHttpServer())
        .delete(url)
        .set('Authorization', `Bearer ${user.accessToken}`),
  });
  const plant = async (user: TestUser, body: object = {}) =>
    (
      await as(user)
        .post('/api/v1/habits', { ...valid, ...body })
        .expect(201)
    ).body as HabitBody;

  describe('POST /habits', () => {
    it('plants a habit with defaults → 201', async () => {
      const habit = await plant(rafi);

      expect(habit).toMatchObject({
        name: 'Read 10 pages',
        description: '',
        priority: 'MEDIUM',
        schedule: 'DAILY',
        days: [],
        dueTime: null,
        startDate: '2026-11-01',
        visibility: 'PUBLIC',
        status: 'ACTIVE',
        remindDayBefore: true,
        inDailySummary: true,
        streak: 0,
        bestStreak: 0,
        layer: 'TOPSOIL',
        doneToday: false,
        userId: rafi.id,
      });
    });

    it("uses the owner's default visibility when none is sent", async () => {
      await prisma.user.update({
        where: { id: rafi.id },
        data: { defaultVisibility: 'PRIVATE' },
      });

      expect((await plant(rafi)).visibility).toBe('PRIVATE');
    });

    it('sorts and de-duplicates the weekdays of a DAYS habit', async () => {
      expect(
        (await plant(rafi, { schedule: 'DAYS', days: [4, 0, 0] })).days,
      ).toEqual([0, 4]);
    });

    it.each([
      ['name', { name: '  ' }, 'Give your habit a name.'],
      ['days', { schedule: 'DAYS', days: [] }, 'Pick at least one day.'],
      ['days', { schedule: 'DAYS' }, 'Pick at least one day.'],
      ['dueTime', { dueTime: '25:00' }, 'Use HH:MM.'],
      ['startDate', { startDate: 'tomorrow' }, 'Use YYYY-MM-DD.'],
    ])('rejects a bad %s with 400', async (field, change, message) => {
      const res = await as(rafi)
        .post('/api/v1/habits', { ...valid, ...change })
        .expect(400);

      expect(res.body).toEqual({ statusCode: 400, message, field });
    });

    it('needs a login → 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/habits')
        .send(valid)
        .expect(401);
    });
  });

  describe('GET /habits/:id', () => {
    it('shows the owner the detail with streak numbers from check-ins', async () => {
      const habit = await plant(rafi, { startDate: addDays(today, -10) });
      await prisma.checkIn.createMany({
        data: [today, addDays(today, -1), addDays(today, -5)].map((d) => ({
          habitId: habit.id,
          date: new Date(`${d}T00:00:00Z`),
        })),
      });

      const res = await as(rafi).get(`/api/v1/habits/${habit.id}`).expect(200);
      expect(res.body).toMatchObject({
        streak: 2,
        bestStreak: 2,
        doneToday: true,
        today,
        totalTended: 3,
        last30: { done: 3, due: 11 }, // started 10 days ago, so 11 due days including today
        attachmentCount: 0,
      });
    });

    it("refuses someone else's habit → 403", async () => {
      const habit = await plant(nadia);

      const res = await as(rafi).get(`/api/v1/habits/${habit.id}`).expect(403);
      expect(res.body).toEqual({
        statusCode: 403,
        message:
          "This habit lives in someone else's burrow. Only its owner can change it.",
      });
    });

    it('answers a missing habit → 404', async () => {
      await as(rafi).get('/api/v1/habits/nope').expect(404);
    });
  });

  describe('PATCH /habits/:id', () => {
    it('lets the owner pause it and change fields → 200', async () => {
      const habit = await plant(rafi);

      const res = await as(rafi)
        .patch(`/api/v1/habits/${habit.id}`, {
          status: 'PAUSED',
          priority: 'HIGH',
        })
        .expect(200);
      expect(res.body).toMatchObject({
        status: 'PAUSED',
        priority: 'HIGH',
        name: 'Read 10 pages',
      });
    });

    it("refuses to change someone else's habit → 403", async () => {
      const habit = await plant(nadia);

      await as(rafi)
        .patch(`/api/v1/habits/${habit.id}`, { name: 'Mine now' })
        .expect(403);
    });

    it('refuses switching to specific days without any days → 400', async () => {
      const habit = await plant(rafi);

      const res = await as(rafi)
        .patch(`/api/v1/habits/${habit.id}`, { schedule: 'DAYS' })
        .expect(400);
      expect(res.body).toMatchObject({
        message: 'Pick at least one day.',
        field: 'days',
      });
    });

    it('rejects null for required fields but allows clearing the due time', async () => {
      const habit = await plant(rafi, { dueTime: '21:00' });

      await as(rafi)
        .patch(`/api/v1/habits/${habit.id}`, { name: null })
        .expect(400);
      const res = await as(rafi)
        .patch(`/api/v1/habits/${habit.id}`, { dueTime: null })
        .expect(200);
      expect((res.body as HabitBody).dueTime).toBeNull();
    });
  });

  describe('DELETE /habits/:id', () => {
    it('removes the habit, its check-ins and its files', async () => {
      const habit = await plant(rafi);
      await prisma.checkIn.create({
        data: { habitId: habit.id, date: new Date(`${today}T00:00:00Z`) },
      });
      const folder = join(process.env.UPLOAD_DIR!, 'attachments', habit.id);
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, 'page.jpg'), 'x');

      const res = await as(rafi)
        .delete(`/api/v1/habits/${habit.id}`)
        .expect(200);

      expect(res.body).toEqual({ deleted: true });
      await as(rafi).get(`/api/v1/habits/${habit.id}`).expect(404);
      expect(await prisma.checkIn.count({ where: { habitId: habit.id } })).toBe(
        0,
      );
      expect(existsSync(folder)).toBe(false);
    });

    it("refuses to delete someone else's habit → 403", async () => {
      const habit = await plant(nadia);

      await as(rafi).delete(`/api/v1/habits/${habit.id}`).expect(403);
    });
  });

  describe('GET /habits', () => {
    beforeEach(async () => {
      const a = await plant(rafi, {
        name: 'Morning run',
        category: 'FITNESS',
        startDate: addDays(today, -5),
      });
      await plant(rafi, { name: 'Read 10 pages', category: 'LEARNING' });
      await plant(rafi, { name: 'Read the docs', category: 'LEARNING' });
      const paused = await plant(rafi, { name: 'Journal', category: 'MIND' });
      await as(rafi)
        .patch(`/api/v1/habits/${paused.id}`, { status: 'PAUSED' })
        .expect(200);
      await plant(nadia, { name: 'Read in bed' }); // someone else's: never listed
      // A 3-day streak puts "Morning run" first when sorting by streak.
      await prisma.checkIn.createMany({
        data: [0, 1, 2].map((i) => ({
          habitId: a.id,
          date: new Date(`${addDays(today, -i)}T00:00:00Z`),
        })),
      });
    });

    const list = async (query: string) =>
      (await as(rafi).get(`/api/v1/habits${query}`).expect(200))
        .body as ListBody;
    const names = (body: ListBody) => body.items.map((h) => h.name);

    it('lists only your habits, longest streak first, 5 per page by default', async () => {
      const body = await list('');

      expect(names(body)).toEqual([
        'Morning run',
        'Journal',
        'Read 10 pages',
        'Read the docs',
      ]);
      expect(body).toMatchObject({ total: 4, page: 1, limit: 5 });
      expect(body.items[0].streak).toBe(3);
    });

    it('searches names case-insensitively', async () => {
      expect(names(await list('?q=READ'))).toEqual([
        'Read 10 pages',
        'Read the docs',
      ]);
    });

    it('filters by category and status', async () => {
      expect(names(await list('?category=LEARNING'))).toEqual([
        'Read 10 pages',
        'Read the docs',
      ]);
      expect(names(await list('?status=PAUSED'))).toEqual(['Journal']);
    });

    it('sorts by name and by newest', async () => {
      expect(names(await list('?sort=name'))).toEqual([
        'Journal',
        'Morning run',
        'Read 10 pages',
        'Read the docs',
      ]);
      expect(names(await list('?sort=newest'))[0]).toBe('Journal');
    });

    it('pages through results', async () => {
      const body = await list('?sort=name&page=2&limit=3');

      expect(names(body)).toEqual(['Read the docs']);
      expect(body).toMatchObject({ total: 4, page: 2, limit: 3 });
    });

    it('counts every status regardless of filters', async () => {
      expect((await list('?category=FITNESS')).counts).toEqual({
        ACTIVE: 3,
        PAUSED: 1,
        ARCHIVED: 0,
      });
    });

    it('rejects bad query values → 400', async () => {
      await as(rafi).get('/api/v1/habits?limit=51').expect(400);
      await as(rafi).get('/api/v1/habits?sort=random').expect(400);
    });
  });
});
