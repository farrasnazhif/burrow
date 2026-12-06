# Burrow API

NestJS backend for Burrow. It serves `http://localhost:8080/api/v1` for the web app in `../burrow-fe`.

## Run it

```bash
bun install
cp .env.example .env
docker compose up -d   # Postgres (dev + test) and Mailpit
bun run start:dev
```

## Check it

```bash
bun run lint
bunx tsc --noEmit
bun run test        # unit tests
bun run test:e2e    # HTTP tests against the whole app
bun run test:cov    # coverage report in coverage/
```
