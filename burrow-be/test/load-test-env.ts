import { config } from 'dotenv';
import { join } from 'node:path';

// Runs before every e2e file: point the app at the test database (port 5434), never the dev one.
config({ path: join(__dirname, '../.env.test'), override: true, quiet: true });
