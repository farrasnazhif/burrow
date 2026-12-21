# Burrow API

NestJS backend for Burrow, a habit tracker where every streak digs a little deeper. It serves `http://localhost:8080/api/v1` for the web app in `../burrow-fe`.

Stack: NestJS 11 · Prisma 7 + PostgreSQL 16 · JWT auth (+ Google sign-in) · Multer uploads · Nodemailer + cron · Jest + Supertest. Runs on bun.

## Run it

```bash
bun install
cp .env.example .env      # then set real JWT secrets (and Google keys, optional)
docker compose up -d      # Postgres (dev :5432, test :5434) and Mailpit (:1025, inbox at :8025)
bunx prisma migrate dev   # create the tables
bunx prisma db seed       # demo burrow: log in as farras@student.ac.id / burrow123
bun run start:dev
```

Then start the web app (`cd ../burrow-fe && bun dev`) and open http://localhost:3000.

## Check it

```bash
bun run lint
bunx tsc --noEmit
bun run test        # unit tests (streak, date and attachment rules, email templates)
bun run test:e2e    # HTTP tests against the whole app, on the test database (port 5434)
bun run test:cov    # the e2e tests with coverage; fails under 70%. Report in coverage/
```

The e2e tests boot the real app (same pipes and middleware as `main.ts`), migrate and wipe the test database, and never send email: `.env.test` leaves `SMTP_HOST` empty, so mail goes to Nodemailer's JSON transport.

## How it fits together

```
src/
├─ main.ts, configure-app.ts   # /api/v1 prefix, Helmet, CORS for WEB_ORIGIN, cookies, ValidationPipe, error filter
├─ domain/                     # pure rules shared with the web app: dates, streaks, layers, upload limits
├─ prisma/                     # PrismaService (one client for the app)
├─ common/                     # error filter { statusCode, message, field? }, @Optional(), upload 413 message
├─ auth/                       # register, login, refresh, logout, Google; global JwtAuthGuard with @Public()
├─ users/                      # /users/me: profile, settings, password, avatar, delete account
├─ habits/                     # habits CRUD, Today, calendar, check-ins; HabitOwnerGuard (403)
├─ attachments/                # habit files: upload, list, download, delete
├─ social/                     # Neighbors search, profiles, follows, cheers, feed
├─ stats/                      # summary, series, categories, heatmap, leaderboard
└─ notifications/              # Nodemailer, email templates, the 15-minute cron
```

A request goes: `JwtAuthGuard` (401 without a valid access token) → `ValidationPipe` on the DTO (400 with the first message and its `field`) → owner guard where a habit or attachment is changed (404 / 403) → service → Prisma. Every error leaves through `HttpErrorFilter` as `{ statusCode, message, field? }`.

Streaks are never stored: they are computed from check-ins by `src/domain/streak.ts`, the same file the web app uses.

## Auth

- **Access token**: JWT, 15 minutes, sent as `Authorization: Bearer`. The web app keeps it in memory only.
- **Refresh token**: JWT with a random id, 7 days (30 with "keep me logged in"), in the `burrow_refresh` cookie (httpOnly, SameSite=Lax, path `/api/v1/auth`). Only its hash is stored. Every refresh rotates it; reusing an old one logs that user out everywhere.
- Passwords: bcrypt, cost 10. Login and register are rate limited (`AUTH_RATE_LIMIT` per minute).
- Google: set `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` and add `GOOGLE_CALLBACK_URL` as a redirect URI in Google Cloud. Only verified Google emails can sign in or link an account.

## API

All paths are under `/api/v1`. Everything needs a login except `auth/*` and `GET /avatars/:id`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` (201) · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` (204) · `GET /auth/google` · `GET /auth/google/callback` |
| Me | `GET /users/me` · `PATCH /users/me` · `PATCH /users/me/password` · `POST /users/me/avatar` · `DELETE /users/me/avatar` · `DELETE /users/me` · `GET /avatars/:id` |
| Habits | `GET /habits?q=&category=&status=&sort=&page=&limit=` · `POST /habits` (201) · `GET /habits/today` · `GET /habits/:id` · `GET /habits/:id/calendar?month=` · `PATCH /habits/:id` · `DELETE /habits/:id` |
| Check-ins | `PUT /habits/:id/check-ins/:date` (tend) · `DELETE /habits/:id/check-ins/:date` (untend) |
| Attachments | `GET /habits/:id/attachments` · `POST /habits/:id/attachments` (201; JPG, PNG, WebP or PDF ≤ 5 MB, else 400 / 413) · `GET /attachments/:id/download` · `DELETE /attachments/:id` |
| Neighbors | `GET /users?q=&following=&interest=&sort=&page=&limit=` · `GET /users/:username` · `POST`/`DELETE /users/:username/follow` · `POST`/`DELETE /habits/:id/cheer` · `GET /feed/neighbors?limit=` |
| Stats | `GET /stats/summary?range=week\|month\|year` · `GET /stats/series?range=` · `GET /stats/categories?range=` · `GET /stats/heatmap?weeks=` · `GET /stats/leaderboard` |

## Emails

Sent through Nodemailer to `SMTP_HOST:SMTP_PORT` (Mailpit in development: read them at http://localhost:8025). Each one can be turned off in Settings.

| Email | When |
|---|---|
| Due tomorrow | 08:00 the user's time, for habits due tomorrow with the reminder on |
| Daily summary | at the user's chosen time, with the habits still waiting today |
| Weekly burrow report | Sunday 19:00, replacing that day's summary |
| Milestone | right after a tend reaches Roots (7), Fossil (30) or Crystal (100) |

A cron job runs every 15 minutes and sends whatever is due in each user's timezone.

## Uploads

Files are stored under `UPLOAD_DIR` as `attachments/<habitId>/<uuid>.<ext>` and `avatars/<userId>/<uuid>.<ext>`; the original file name is never used as a path. Deleting an attachment, habit or account deletes its files.

## Database

- Schema: `prisma/schema.prisma`. After changing it, run `bunx prisma migrate dev --name <what-changed>`.
- `bunx prisma migrate reset` wipes the dev database, reapplies every migration and reseeds it.
- `bunx prisma studio` opens a table browser.
