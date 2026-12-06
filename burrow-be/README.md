# Burrow API

NestJS backend for Burrow. It serves `http://localhost:8080/api/v1` for the web app in `../burrow-fe`.

## Run it

```bash
bun install
cp .env.example .env
docker compose up -d   # Postgres (dev + test) and Mailpit
bunx prisma migrate dev   # create the tables
bunx prisma db seed       # demo burrow: log in as rafi@student.ac.id / burrow123
bun run start:dev
```

## Check it

```bash
bun run lint
bunx tsc --noEmit
bun run test        # unit tests
bun run test:e2e    # HTTP tests against the whole app, on the test database (port 5434)
bun run test:cov    # coverage report in coverage/
```

## Database

- Schema: `prisma/schema.prisma`. After changing it, run `bunx prisma migrate dev --name <what-changed>`.
- `bunx prisma migrate reset` wipes the dev database, reapplies every migration and reseeds it.
- `bunx prisma studio` opens a table browser.
