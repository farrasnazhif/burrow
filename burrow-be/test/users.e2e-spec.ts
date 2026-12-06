import { INestApplication } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { AVATAR_TOO_BIG, AVATAR_WRONG_TYPE } from '../src/domain/attachments';
import { PrismaService } from '../src/prisma/prisma.service';
import { PASSWORD, registerUser, type TestUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

interface MeBody {
  id: string;
  avatarUrl: string | null;
  [key: string]: unknown;
}

const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MB = 1024 * 1024;

describe('Users and settings (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let fajar: TestUser;
  let nadia: TestUser;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDb(prisma);
    fajar = await registerUser(app, 'Fajar');
    nadia = await registerUser(app, 'Nadia');
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  const as = (user: TestUser) => ({
    patch: (url: string, body: object) =>
      request(app.getHttpServer())
        .patch(url)
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send(body),
    delete: (url: string) =>
      request(app.getHttpServer())
        .delete(url)
        .set('Authorization', `Bearer ${user.accessToken}`),
    get: (url: string) =>
      request(app.getHttpServer())
        .get(url)
        .set('Authorization', `Bearer ${user.accessToken}`),
    avatar: (file: Buffer, filename: string, contentType: string) =>
      request(app.getHttpServer())
        .post('/api/v1/users/me/avatar')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .attach('file', file, { filename, contentType }),
  });
  const login = (email: string, password: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password });

  describe('PATCH /users/me', () => {
    it('updates profile fields and settings', async () => {
      const res = await as(fajar)
        .patch('/api/v1/users/me', {
          bio: ' Push-ups and piano. ',
          notifyCheers: true,
          dailySummaryTime: '07:00',
        })
        .expect(200);

      expect(res.body).toMatchObject({
        bio: 'Push-ups and piano.',
        notifyCheers: true,
        dailySummaryTime: '07:00',
      });
    });

    it('rejects a username or email someone else has → 409 on that field', async () => {
      const username = await as(fajar)
        .patch('/api/v1/users/me', { username: nadia.username })
        .expect(409);
      const email = await as(fajar)
        .patch('/api/v1/users/me', { email: nadia.email.toUpperCase() })
        .expect(409);

      expect(username.body).toMatchObject({
        field: 'username',
        message: 'That username is taken. Try another.',
      });
      expect(email.body).toMatchObject({
        field: 'email',
        message: 'That email already has a burrow.',
      });
    });

    it('lets you keep your own username', async () => {
      await as(fajar)
        .patch('/api/v1/users/me', { username: fajar.username })
        .expect(200);
    });

    it.each([
      ['dailySummaryTime', { dailySummaryTime: '25:00' }, 'Use HH:MM.'],
      ['bio', { bio: 'x'.repeat(281) }, 'Keep your bio under 280 characters.'],
      ['name', { name: null }, 'Tell us your name.'],
    ])('rejects a bad %s → 400', async (field, body, message) => {
      const res = await as(fajar).patch('/api/v1/users/me', body).expect(400);

      expect(res.body).toEqual({ statusCode: 400, message, field });
    });
  });

  describe('PATCH /users/me/password', () => {
    it('changes the password only with the right current one', async () => {
      const wrong = await as(fajar)
        .patch('/api/v1/users/me/password', {
          currentPassword: 'nope-nope',
          newPassword: 'newpassword',
        })
        .expect(400);
      expect(wrong.body).toMatchObject({
        field: 'currentPassword',
        message: "That's not your current password.",
      });

      await as(fajar)
        .patch('/api/v1/users/me/password', {
          currentPassword: PASSWORD,
          newPassword: 'newpassword',
        })
        .expect(200, { updated: true });
      await login(fajar.email, 'newpassword').expect(200);
      await login(fajar.email, PASSWORD).expect(401);
    });

    it('needs at least 8 characters → 400', async () => {
      await as(fajar)
        .patch('/api/v1/users/me/password', {
          currentPassword: PASSWORD,
          newPassword: 'short',
        })
        .expect(400);
    });
  });

  describe('avatar', () => {
    it('uploads (201) with an absolute URL, serves it publicly, then removes it', async () => {
      const res = await as(fajar)
        .avatar(PNG, 'me.png', 'image/png')
        .expect(201);
      const { avatarUrl } = res.body as MeBody;
      expect(avatarUrl).toMatch(
        new RegExp(
          `^http://localhost:8080/api/v1/avatars/${fajar.id}\\?v=\\d+$`,
        ),
      );

      // No token: <img> tags can't send one.
      const served = await request(app.getHttpServer())
        .get(`/api/v1/avatars/${fajar.id}`)
        .expect(200);
      expect(served.headers['content-type']).toBe('image/png');

      const removed = await as(fajar)
        .delete('/api/v1/users/me/avatar')
        .expect(200);
      expect((removed.body as MeBody).avatarUrl).toBeNull();
      await request(app.getHttpServer())
        .get(`/api/v1/avatars/${fajar.id}`)
        .expect(404);
    });

    it('replaces the old photo file when a new one is uploaded', async () => {
      await as(fajar).avatar(PNG, 'one.png', 'image/png').expect(201);
      const first = (
        await prisma.user.findUniqueOrThrow({ where: { id: fajar.id } })
      ).avatarPath!;
      await as(fajar).avatar(PNG, 'two.webp', 'image/webp').expect(201);

      expect(existsSync(join(process.env.UPLOAD_DIR!, first))).toBe(false);
    });

    it('rejects a PDF → 400 and a photo over 2 MB → 413', async () => {
      const pdf = await as(fajar)
        .avatar(Buffer.from('%PDF'), 'cv.pdf', 'application/pdf')
        .expect(400);
      const big = await as(fajar)
        .avatar(Buffer.alloc(3 * MB), 'holiday.jpg', 'image/jpeg')
        .expect(413);

      expect(pdf.body).toEqual({
        statusCode: 400,
        message: AVATAR_WRONG_TYPE,
        field: 'file',
      });
      expect(big.body).toEqual({ statusCode: 413, message: AVATAR_TOO_BIG });
    });
  });

  describe('DELETE /users/me', () => {
    it('deletes the account with its habits and files, and its tokens stop working', async () => {
      const habit = await request(app.getHttpServer())
        .post('/api/v1/habits')
        .set('Authorization', `Bearer ${fajar.accessToken}`)
        .send({
          name: 'Piano practice',
          category: 'CUSTOM',
          startDate: '2026-11-01',
        })
        .expect(201);
      await as(fajar).avatar(PNG, 'me.png', 'image/png').expect(201);

      const res = await as(fajar).delete('/api/v1/users/me').expect(200);

      expect(res.body).toEqual({ deleted: true });
      expect((res.headers['set-cookie'] as unknown as string[])[0]).toMatch(
        /^burrow_refresh=;/,
      );
      expect(
        await prisma.habit.count({
          where: { id: (habit.body as { id: string }).id },
        }),
      ).toBe(0);
      expect(
        existsSync(join(process.env.UPLOAD_DIR!, 'avatars', fajar.id)),
      ).toBe(false);
      await login(fajar.email, PASSWORD).expect(401);
      // The access token is still signed, but the account is gone.
      await as(fajar).get('/api/v1/habits').expect(401);
      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Cookie', fajar.refreshCookie)
        .expect(401);
    });
  });
});
