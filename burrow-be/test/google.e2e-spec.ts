import { ExecutionContext, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { GoogleAuthGuard } from '../src/auth/google/google-auth.guard';
import type { GoogleProfile } from '../src/auth/google/google.strategy';
import { PrismaService } from '../src/prisma/prisma.service';
import { PASSWORD, refreshCookieOf, registerUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

describe('Google sign-in (e2e)', () => {
  describe('GET /auth/google', () => {
    it("redirects to Google's consent screen with our client id and callback", async () => {
      const app = await createTestApp();

      const res = await request(app.getHttpServer())
        .get('/api/v1/auth/google')
        .expect(302);
      const url = new URL(res.headers.location);
      expect(url.origin + url.pathname).toBe(
        'https://accounts.google.com/o/oauth2/v2/auth',
      );
      expect(url.searchParams.get('client_id')).toBe('test-google-client');
      expect(url.searchParams.get('redirect_uri')).toBe(
        'http://localhost:8080/api/v1/auth/google/callback',
      );
      expect(url.searchParams.get('scope')).toBe('email profile');
      await app.close();
    });
  });

  describe('GET /auth/google/callback', () => {
    let app: INestApplication<App>;
    let prisma: PrismaService;
    // What the fake guard says Google answered; null = the user cancelled.
    let google: GoogleProfile | null;

    beforeAll(async () => {
      app = await createTestApp((builder) =>
        builder.overrideGuard(GoogleAuthGuard).useValue({
          canActivate: (ctx: ExecutionContext) => {
            ctx
              .switchToHttp()
              .getRequest<{ user: GoogleProfile | null }>().user = google;
            return true;
          },
        }),
      );
      prisma = app.get(PrismaService);
    });

    beforeEach(() => resetDb(prisma));

    afterAll(async () => {
      await resetDb(prisma);
      await app.close();
    });

    const callback = () =>
      request(app.getHttpServer()).get('/api/v1/auth/google/callback');

    it('creates an account without a password, sets the cookie and lands on /today', async () => {
      google = {
        googleId: 'g-1',
        email: 'rafi.p@gmail.com',
        name: 'Rafi Pratama',
      };

      const res = await callback().expect(302);

      expect(res.headers.location).toBe('http://localhost:3000/today');
      const user = await prisma.user.findUniqueOrThrow({
        where: { googleId: 'g-1' },
      });
      expect(user).toMatchObject({
        email: 'rafi.p@gmail.com',
        username: 'rafip',
        name: 'Rafi Pratama',
        passwordHash: null,
      });
      // The web app's first move on /today: trade the cookie for an access token.
      const refreshed = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Cookie', refreshCookieOf(res))
        .expect(200);
      expect((refreshed.body as { user: { id: string } }).user.id).toBe(
        user.id,
      );
    });

    it('signs the same Google account into the same burrow next time', async () => {
      google = {
        googleId: 'g-1',
        email: 'rafi.p@gmail.com',
        name: 'Rafi Pratama',
      };
      await callback().expect(302);
      await callback().expect(302);

      expect(await prisma.user.count()).toBe(1);
    });

    it('links Google to an existing account with the same email, keeping its password', async () => {
      const existing = await registerUser(app);
      google = { googleId: 'g-2', email: existing.email, name: 'Someone' };

      await callback().expect(302);

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: existing.id },
      });
      expect(user.googleId).toBe('g-2');
      expect(user.name).toBe('Test User'); // not overwritten by Google
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: existing.email, password: PASSWORD })
        .expect(200);
    });

    it('picks a free username when the natural one is taken', async () => {
      const taken = await registerUser(app);
      google = {
        googleId: 'g-3',
        email: `${taken.username}@gmail.com`,
        name: 'Twin',
      };

      await callback().expect(302);

      const user = await prisma.user.findUniqueOrThrow({
        where: { googleId: 'g-3' },
      });
      expect(user.username).toBe(`${taken.username}1`);
    });

    it('sends the user back to login when they cancel or Google has no verified email', async () => {
      google = null;
      expect((await callback().expect(302)).headers.location).toBe(
        'http://localhost:3000/login',
      );

      google = { googleId: 'g-4', email: null, name: 'Unverified' };
      const res = await callback().expect(302);
      expect(res.headers.location).toBe('http://localhost:3000/login');
      expect(res.headers['set-cookie']).toBeUndefined();
      expect(await prisma.user.count()).toBe(0);
    });
  });
});
