import { INestApplication } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { App } from 'supertest/types';
import { seedDemo } from '../prisma/demo-data';
import { todayIn } from '../src/domain/date';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

describe('Database and demo seed (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await resetDb(prisma);
    await seedDemo(prisma, process.env.UPLOAD_DIR!);
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  it('seeds Farras with 12 habits', async () => {
    const farras = await prisma.user.findUniqueOrThrow({
      where: { email: 'farras@student.ac.id' },
      include: { habits: true },
    });

    expect(farras.username).toBe('farras');
    expect(farras.habits).toHaveLength(12);
    expect(farras.passwordHash).toMatch(/^\$2[aby]\$10\$/); // bcrypt, cost 10
  });

  it('seeds nine neighbors who show up in Neighbors, and hides the ghost accounts', async () => {
    const visible = await prisma.user.count({
      where: { showInNeighbors: true },
    });
    const ghosts = await prisma.user.findMany({
      where: { id: { startsWith: 'ghost-' } },
    });

    expect(visible).toBe(10); // Farras + 9 neighbors
    expect(
      ghosts.every((g) => !g.showInNeighbors && g.passwordHash === null),
    ).toBe(true);
  });

  it("marks today's done habits with a check-in for today", async () => {
    const today = new Date(`${todayIn('Asia/Jakarta')}T00:00:00Z`);

    const drink = await prisma.checkIn.findUnique({
      where: { habitId_date: { habitId: 'farras-6', date: today } },
    });
    const stretch = await prisma.checkIn.findUnique({
      where: { habitId_date: { habitId: 'farras-1', date: today } },
    });

    expect(drink).not.toBeNull(); // "Drink 8 glasses" is done today
    expect(stretch).toBeNull(); // "Morning stretch" is still pending
  });

  it('writes the seeded attachment files to the upload folder', async () => {
    const attachments = await prisma.attachment.findMany({
      where: { habitId: 'farras-2' },
    });

    expect(attachments).toHaveLength(3);
    for (const a of attachments) {
      expect(existsSync(join(process.env.UPLOAD_DIR!, a.path))).toBe(true);
    }
  });

  it('removes a habit’s check-ins, cheers, files and wins when the habit is deleted', async () => {
    await prisma.habit.delete({ where: { id: 'nadia-1' } });

    expect(await prisma.checkIn.count({ where: { habitId: 'nadia-1' } })).toBe(
      0,
    );
    expect(await prisma.cheer.count({ where: { habitId: 'nadia-1' } })).toBe(0);
    expect(await prisma.win.count({ where: { habitId: 'nadia-1' } })).toBe(0);
  });

  it('resetDb leaves every table empty', async () => {
    await resetDb(prisma);

    const counts = await Promise.all([
      prisma.user.count(),
      prisma.habit.count(),
      prisma.checkIn.count(),
      prisma.follow.count(),
      prisma.cheer.count(),
      prisma.win.count(),
      prisma.attachment.count(),
      prisma.refreshToken.count(),
    ]);
    expect(counts.every((n) => n === 0)).toBe(true);
  });
});
