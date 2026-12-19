import { PrismaClient } from '@prisma/client';
import { env, hasDatabaseConfig } from './env.js';

let prismaInstance = null;

export const getPrismaClient = () => {
  if (!hasDatabaseConfig()) {
    return null;
  }

  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: env.isProduction ? ['error'] : ['warn', 'error'],
    });
  }

  return prismaInstance;
};

export const checkDatabaseConnection = async () => {
  if (!hasDatabaseConfig()) {
    return {
      status: 'unconfigured',
      message: 'DATABASE_URL is not set in backend/.env',
    };
  }

  const client = getPrismaClient();
  const startedAt = Date.now();

  try {
    await client.$queryRaw`SELECT 1`;
    return {
      status: 'connected',
      latencyMs: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      status: 'disconnected',
      message: 'Unable to reach PostgreSQL database. Check DATABASE_URL and ensure PostgreSQL is running.',
    };
  }
};

export const disconnectDatabase = async () => {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
};
