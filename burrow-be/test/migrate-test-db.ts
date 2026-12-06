import { execSync } from 'node:child_process';
import { config } from 'dotenv';
import { join } from 'node:path';

// Runs once before all e2e files: brings the test database up to the latest migration.
export default function migrateTestDb() {
  config({
    path: join(__dirname, '../.env.test'),
    override: true,
    quiet: true,
  });
  execSync('bunx prisma migrate deploy', { cwd: join(__dirname, '..') });
}
