import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { addDays, todayIn, weekday } from '../src/domain/date';
import { PrismaService } from '../src/prisma/prisma.service';
import { registerUser, type TestUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

interface CheckInBody {
  done: boolean;
  streak: number;
  bestStreak: number;
  layer: string;
  milestone: string | null;
}
interface TodayBody {
  date: string;
  habits: {
    name: string;
    dueToday: boolean;
    week: string[];
    doneToday: boolean;
  }[];
  personalBest: { days: number; habitName: string; endedOn: string } | null;
}

describe('Check-ins, Today and calendar (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let rafi: TestUser;
  const today = todayIn('Asia/Jakarta');

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDb(prisma);
    rafi = await registerUser(app, 'Rafi');
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  const http = (user: TestUser = rafi) => ({
    get: (url: string) =>
      request(app.getHttpServer())
        .get(url)
        .set('Authorization', `Bearer ${user.accessToken}`),
    put: (url: string) =>
      request(app.getHttpServer())
        .put(url)
        .set('Authorization', `Bearer ${user.accessToken}`),
    delete: (url: string) =>
      request(app.getHttpServer())
        .delete(url)
        .set('Authorization', `Bearer ${user.accessToken}`),
    patch: (url: string, body: object) =>
      request(app.getHttpServer())
        .patch(url)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send(body),
  });

  /** A daily habit started `daysAgo` days ago, tended on each of the given past days. */
  async function habitWith(
    daysAgo: number,
    tendedDaysAgo: number[] = [],
    name = 'Read 10 pages',
    user = rafi,
  ) {
    const res = await request(app.getHttpServer())
      .post('/api/v1/habits')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ name, category: 'LEARNING', startDate: addDays(today, -daysAgo) })
      .expect(201);
    const id = (res.body as { id: string }).id;
    await prisma.checkIn.createMany({
      data: tendedDaysAgo.map((n) => ({
        habitId: id,
        date: new Date(`${addDays(today, -n)}T00:00:00Z`),
      })),
    });
    return id;
  }
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i);

  describe('PUT / DELETE /habits/:id/check-ins/:date', () => {
    it('tends today, and tending again changes nothing', async () => {
      const id = await habitWith(3);

      const first = await http()
        .put(`/api/v1/habits/${id}/check-ins/${today}`)
        .expect(200);
      const again = await http()
        .put(`/api/v1/habits/${id}/check-ins/${today}`)
        .expect(200);

      expect(first.body).toEqual({
        habitId: id,
        date: today,
        done: true,
        streak: 1,
        bestStreak: 1,
        layer: 'TOPSOIL',
        milestone: null,
      });
      expect((again.body as CheckInBody).streak).toBe(1);
      expect(await prisma.checkIn.count({ where: { habitId: id } })).toBe(1);
    });

    it('untends', async () => {
      const id = await habitWith(3, [1]);
      await http().put(`/api/v1/habits/${id}/check-ins/${today}`).expect(200);

      const res = await http()
        .delete(`/api/v1/habits/${id}/check-ins/${today}`)
        .expect(200);
      expect(res.body).toMatchObject({
        done: false,
        streak: 1,
        milestone: null,
      });
    });

    it('backfills a missed day and joins the streak back up', async () => {
      const id = await habitWith(5, [1, 3]); // day 2 missing

      const res = await http()
        .put(`/api/v1/habits/${id}/check-ins/${addDays(today, -2)}`)
        .expect(200);
      expect((res.body as CheckInBody).streak).toBe(3);
    });

    it('reaches Roots on day 7 and the Fossil layer on day 30', async () => {
      const roots = await habitWith(10, range(1, 6));
      const fossil = await habitWith(40, range(1, 29), 'Journal');

      const r = (
        await http()
          .put(`/api/v1/habits/${roots}/check-ins/${today}`)
          .expect(200)
      ).body as CheckInBody;
      const f = (
        await http()
          .put(`/api/v1/habits/${fossil}/check-ins/${today}`)
          .expect(200)
      ).body as CheckInBody;

      expect(r).toMatchObject({
        streak: 7,
        layer: 'ROOTS',
        milestone: 'ROOTS',
      });
      expect(f).toMatchObject({
        streak: 30,
        layer: 'FOSSIL',
        milestone: 'FOSSIL',
      });
    });

    it('never celebrates untending', async () => {
      const id = await habitWith(10, range(0, 6));

      const res = await http()
        .delete(`/api/v1/habits/${id}/check-ins/${today}`)
        .expect(200);
      expect(res.body).toMatchObject({
        streak: 6,
        layer: 'TOPSOIL',
        milestone: null,
      });
    });

    it.each([
      ['a future day', () => addDays(today, 1)],
      ['a day before the habit started', () => addDays(today, -4)],
      ['a day that does not exist', () => '2026-02-30'],
      ['something that is not a date', () => 'yesterday'],
    ])('refuses %s → 400', async (_label, date) => {
      const id = await habitWith(3);

      const res = await http()
        .put(`/api/v1/habits/${id}/check-ins/${date()}`)
        .expect(400);
      expect(res.body).toEqual({
        statusCode: 400,
        message: "That day isn't in this habit's calendar.",
        field: 'date',
      });
    });

    it('refuses to tend a paused habit → 400', async () => {
      const id = await habitWith(3);
      await http()
        .patch(`/api/v1/habits/${id}`, { status: 'PAUSED' })
        .expect(200);

      const res = await http()
        .put(`/api/v1/habits/${id}/check-ins/${today}`)
        .expect(400);
      expect((res.body as { message: string }).message).toBe(
        'Resume this habit before tending it.',
      );
    });

    it("refuses someone else's habit → 403, and no login → 401", async () => {
      const nadia = await registerUser(app, 'Nadia');
      const id = await habitWith(3, [], 'Morning run', nadia);

      await http().put(`/api/v1/habits/${id}/check-ins/${today}`).expect(403);
      await request(app.getHttpServer())
        .put(`/api/v1/habits/${id}/check-ins/${today}`)
        .expect(401);
    });
  });

  describe('GET /habits/today', () => {
    it('lists active habits with their week strip and the personal best', async () => {
      await habitWith(30, [0, 1]); // done today
      await habitWith(30, [1], 'Journal'); // still pending today
      const archived = await habitWith(60, range(20, 40), 'Old habit'); // a 21-day run that ended 20 days ago
      await http()
        .patch(`/api/v1/habits/${archived}`, { status: 'ARCHIVED' })
        .expect(200);

      const body = (await http().get('/api/v1/habits/today').expect(200))
        .body as TodayBody;

      expect(body.date).toBe(today);
      expect(body.habits.map((h) => h.name)).toEqual([
        'Read 10 pages',
        'Journal',
      ]); // archived one hidden
      const [read, journal] = body.habits;
      const t = weekday(today);
      expect(read.week).toHaveLength(7);
      expect(read.week[t]).toBe('DONE');
      expect(journal.week[t]).toBe('TODAY');
      expect(journal.week.slice(t + 1).every((c) => c === 'AHEAD')).toBe(true);
      expect(journal).toMatchObject({ dueToday: true, doneToday: false });
      // Counts paused and archived habits too.
      expect(body.personalBest).toEqual({
        days: 21,
        habitName: 'Old habit',
        endedOn: addDays(today, -20),
      });
    });

    it('is not confused with a habit id', async () => {
      const res = await http().get('/api/v1/habits/today').expect(200);
      expect(res.body).toEqual({ date: today, habits: [], personalBest: null });
    });
  });

  describe('GET /habits/:id/calendar', () => {
    it('gives one state per day of the month', async () => {
      const id = await habitWith(3, [1]);

      const body = (
        await http()
          .get(`/api/v1/habits/${id}/calendar?month=2026-02`)
          .expect(200)
      ).body as {
        month: string;
        days: { date: string; state: string }[];
      };
      expect(body.month).toBe('2026-02');
      expect(body.days).toHaveLength(28);
      expect(body.days[0]).toEqual({ date: '2026-02-01', state: 'REST' }); // before the habit started
    });

    it("defaults to this month and marks yesterday's tend", async () => {
      const id = await habitWith(3, [1]);

      const body = (
        await http().get(`/api/v1/habits/${id}/calendar`).expect(200)
      ).body as {
        month: string;
        days: { date: string; state: string }[];
      };
      expect(body.month).toBe(today.slice(0, 7));
      const yesterday = addDays(today, -1);
      if (yesterday.startsWith(body.month)) {
        expect(body.days.find((d) => d.date === yesterday)?.state).toBe('DONE');
      }
      expect(body.days.find((d) => d.date === today)?.state).toBe('TODAY');
    });

    it('rejects a bad month → 400', async () => {
      const id = await habitWith(3);

      const res = await http()
        .get(`/api/v1/habits/${id}/calendar?month=2026-13`)
        .expect(400);
      expect(res.body).toMatchObject({
        message: 'Use YYYY-MM.',
        field: 'month',
      });
    });
  });
});
