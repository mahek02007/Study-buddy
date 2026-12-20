import { getPrismaClient } from '../config/db.js';
import { ApiError } from './ApiError.js';

export const requireDb = () => {
  const client = getPrismaClient();
  if (!client) {
    throw new ApiError(
      503,
      'Database is not configured. Set DATABASE_URL in backend/.env and run Prisma migrations.',
    );
  }
  return client;
};
