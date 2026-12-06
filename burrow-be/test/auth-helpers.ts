import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';

export const PASSWORD = 'burrow123';
let count = 0;

export interface TestUser {
  id: string;
  username: string;
  email: string;
  accessToken: string;
  refreshCookie: string; // "burrow_refresh=<token>", ready for .set('Cookie', ...)
}

/** The refresh cookie from a response, without its attributes. */
export function refreshCookieOf(res: request.Response): string {
  const cookies = res.headers['set-cookie'] as unknown as string[];
  return cookies.find((c) => c.startsWith('burrow_refresh='))!.split(';')[0];
}

/** Registers a fresh user through the API and returns their tokens. */
export async function registerUser(
  app: INestApplication<App>,
  name = 'Test User',
): Promise<TestUser> {
  count++;
  const res = await request(app.getHttpServer())
    .post('/api/v1/auth/register')
    .send({
      name,
      username: `user_${count}`,
      email: `user${count}@test.local`,
      password: PASSWORD,
    })
    .expect(201);
  const body = res.body as {
    accessToken: string;
    user: { id: string; username: string; email: string };
  };
  return {
    ...body.user,
    accessToken: body.accessToken,
    refreshCookie: refreshCookieOf(res),
  };
}
