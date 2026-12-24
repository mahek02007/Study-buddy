import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

const mapPrismaError = (err) => {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'value';
        return {
          statusCode: 409,
          message: `A record with this ${fields} already exists.`,
        };
      }
      case 'P2025':
        return {
          statusCode: 404,
          message: 'Requested record was not found.',
        };
      case 'P2003':
        return {
          statusCode: 400,
          message: 'Referenced record does not exist or violates a foreign key constraint.',
        };
      case 'P2023':
        return {
          statusCode: 400,
          message: 'Malformed identifier format.',
        };
      case 'P2028':
        return {
          statusCode: 503,
          message: 'Database transaction timed out. Please retry.',
        };
      default:
        return {
          statusCode: 400,
          message: `Database request error (${err.code}).`,
        };
    }
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    return {
      statusCode: 503,
      message: 'Unable to connect to PostgreSQL database. Check DATABASE_URL and server status.',
    };
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return {
      statusCode: 400,
      message: 'Invalid database query parameters.',
    };
  }

  return null;
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let details = err.details || null;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload in request body.';
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed.';
    details = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'request',
      message: issue.message,
    }));
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token.';
  } else {
    const prismaMapped = mapPrismaError(err);
    if (prismaMapped) {
      statusCode = prismaMapped.statusCode;
      message = prismaMapped.message;
      details = null;
    }
  }

  if (!env.isProduction && statusCode >= 500) {
    console.error('[Study Buddy API Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
    },
  });
};
