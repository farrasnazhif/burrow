import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/** The database client. Inject it anywhere to run queries, e.g. this.prisma.habit.findMany(). */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService) {
    // Prisma 7 talks to Postgres through the node-postgres driver adapter.
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
      }),
    });
  }

  // Closes the connection pool when the app (or a test) shuts down.
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
