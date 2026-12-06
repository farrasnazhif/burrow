import { rm } from 'node:fs/promises';
import { PrismaService } from '../src/prisma/prisma.service';

/** Empties the test database and the test upload folder, so every test starts from nothing. */
export async function resetDb(prisma: PrismaService): Promise<void> {
  // Every table hangs off User with onDelete: Cascade, so this clears them all.
  await prisma.user.deleteMany();
  await rm(process.env.UPLOAD_DIR!, { recursive: true, force: true });
}
