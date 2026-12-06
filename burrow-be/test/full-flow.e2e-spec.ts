import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { todayIn } from '../src/domain/date';
import { PrismaService } from '../src/prisma/prisma.service';
import { PASSWORD, refreshCookieOf, registerUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

// One user's whole journey through the API, the way the web app drives it.
describe('Full flow (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await resetDb(prisma);
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  it('register → log in → plant → upload → tend → stats → a neighbor cheers → delete account', async () => {
    const today = todayIn('Asia/Jakarta');

    // Register, then log out and back in, as a returning user would.
    const signup = await http()
      .post('/api/v1/auth/register')
      .send({
        name: 'Rafi Pratama',
        username: 'rafi',
        email: 'rafi@flow.test',
        password: PASSWORD,
      })
      .expect(201);
    await http()
      .post('/api/v1/auth/logout')
      .set('Cookie', refreshCookieOf(signup))
      .expect(204);
    const login = await http()
      .post('/api/v1/auth/login')
      .send({ email: 'rafi@flow.test', password: PASSWORD, remember: true })
      .expect(200);

    // On the next page load the web app trades the refresh cookie for an access token.
    const refreshed = await http()
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookieOf(login))
      .expect(200);
    const auth = `Bearer ${(refreshed.body as { accessToken: string }).accessToken}`;

    // Plant a habit and attach a photo.
    const planted = await http()
      .post('/api/v1/habits')
      .set('Authorization', auth)
      .send({
        name: 'Read 10 pages',
        category: 'LEARNING',
        startDate: today,
        dueTime: '21:00',
      })
      .expect(201);
    const habitId = (planted.body as { id: string }).id;
    await http()
      .post(`/api/v1/habits/${habitId}/attachments`)
      .set('Authorization', auth)
      .attach('file', Buffer.from('\x89PNG\r\n\x1a\n'), {
        filename: 'book.png',
        contentType: 'image/png',
      })
      .expect(201);

    // Tend it from the Today page.
    const tend = await http()
      .put(`/api/v1/habits/${habitId}/check-ins/${today}`)
      .set('Authorization', auth)
      .expect(200);
    expect(tend.body).toMatchObject({
      done: true,
      streak: 1,
      layer: 'TOPSOIL',
      milestone: null,
    });

    const todayPage = await http()
      .get('/api/v1/habits/today')
      .set('Authorization', auth)
      .expect(200);
    expect(todayPage.body).toMatchObject({
      date: today,
      habits: [{ name: 'Read 10 pages', doneToday: true, streak: 1 }],
    });

    const detail = await http()
      .get(`/api/v1/habits/${habitId}`)
      .set('Authorization', auth)
      .expect(200);
    expect(detail.body).toMatchObject({ attachmentCount: 1, totalTended: 1 });

    const stats = await http()
      .get('/api/v1/stats/summary?range=week')
      .set('Authorization', auth)
      .expect(200);
    expect(stats.body).toMatchObject({
      tended: 1,
      done: 1,
      due: 1,
      habits: { active: 1 },
    });

    // A neighbor finds Rafi, follows and cheers, but can't tend Rafi's habit.
    const nadia = await registerUser(app, 'Nadia Putri');
    const asNadia = `Bearer ${nadia.accessToken}`;
    await http()
      .post('/api/v1/users/rafi/follow')
      .set('Authorization', asNadia)
      .expect(201);
    await http()
      .post(`/api/v1/habits/${habitId}/cheer`)
      .set('Authorization', asNadia)
      .expect(201);
    await http()
      .put(`/api/v1/habits/${habitId}/check-ins/${today}`)
      .set('Authorization', asNadia)
      .expect(403);
    const profile = await http()
      .get('/api/v1/users/rafi')
      .set('Authorization', asNadia)
      .expect(200);
    expect(profile.body).toMatchObject({
      followers: 1,
      habits: [{ name: 'Read 10 pages', cheers: 1 }],
    });

    // Rafi leaves: the account and everything in it is gone, and the old token stops working.
    await http()
      .delete('/api/v1/users/me')
      .set('Authorization', auth)
      .expect(200);
    await http().get('/api/v1/users/me').set('Authorization', auth).expect(401);
    expect(await prisma.habit.count({ where: { id: habitId } })).toBe(0);
  });
});
