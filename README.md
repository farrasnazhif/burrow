# Burrow

A habit tracker where every streak digs a little deeper.

Final project for *Framework Programming* (Department of Informatics, ITS), **custom project** track.

## The idea

Most habit trackers count days. Burrow turns the count into depth. Each habit is a tunnel that Wumbo the mole digs one day at a time, and a streak passes through four layers of soil:

| Layer | Streak | Milestone |
|---|---|---|
| Topsoil | 1–6 days | |
| Roots | 7–29 days | 🌱 at 7 |
| Fossil layer | 30–99 days | 🦴 at 30 |
| Crystal cave | 100+ days | 💎 at 100 |

Reaching a new layer triggers a celebration in the app and a milestone email. Habits can run every day or on chosen weekdays. A day off the schedule never breaks a streak, and neither does a day that is still in progress. Wumbo never guilt-trips you: a missed day just means a fresh start.

Burrow is also social, but gently. You can find neighbors, follow them, visit their burrows (public habits, read-only), and cheer their habits. You can never tend or edit someone else's habit.

## Tech stack

| Part | Technology |
|---|---|
| Frontend (`burrow-fe/`) | Next.js (App Router, React, TypeScript), CSS Modules, TanStack React Query, axios, zod, React Hook Form |
| Backend (`burrow-be/`) | NestJS 11, Prisma 7, PostgreSQL 16, JWT (+ Google OAuth with Passport), Multer, Nodemailer + `@nestjs/schedule` |
| Tests | Jest, Supertest, `@nestjs/testing` (backend); `bun test` (frontend) |
| Tooling | bun, Docker Compose (Postgres + Mailpit), ESLint, Prettier |

```
burrow/
├─ burrow-be/   NestJS API at http://localhost:8080/api/v1 (see burrow-be/README.md for the API reference)
└─ burrow-fe/   Next.js web app at http://localhost:3000
```

## Architecture

The web app and the API are separate apps that talk over HTTP and JSON. The frontend follows clean architecture: its dependencies point inward, and components never call axios themselves. The backend has one NestJS module per feature (auth, users, habits, attachments, social, stats, notifications). Each module has a controller, a service, DTOs and guards. The streak rules are pure TypeScript, and the same file lives on both sides (`domain/streak.ts`) so both always compute the same streak.

```mermaid
flowchart TB
  subgraph FE["burrow-fe · Next.js :3000"]
    direction TB
    APP["app/<br/>thin routes"] --> PRES["presentation/<br/>components"]
    PRES --> APPL["application/<br/>React Query hooks"]
    APPL --> INFRA["infrastructure/api<br/>axios + zod parsing"]
    APPL -.-> DOMF["domain/<br/>streak and date rules"]
  end

  subgraph BE["burrow-be · NestJS :8080 /api/v1"]
    direction TB
    JWT["JwtAuthGuard<br/>valid access token? (or @Public)"] --> OWN["HabitOwnerGuard<br/>is it your habit?"]
    OWN --> VAL["ValidationPipe<br/>DTO checks"]
    VAL --> CTRL["Controller"] --> SVC["Service"]
    SVC -.-> DOMB["domain/<br/>streak and date rules"]
    SVC --> PRISMA["PrismaService"]
    JWT -- 401 --> ERR["HttpErrorFilter<br/>{ statusCode, message, field }"]
    OWN -- "404 / 403" --> ERR
    VAL -- 400 --> ERR
    SVC -- "409 and others" --> ERR
    CRON["@Cron jobs<br/>reminders, summaries"] --> SVC
  end

  INFRA -- "HTTPS + Bearer token<br/>refresh cookie (httpOnly)" --> JWT
  SVC -- JSON --> INFRA
  ERR -- "error JSON" --> INFRA
  PRISMA --> DB[("PostgreSQL")]
  SVC -- Nodemailer --> MAIL["Mailpit (dev SMTP)"]
  SVC --> DISK[("uploads/<br/>attachments, avatars")]
```

What happens when you tend a habit:

```mermaid
sequenceDiagram
  actor U as User
  participant H as useCheckIn (React Query)
  participant C as axios client
  participant A as NestJS API
  participant D as PostgreSQL

  U->>H: click "tend"
  H->>H: update the cache right away (optimistic)
  H->>C: habitsApi.checkIn(id, date)
  C->>A: PUT /habits/:id/check-ins/:date + Bearer token
  alt access token expired
    A-->>C: 401
    C->>A: POST /auth/refresh (cookie)
    A-->>C: new access token, rotated cookie
    C->>A: replay the PUT
  end
  A->>A: JwtAuthGuard, HabitOwnerGuard, check the date
  A->>D: insert the check-in (skip duplicates)
  A->>A: recount the streak, milestone crossed?
  A-->>C: { streak, bestStreak, layer, milestone }
  C-->>H: parsed with zod
  alt milestone
    H->>U: celebration modal (the email goes out in the background)
  end
  H->>A: refetch habits so the UI matches the server
  Note over H,A: on an error the cache rolls back and the message is shown
```

## Features (user stories)

1. **Account**: As a visitor, I can register with email and password (or Google), log in, stay logged in ("keep me logged in" lasts 30 days), and log out.
2. **Plant a habit (CREATE)**: As a user, I can create a habit with a name, description, category (Health, Mind, Learning, Fitness, Custom), priority, schedule (every day or chosen weekdays), due time, start date, visibility (public or private) and reminder options.
3. **See my habits (READ, search, filter, pagination)**: As a user, I can list my habits, search them by name, filter by category and status (active, paused, archived), sort by streak, name or newest, and page through them.
4. **Tend today (UPDATE)**: As a user, I can mark today's habits done or undone from the Today page or a habit's page. My streak, week strip and progress ring update straight away.
5. **Streak depth and milestones**: As a user, I can see how deep each streak is (Topsoil → Roots → Fossil → Crystal), my best streak, and a 30-day completion rate. Reaching 7, 30 or 100 days shows a celebration and sends an email.
6. **Edit and delete (UPDATE, DELETE)**: As a user, I can edit any field of a habit, pause or archive it, and delete it after confirming. Paused habits keep their history and are never counted as missed.
7. **Attachments (file upload)**: As a user, I can attach photos or PDFs (JPG, PNG, WebP or PDF, up to 5 MB) to a habit as proof or notes, then download or remove them.
8. **Neighbors (READ others)**: As a user, I can search other users by name or @username, filter by interest or by people I follow, follow them, open their profile and see their public habits read-only. I can cheer a habit, but I can never tend or edit it (403).
9. **Stats**: As a user, I can see my completion rate over a week, month or year, times tended per category, a 26-week heatmap, a leaderboard of my habits and the weekday I'm strongest on.
10. **Settings**: As a user, I can edit my profile and upload an avatar (JPG, PNG or WebP, up to 2 MB), turn each email on or off, choose when the daily summary arrives, set default visibility, choose whether I appear in Neighbors and whether I accept cheers, change my password, and delete my account.
11. **Email reminders**: As a user, I get an email the day before a habit is due, a daily summary of habits still waiting, a weekly report on Sundays, and an email when a streak reaches a new layer.

## How the requirements are covered

| Requirement | In Burrow |
|---|---|
| Registration with validation, hashed passwords | Email format, username `^[a-z0-9_]{3,20}$`, password of at least 8 characters, unique email and username (409). Passwords hashed with bcrypt (cost 10). |
| JWT login, refresh tokens, expiry | Access token (15 min) kept in memory on the client. Refresh token (7 or 30 days) in an httpOnly, SameSite=Lax cookie, stored only as a hash, rotated on every refresh. Reusing an old token logs that user out everywhere. |
| Authorization, 401 / 403 | A global `JwtAuthGuard` (401) with `@Public()` for the auth routes. `HabitOwnerGuard` and `AttachmentOwnerGuard` return 403 when someone touches another user's data. Burrow has a single user type, so it needs no roles. |
| Security | CORS allows only the web app's origin. Helmet headers. A `ValidationPipe` that strips and rejects unknown fields. Prisma's parameterised queries (no SQL injection). React escapes output, and email HTML is escaped (no XSS). Login and register are rate limited. |
| File upload | Habit attachments and avatars, stored on the server's disk under `uploads/` with random names. Wrong type → 400, too large → 413. |
| Search, filters, pagination | The habits list and Neighbors both support search, filters, sorting and pages. |
| Email | Four emails through Nodemailer (Mailpit in development). See the table in `burrow-be/README.md`. |
| E2E tests, ≥ 70 % coverage | 12 Jest + Supertest suites in `burrow-be/test/`, including a full user flow. `bun run test:cov` fails below 70 %; it currently reaches about 97 % of lines and 82 % of branches. |

## Database schema

PostgreSQL through Prisma; the source of truth is [`burrow-be/prisma/schema.prisma`](burrow-be/prisma/schema.prisma). Deleting a user or a habit cascades to everything that belongs to it.

```mermaid
erDiagram
  User ||--o{ Habit : plants
  User ||--o{ RefreshToken : "signs in with"
  User ||--o{ Follow : "follows (followerId)"
  User ||--o{ Follow : "is followed (followingId)"
  User ||--o{ Cheer : gives
  User ||--o{ Win : earns
  Habit ||--o{ CheckIn : "is tended on"
  Habit ||--o{ Attachment : has
  Habit ||--o{ Cheer : receives
  Habit |o--o{ Win : "is about"

  User {
    string id PK
    string email UK
    string username UK
    string name
    string passwordHash "null for Google-only accounts"
    string googleId UK
    string bio
    string city
    string avatarPath
    string interests "Category[]"
    string timezone "default Asia/Jakarta"
    boolean notifyDueTomorrow
    boolean notifyDailySummary
    string dailySummaryTime "HH:MM"
    boolean notifyWeekly
    boolean notifyMilestones
    boolean notifyCheers
    string defaultVisibility "PUBLIC or PRIVATE"
    boolean showInNeighbors
    boolean allowCheers
    datetime createdAt
    datetime updatedAt
  }
  RefreshToken {
    string id PK
    string userId FK
    string tokenHash UK "sha256 of the token id"
    boolean remember
    datetime expiresAt
    datetime revokedAt
    datetime createdAt
  }
  Habit {
    string id PK
    string userId FK
    string name "max 60"
    string description
    string category "HEALTH, MIND, LEARNING, FITNESS, CUSTOM"
    string priority "LOW, MEDIUM, HIGH"
    string schedule "DAILY or DAYS"
    int days "int[], 0 = Mon to 6 = Sun"
    string dueTime "HH:MM or null"
    date startDate
    string visibility "PUBLIC or PRIVATE"
    string status "ACTIVE, PAUSED, ARCHIVED"
    boolean remindDayBefore
    boolean inDailySummary
    datetime createdAt
    datetime updatedAt
  }
  CheckIn {
    string id PK
    string habitId FK
    date date "unique per habit"
    datetime createdAt
  }
  Attachment {
    string id PK
    string habitId FK
    string name "original file name, display only"
    string mimeType
    int size "bytes"
    string path "relative to UPLOAD_DIR"
    datetime createdAt
  }
  Follow {
    string followerId PK, FK
    string followingId PK, FK
    datetime createdAt
  }
  Cheer {
    string userId PK, FK
    string habitId PK, FK
    datetime createdAt
  }
  Win {
    string id PK
    string userId FK
    string habitId FK "optional"
    string text
    datetime createdAt
  }
```

| Table | What it holds |
|---|---|
| `User` | The account, profile and every setting. `passwordHash` is null for accounts created with Google. |
| `RefreshToken` | One row per session. Only a hash of the token is stored, so a database leak can't be used to log in. |
| `Habit` | A habit and its schedule. Streaks are **not stored**: they are computed from check-ins, so they can never get out of step. |
| `CheckIn` | One row per tended day. `(habitId, date)` is unique, so a double click can't tend a day twice. |
| `Attachment` | A file on disk under `UPLOAD_DIR`, linked to its habit. |
| `Follow` | Who follows whom. The pair is the primary key. |
| `Cheer` | Who cheered which habit. The pair is the primary key, so a user cheers a habit at most once. |
| `Win` | A short line in the Neighbors feed and on profiles, such as "reached the fossil layer on Read before bed". Wins in the demo are seed data; the API only reads them. |

## Business logic worth a look

The streak rules live in `src/domain/streak.ts`. The backend's copy was ported from the web app's, so both apply the same rules, and both have unit tests:

- **Current streak**: walk back from today over scheduled days only. Today still pending doesn't break the streak.
- **Best streak** and **personal best run** across all habits.
- **Layer and milestone**: which layer a streak is in, and whether a tend just crossed into a new one.
- **Day state** for every calendar cell: done, missed, today, rest day or ahead.
- **Stats**: done ÷ due per day or month. Habits still waiting today count as due ("so far"), and paused habits keep their done days but are never counted as missed.

Every date is computed in the user's timezone (Asia/Jakarta by default).

## Run it

You need [bun](https://bun.sh) and Docker.

```bash
# API
cd burrow-be
bun install
cp .env.example .env
docker compose up -d       # Postgres (dev + test) and Mailpit
bunx prisma migrate dev
bunx prisma db seed        # the demo burrow
bun run start:dev          # http://localhost:8080/api/v1

# Web app, in a second terminal
cd burrow-fe
bun install
bun dev                    # http://localhost:3000
```

Demo login: `farras@student.ac.id` / `burrow123`. Every seeded neighbor (for example `nadia@burrow.local`) uses the same password. Emails arrive in Mailpit at http://localhost:8025.

## Tests

```bash
cd burrow-be
bun run test        # unit tests: streak, date and upload rules, email templates
bun run test:e2e    # end-to-end API tests on a separate test database
bun run test:cov    # e2e tests with a coverage report in coverage/ (fails under 70 %)

cd ../burrow-fe
bun test            # domain rules, schemas and helpers
```

## Presentation

The video demo is linked in [`youtube.link`](youtube.link).
