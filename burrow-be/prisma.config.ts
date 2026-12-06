import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// The Prisma CLI reads this file. The app itself connects through PrismaService.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'bun prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
