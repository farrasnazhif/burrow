// Run with `bunx prisma db seed` (or automatically by `bunx prisma migrate reset`). Wipes the dev database first.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedDemo } from './demo-data';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

void seedDemo(prisma, process.env.UPLOAD_DIR ?? './uploads')
  .then(() =>
    console.log(
      'Seeded the demo burrow. Log in as farras@student.ac.id / burrow123.',
    ),
  )
  .finally(() => prisma.$disconnect());
