import { INestApplication } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { TOO_BIG, WRONG_TYPE } from '../src/domain/attachments';
import { PrismaService } from '../src/prisma/prisma.service';
import { registerUser, type TestUser } from './auth-helpers';
import { createTestApp } from './create-test-app';
import { resetDb } from './reset-db';

interface AttachmentBody {
  id: string;
  habitId: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MB = 1024 * 1024;

describe('Attachments (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let rafi: TestUser;
  let nadia: TestUser;
  let habitId: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDb(prisma);
    rafi = await registerUser(app, 'Rafi');
    nadia = await registerUser(app, 'Nadia');
    const res = await request(app.getHttpServer())
      .post('/api/v1/habits')
      .set('Authorization', `Bearer ${rafi.accessToken}`)
      .send({
        name: 'Read 10 pages',
        category: 'LEARNING',
        startDate: '2026-11-01',
      })
      .expect(201);
    habitId = (res.body as { id: string }).id;
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
  });

  const upload = (
    file: Buffer,
    filename: string,
    contentType: string,
    user: TestUser | null = rafi,
  ) => {
    const req = request(app.getHttpServer()).post(
      `/api/v1/habits/${habitId}/attachments`,
    );
    if (user) req.set('Authorization', `Bearer ${user.accessToken}`);
    return req.attach('file', file, { filename, contentType });
  };
  const auth = (user: TestUser) => `Bearer ${user.accessToken}`;

  it('uploads an image → 201 and stores it under the habit with a random name', async () => {
    const res = await upload(PNG, 'page.png', 'image/png').expect(201);

    const body = res.body as AttachmentBody;
    expect(body).toMatchObject({
      habitId,
      name: 'page.png',
      mimeType: 'image/png',
      size: PNG.length,
    });
    expect(body).not.toHaveProperty('path');
    const stored = await prisma.attachment.findUniqueOrThrow({
      where: { id: body.id },
    });
    expect(stored.path).toMatch(
      new RegExp(`^attachments/${habitId}/[0-9a-f-]{36}\\.png$`),
    );
    expect(existsSync(join(process.env.UPLOAD_DIR!, stored.path))).toBe(true);
  });

  it('needs a login → 401', async () => {
    await upload(PNG, 'page.png', 'image/png', null).expect(401);
  });

  it("refuses uploads to someone else's habit → 403", async () => {
    await upload(PNG, 'page.png', 'image/png', nadia).expect(403);
  });

  it('rejects other file types → 400, even an .exe dressed up as an image', async () => {
    const exe = await upload(
      Buffer.from('MZ'),
      'setup.exe',
      'application/octet-stream',
    ).expect(400);
    const disguised = await upload(
      Buffer.from('MZ'),
      'virus.exe',
      'image/png',
    ).expect(400);

    expect(exe.body).toEqual({
      statusCode: 400,
      message: WRONG_TYPE,
      field: 'file',
    });
    expect((disguised.body as { message: string }).message).toBe(WRONG_TYPE);
  });

  it('rejects files over 5 MB → 413', async () => {
    const res = await upload(
      Buffer.alloc(6 * MB),
      'scan.pdf',
      'application/pdf',
    ).expect(413);

    expect(res.body).toEqual({ statusCode: 413, message: TOO_BIG });
    expect(await prisma.attachment.count()).toBe(0);
  });

  it('asks for a file when none is sent → 400', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/habits/${habitId}/attachments`)
      .set('Authorization', auth(rafi))
      .expect(400);
    expect(res.body).toMatchObject({ field: 'file' });
  });

  it('lists the habit’s files newest first', async () => {
    await upload(PNG, 'first.png', 'image/png').expect(201);
    await upload(
      Buffer.from('%PDF-1.4'),
      'second.pdf',
      'application/pdf',
    ).expect(201);

    const res = await request(app.getHttpServer())
      .get(`/api/v1/habits/${habitId}/attachments`)
      .set('Authorization', auth(rafi))
      .expect(200);
    expect(
      (res.body as { items: AttachmentBody[] }).items.map((a) => a.name),
    ).toEqual(['second.pdf', 'first.png']);
  });

  it('downloads the file for its owner only', async () => {
    const { id } = (await upload(PNG, 'page one.png', 'image/png').expect(201))
      .body as AttachmentBody;

    const res = await request(app.getHttpServer())
      .get(`/api/v1/attachments/${id}/download`)
      .set('Authorization', auth(rafi))
      .buffer(true)
      .parse((r, done) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="page%20one.png"',
    );
    expect(Buffer.compare(res.body as Buffer, PNG)).toBe(0);

    await request(app.getHttpServer())
      .get(`/api/v1/attachments/${id}/download`)
      .set('Authorization', auth(nadia))
      .expect(403);
  });

  it('deletes the file for its owner only, from the database and the disk', async () => {
    const { id } = (await upload(PNG, 'page.png', 'image/png').expect(201))
      .body as AttachmentBody;
    const { path } = await prisma.attachment.findUniqueOrThrow({
      where: { id },
    });

    await request(app.getHttpServer())
      .delete(`/api/v1/attachments/${id}`)
      .set('Authorization', auth(nadia))
      .expect(403);
    const res = await request(app.getHttpServer())
      .delete(`/api/v1/attachments/${id}`)
      .set('Authorization', auth(rafi))
      .expect(200);

    expect(res.body).toEqual({ deleted: true });
    expect(existsSync(join(process.env.UPLOAD_DIR!, path))).toBe(false);
    const gone = await request(app.getHttpServer())
      .delete(`/api/v1/attachments/${id}`)
      .set('Authorization', auth(rafi))
      .expect(404);
    expect((gone.body as { message: string }).message).toBe(
      "That file isn't in the burrow anymore.",
    );
  });

  it('counts attachments on the habit detail', async () => {
    await upload(PNG, 'page.png', 'image/png').expect(201);

    const res = await request(app.getHttpServer())
      .get(`/api/v1/habits/${habitId}`)
      .set('Authorization', auth(rafi))
      .expect(200);
    expect((res.body as { attachmentCount: number }).attachmentCount).toBe(1);
  });
});
