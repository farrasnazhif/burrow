import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';
import { PASSWORD, refreshCookieOf, registerUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

interface AuthBody {
  accessToken: string;
  user: Record<string, unknown> & { id: string };
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    app = await createTestApp();
    http = request(app.getHttpServer());
  });

  beforeEach(() => resetDb(app.get(PrismaService)));

  afterAll(async () => {
    await resetDb(app.get(PrismaService));
    await app.close();
  });

  const valid = {
    name: 'Rafi Pratama',
    username: 'rafi',
    email: 'Rafi@Student.ac.id',
    password: PASSWORD,
  };

  describe('POST /auth/register', () => {
    it('creates the account, returns an access token and sets the refresh cookie', async () => {
      const res = await http
        .post('/api/v1/auth/register')
        .send(valid)
        .expect(201);

      const body = res.body as AuthBody;
      expect(typeof body.accessToken).toBe('string');
      expect(body).toMatchObject({
        user: {
          username: 'rafi',
          email: 'rafi@student.ac.id',
          bio: '',
          avatarUrl: null,
          interests: [],
        },
      });
      expect(body.user).not.toHaveProperty('passwordHash');
      const cookie = (res.headers['set-cookie'] as unknown as string[])[0];
      expect(cookie).toMatch(/^burrow_refresh=/);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain('Path=/api/v1/auth');
      expect(cookie).toContain(`Max-Age=${7 * 86_400}`);
    });

    it.each([
      ['email', { email: 'rafi@' }, 'That email looks off. Check for a typo.'],
      ['password', { password: 'short' }, 'Use at least 8 characters.'],
      [
        'username',
        { username: 'Rafi!' },
        'Use 3–20 lowercase letters, numbers or _.',
      ],
      ['name', { name: '   ' }, 'Tell us your name.'],
    ])(
      'rejects a bad %s with 400 and names the field',
      async (field, change, message) => {
        const res = await http
          .post('/api/v1/auth/register')
          .send({ ...valid, ...change })
          .expect(400);

        expect(res.body).toEqual({ statusCode: 400, message, field });
      },
    );

    it('rejects unknown fields', async () => {
      await http
        .post('/api/v1/auth/register')
        .send({ ...valid, role: 'ADMIN' })
        .expect(400);
    });

    it('rejects a taken email (any letter case) with 409 on the email field', async () => {
      await http.post('/api/v1/auth/register').send(valid).expect(201);

      const res = await http
        .post('/api/v1/auth/register')
        .send({ ...valid, username: 'rafi2', email: 'RAFI@student.ac.id' })
        .expect(409);
      expect(res.body).toEqual({
        statusCode: 409,
        message: 'That email already has a burrow. Try logging in.',
        field: 'email',
      });
    });

    it('rejects a taken username with 409 on the username field', async () => {
      await http.post('/api/v1/auth/register').send(valid).expect(201);

      const res = await http
        .post('/api/v1/auth/register')
        .send({ ...valid, email: 'other@test.local' })
        .expect(409);
      expect((res.body as { field: string }).field).toBe('username');
    });
  });

  describe('POST /auth/login', () => {
    it('logs in with the right password', async () => {
      const user = await registerUser(app);

      const res = await http
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: PASSWORD })
        .expect(200);
      const body = res.body as AuthBody;
      expect(body.user.id).toBe(user.id);
      expect(typeof body.accessToken).toBe('string');
    });

    it('keeps "Keep me logged in" sessions for 30 days', async () => {
      const user = await registerUser(app);

      const res = await http
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: PASSWORD, remember: true })
        .expect(200);
      expect((res.headers['set-cookie'] as unknown as string[])[0]).toContain(
        `Max-Age=${30 * 86_400}`,
      );
    });

    it('answers a wrong password and an unknown email the same way', async () => {
      const user = await registerUser(app);
      const body = {
        statusCode: 401,
        message: "That email and password don't match.",
      };

      const wrong = await http
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: 'nope-nope' });
      const unknown = await http
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@test.local', password: PASSWORD });
      expect(wrong.status).toBe(401);
      expect(wrong.body).toEqual(body);
      expect(unknown.body).toEqual(body);
    });
  });

  describe('protected routes', () => {
    it('reject a request without a token with 401', async () => {
      const res = await http.get('/api/v1/users/me').expect(401);

      expect(res.body).toEqual({
        statusCode: 401,
        message: 'Please log in again.',
      });
    });

    it('reject a forged token', async () => {
      await http
        .get('/api/v1/users/me')
        .set('Authorization', 'Bearer not.a.jwt')
        .expect(401);
    });

    it('let a valid access token through', async () => {
      const user = await registerUser(app);

      const res = await http
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .expect(200);
      expect(res.body).toMatchObject({ id: user.id, username: user.username });
    });
  });

  describe('POST /auth/refresh', () => {
    it('trades the cookie for a new access token and a new cookie', async () => {
      const user = await registerUser(app);

      const res = await http
        .post('/api/v1/auth/refresh')
        .set('Cookie', user.refreshCookie)
        .expect(200);
      const body = res.body as AuthBody;
      expect(typeof body.accessToken).toBe('string');
      expect(body.user.id).toBe(user.id);
      expect(refreshCookieOf(res)).not.toBe(user.refreshCookie);
    });

    it('rejects a missing cookie', async () => {
      await http.post('/api/v1/auth/refresh').expect(401);
    });

    it('treats reuse of an old cookie as theft and ends every session', async () => {
      const user = await registerUser(app);
      const rotated = await http
        .post('/api/v1/auth/refresh')
        .set('Cookie', user.refreshCookie)
        .expect(200);

      // The old cookie again: refused, and the newer one stops working too.
      await http
        .post('/api/v1/auth/refresh')
        .set('Cookie', user.refreshCookie)
        .expect(401);
      await http
        .post('/api/v1/auth/refresh')
        .set('Cookie', refreshCookieOf(rotated))
        .expect(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('revokes the refresh token and clears the cookie', async () => {
      const user = await registerUser(app);

      const res = await http
        .post('/api/v1/auth/logout')
        .set('Cookie', user.refreshCookie)
        .expect(204);
      expect((res.headers['set-cookie'] as unknown as string[])[0]).toMatch(
        /^burrow_refresh=;/,
      );
      await http
        .post('/api/v1/auth/refresh')
        .set('Cookie', user.refreshCookie)
        .expect(401);
    });

    it('succeeds even without a cookie', async () => {
      await http.post('/api/v1/auth/logout').expect(204);
    });
  });

  it('lets a seeded-style bcrypt account log in', async () => {
    // The demo seed hashes with bcrypt cost 10, the same as register.
    await http.post('/api/v1/auth/register').send(valid).expect(201);
    await http
      .post('/api/v1/auth/login')
      .send({ email: valid.email, password: PASSWORD })
      .expect(200);
  });
});
