import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';
import { registerUser, type TestUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

interface NeighborList {
  items: {
    username: string;
    following: boolean;
    habitCount: number;
    deepestDig: number;
    followers: number;
  }[];
  total: number;
}
interface ProfileBody {
  isMe: boolean;
  following: boolean;
  followers: number;
  habits: {
    id: string;
    name: string;
    cheers: number;
    cheered: boolean;
    week: string[];
  }[];
  wins: { text: string; habit: { name: string } | null }[];
}

describe('Social (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let rafi: TestUser;
  let nadia: TestUser;
  let bima: TestUser;
  let nadiaRun: string; // Nadia's public habit
  let nadiaSecret: string; // Nadia's private habit

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDb(prisma);
    rafi = await registerUser(app, 'Rafi Pratama');
    nadia = await registerUser(app, 'Nadia Putri');
    bima = await registerUser(app, 'Bima Santoso');
    nadiaRun = await plant(nadia, { name: 'Morning run', category: 'FITNESS' });
    nadiaSecret = await plant(nadia, {
      name: 'Sleep by 11',
      category: 'MIND',
      visibility: 'PRIVATE',
    });
    await prisma.user.update({
      where: { id: nadia.id },
      data: { interests: ['FITNESS'] },
    });
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  async function plant(user: TestUser, body: object) {
    const res = await as(user)
      .post('/api/v1/habits', { startDate: '2026-11-01', ...body })
      .expect(201);
    return (res.body as { id: string }).id;
  }
  function as(user: TestUser) {
    const auth = `Bearer ${user.accessToken}`;
    return {
      get: (url: string) =>
        request(app.getHttpServer()).get(url).set('Authorization', auth),
      post: (url: string, body: object = {}) =>
        request(app.getHttpServer())
          .post(url)
          .set('Authorization', auth)
          .send(body),
      delete: (url: string) =>
        request(app.getHttpServer()).delete(url).set('Authorization', auth),
    };
  }

  describe('GET /users (Neighbors)', () => {
    const usernames = (body: NeighborList) =>
      body.items.map((n) => n.username).sort();

    it('lists everyone else who opted in, never yourself', async () => {
      await prisma.user.update({
        where: { id: bima.id },
        data: { showInNeighbors: false },
      });

      const body = (await as(rafi).get('/api/v1/users').expect(200))
        .body as NeighborList;
      expect(usernames(body)).toEqual([nadia.username]);
      expect(body.items[0]).toMatchObject({ habitCount: 2, following: false });
    });

    it('searches by name or @username, filters by interest and by who you follow', async () => {
      await as(rafi).post(`/api/v1/users/${bima.username}/follow`).expect(201);

      expect(
        usernames(
          (await as(rafi).get('/api/v1/users?q=putri').expect(200))
            .body as NeighborList,
        ),
      ).toEqual([nadia.username]);
      expect(
        usernames(
          (await as(rafi).get(`/api/v1/users?q=@${bima.username}`).expect(200))
            .body as NeighborList,
        ),
      ).toEqual([bima.username]);
      expect(
        usernames(
          (await as(rafi).get('/api/v1/users?interest=FITNESS').expect(200))
            .body as NeighborList,
        ),
      ).toEqual([nadia.username]);
      expect(
        usernames(
          (await as(rafi).get('/api/v1/users?following=true').expect(200))
            .body as NeighborList,
        ),
      ).toEqual([bima.username]);
    });

    it('rejects a bad sort → 400', async () => {
      await as(rafi).get('/api/v1/users?sort=random').expect(400);
    });
  });

  describe('GET /users/:username', () => {
    it('shows public habits only, with week cells and cheers', async () => {
      const body = (
        await as(rafi).get(`/api/v1/users/${nadia.username}`).expect(200)
      ).body as ProfileBody;

      expect(body.habits.map((h) => h.name)).toEqual(['Morning run']);
      expect(body.habits[0]).toMatchObject({ cheers: 0, cheered: false });
      expect(body.habits[0].week).toHaveLength(7);
      expect(body).toMatchObject({
        isMe: false,
        following: false,
        followers: 0,
      });
    });

    it("hides a win's habit details when the habit is private", async () => {
      await prisma.win.createMany({
        data: [
          {
            userId: nadia.id,
            habitId: nadiaRun,
            text: 'tended Morning run · 5-day dig',
          },
          {
            userId: nadia.id,
            habitId: nadiaSecret,
            text: 'tended something quietly',
          },
        ],
      });

      const { wins } = (
        await as(rafi).get(`/api/v1/users/${nadia.username}`).expect(200)
      ).body as ProfileBody;
      const byText = Object.fromEntries(wins.map((w) => [w.text, w.habit]));
      expect(byText['tended Morning run · 5-day dig']).toMatchObject({
        name: 'Morning run',
      });
      expect(byText['tended something quietly']).toBeNull();
    });

    it('404s for someone hidden from Neighbors, but you can see yourself', async () => {
      await prisma.user.update({
        where: { id: nadia.id },
        data: { showInNeighbors: false },
      });

      const res = await as(rafi)
        .get(`/api/v1/users/${nadia.username}`)
        .expect(404);
      expect((res.body as { message: string }).message).toBe(
        'No burrow by that name.',
      );
      const own = await as(nadia)
        .get(`/api/v1/users/${nadia.username}`)
        .expect(200);
      expect((own.body as ProfileBody).isMe).toBe(true);
    });

    it('does not mistake /users/me for a username', async () => {
      const res = await as(rafi).get('/api/v1/users/me').expect(200);
      expect((res.body as { email: string }).email).toBe(rafi.email);
    });
  });

  describe('follow', () => {
    it('follows (201) and unfollows, idempotently, with the follower count', async () => {
      const url = `/api/v1/users/${nadia.username}/follow`;

      expect((await as(rafi).post(url).expect(201)).body).toEqual({
        following: true,
        followers: 1,
      });
      expect((await as(rafi).post(url).expect(201)).body).toEqual({
        following: true,
        followers: 1,
      });
      expect((await as(rafi).delete(url).expect(200)).body).toEqual({
        following: false,
        followers: 0,
      });
    });

    it("won't follow yourself → 400, or someone who doesn't exist → 404", async () => {
      const self = await as(rafi)
        .post(`/api/v1/users/${rafi.username}/follow`)
        .expect(400);
      expect((self.body as { message: string }).message).toBe(
        "You're already your own biggest fan.",
      );
      await as(rafi).post('/api/v1/users/nobody_here/follow').expect(404);
    });
  });

  describe('cheers', () => {
    it("cheers (201) and un-cheers a neighbor's public habit", async () => {
      const url = `/api/v1/habits/${nadiaRun}/cheer`;

      expect((await as(rafi).post(url).expect(201)).body).toEqual({
        cheers: 1,
        cheered: true,
      });
      expect((await as(bima).post(url).expect(201)).body).toEqual({
        cheers: 2,
        cheered: true,
      });
      expect((await as(rafi).delete(url).expect(200)).body).toEqual({
        cheers: 1,
        cheered: false,
      });
    });

    it('never your own habit → 403', async () => {
      const res = await as(nadia)
        .post(`/api/v1/habits/${nadiaRun}/cheer`)
        .expect(403);
      expect((res.body as { message: string }).message).toBe(
        'Cheering your own habit? Wumbo admires the confidence, but no.',
      );
    });

    it('never a private habit → 404', async () => {
      await as(rafi).post(`/api/v1/habits/${nadiaSecret}/cheer`).expect(404);
    });

    it('not when the owner turned cheers off → 403', async () => {
      await prisma.user.update({
        where: { id: nadia.id },
        data: { allowCheers: false },
      });

      const res = await as(rafi)
        .post(`/api/v1/habits/${nadiaRun}/cheer`)
        .expect(403);
      expect((res.body as { message: string }).message).toBe(
        'Nadia has cheers turned off.',
      );
    });
  });

  describe('GET /feed/neighbors', () => {
    it("shows the wins of people you follow, newest first, with the habit's cheers", async () => {
      await prisma.win.createMany({
        data: [
          {
            userId: nadia.id,
            habitId: nadiaRun,
            text: 'older',
            createdAt: new Date(Date.now() - 60_000),
          },
          { userId: nadia.id, habitId: nadiaRun, text: 'newer' },
          { userId: bima.id, text: 'not followed' },
        ],
      });
      await as(rafi).post(`/api/v1/users/${nadia.username}/follow`).expect(201);
      await as(rafi).post(`/api/v1/habits/${nadiaRun}/cheer`).expect(201);

      const { items } = (
        await as(rafi).get('/api/v1/feed/neighbors').expect(200)
      ).body as {
        items: {
          text: string;
          user: { username: string };
          habit: { cheers: number; cheered: boolean } | null;
        }[];
      };
      expect(items.map((i) => i.text)).toEqual(['newer', 'older']);
      expect(items[0]).toMatchObject({
        user: { username: nadia.username },
        habit: { cheers: 1, cheered: true },
      });
    });

    it('respects the limit', async () => {
      await as(rafi).post(`/api/v1/users/${nadia.username}/follow`).expect(201);
      await prisma.win.createMany({
        data: [1, 2, 3].map((n) => ({ userId: nadia.id, text: `win ${n}` })),
      });

      const { items } = (
        await as(rafi).get('/api/v1/feed/neighbors?limit=2').expect(200)
      ).body as { items: unknown[] };
      expect(items).toHaveLength(2);
    });
  });
});
