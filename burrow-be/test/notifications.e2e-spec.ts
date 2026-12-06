import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { addDays, todayIn } from '../src/domain/date';
import { dbDate } from '../src/habits/habit.view';
import type { Email } from '../src/notifications/emails';
import { MailService } from '../src/notifications/mail.service';
import { NotificationsService } from '../src/notifications/notifications.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { registerUser, type TestUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

// Rafi lives in Jakarta (UTC+7). 2026-12-05 is a Saturday, 2026-12-06 a Sunday.
const at = (localDate: string, localTime: string) =>
  new Date(`${localDate}T${localTime}:00+07:00`);

describe('Email notifications (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let notifications: NotificationsService;
  let send: jest.SpyInstance<Promise<void>, [Email]>;
  let rafi: TestUser;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    notifications = app.get(NotificationsService);
    // Calls through to the JSON transport (.env.test has no SMTP_HOST), so nothing leaves the machine.
    send = jest.spyOn(app.get(MailService), 'send');
  });

  beforeEach(async () => {
    await resetDb(prisma);
    rafi = await registerUser(app, 'Rafi Pratama');
    send.mockClear();
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  async function plant(body: object, tended: string[] = []) {
    const res = await request(app.getHttpServer())
      .post('/api/v1/habits')
      .set('Authorization', `Bearer ${rafi.accessToken}`)
      .send({ startDate: '2026-11-01', category: 'MIND', ...body })
      .expect(201);
    const id = (res.body as { id: string }).id;
    await prisma.checkIn.createMany({
      data: tended.map((d) => ({ habitId: id, date: dbDate(d) })),
    });
    return id;
  }
  const sent = () => send.mock.calls.map(([email]) => email);

  describe('scheduled (cron tick)', () => {
    it('sends "due tomorrow" at 08:00 their time, only for habits due tomorrow with the reminder on', async () => {
      await plant({ name: 'Read 10 pages', dueTime: '21:00' });
      await plant({ name: 'Gym', schedule: 'DAYS', days: [0] }); // Mondays; tomorrow is Sunday
      await plant({ name: 'Journal', remindDayBefore: false });

      await notifications.tick(at('2026-12-05', '08:00'));

      expect(sent()).toEqual([
        expect.objectContaining({
          to: rafi.email,
          subject: 'Due tomorrow: 1 habit',
          items: ['Read 10 pages · by 21:00'],
        }),
      ]);
    });

    it('sends the daily summary at their chosen time with what is still waiting', async () => {
      await prisma.user.update({
        where: { id: rafi.id },
        data: { dailySummaryTime: '20:00', notifyDueTomorrow: false },
      });
      await plant({ name: 'Read 10 pages' }, ['2026-12-03', '2026-12-04']);
      await plant({ name: 'Meditate' }, ['2026-12-05']); // already tended today
      await plant({ name: 'Journal', inDailySummary: false });

      await notifications.tick(at('2026-12-05', '20:00'));

      expect(sent()).toEqual([
        expect.objectContaining({
          subject: '1 habit still waiting today',
          items: ['Read 10 pages · 2 days deep'],
        }),
      ]);
    });

    it('sends nothing outside the slot, or when the reminders are off', async () => {
      await plant({ name: 'Read 10 pages' });
      await notifications.tick(at('2026-12-05', '12:00'));
      await notifications.tick(at('2026-12-05', '20:15')); // the 20:00 slot has passed

      await prisma.user.update({
        where: { id: rafi.id },
        data: { notifyDueTomorrow: false, notifyDailySummary: false },
      });
      await notifications.tick(at('2026-12-05', '08:00'));
      await notifications.tick(at('2026-12-05', '20:00'));

      expect(sent()).toEqual([]);
    });

    it("sends the weekly report on Sunday 19:00, instead of that day's summary", async () => {
      await prisma.user.update({
        where: { id: rafi.id },
        data: { dailySummaryTime: '19:00' },
      });
      // Tended Mon–Thu; Fri and Sat missed; Sunday still waiting → 4 of 7.
      await plant({ name: 'Read 10 pages' }, [
        '2026-11-30',
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
      ]);

      await notifications.tick(at('2026-12-06', '19:00'));

      expect(sent()).toEqual([
        expect.objectContaining({
          subject: 'Your week in the burrow: 57%',
          items: ['Tended 4 of 7 (57%)', 'Best day: Monday'],
        }),
      ]);
    });
  });

  describe('milestones', () => {
    it('emails when a tend reaches a new layer', async () => {
      const today = todayIn('Asia/Jakarta');
      const days = Array.from({ length: 6 }, (_, i) => addDays(today, i - 6));
      const id = await plant(
        { name: 'Read 10 pages', startDate: days[0] },
        days,
      );

      const res = await request(app.getHttpServer())
        .put(`/api/v1/habits/${id}/check-ins/${today}`)
        .set('Authorization', `Bearer ${rafi.accessToken}`)
        .expect(200);
      expect((res.body as { milestone: string }).milestone).toBe('ROOTS');

      // The email is sent after the response (fire and forget), so wait for it.
      await waitFor(() =>
        expect(sent()).toEqual([
          expect.objectContaining({
            to: rafi.email,
            subject: '7 days deep!',
            intro: 'Read 10 pages grew roots.',
          }),
        ]),
      );
    });

    it('stays quiet when milestone emails are off', async () => {
      await prisma.user.update({
        where: { id: rafi.id },
        data: { notifyMilestones: false },
      });
      await notifications.milestone(
        { userId: rafi.id, name: 'Read 10 pages' },
        'FOSSIL',
      );
      expect(sent()).toEqual([]);
    });
  });
});

async function waitFor(check: () => void, timeoutMs = 2000) {
  const end = Date.now() + timeoutMs;
  for (;;) {
    try {
      return check();
    } catch (err) {
      if (Date.now() > end) throw err;
      await new Promise((r) => setTimeout(r, 20));
    }
  }
}
