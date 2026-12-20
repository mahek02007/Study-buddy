import jwt from 'jsonwebtoken';
import { env, hasAuthConfig } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { requireDb } from '../utils/requireDb.js';

export const requireAuth = async (req, _res, next) => {
  try {
    if (!hasAuthConfig()) {
      throw new ApiError(
        503,
        'Authentication is not configured. Set JWT_SECRET (at least 16 characters) in backend/.env.',
      );
    }

    const cookieToken = req.cookies?.[env.authCookieName];
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = cookieToken || bearerToken;

    if (!token) {
      throw new ApiError(401, 'Authentication token is required.');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new ApiError(401, 'Invalid or expired authentication token.');
    }

    if (!payload?.sub) {
      throw new ApiError(401, 'Invalid authentication token payload.');
    }

    const prisma = requireDb();
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        educationLevel: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new ApiError(401, 'Account associated with this token no longer exists.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
