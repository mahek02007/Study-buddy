import { ApiError } from '../utils/ApiError.js';

const formatZodIssues = (issues) =>
  issues.map((issue) => ({
    field: issue.path.join('.') || 'request',
    message: issue.message,
  }));

export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    next(new ApiError(400, 'Validation failed.', formatZodIssues(result.error.issues)));
    return;
  }
  req.validatedBody = result.data;
  next();
};

export const validateQuery = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.query ?? {});
  if (!result.success) {
    next(new ApiError(400, 'Invalid query parameters.', formatZodIssues(result.error.issues)));
    return;
  }
  req.validatedQuery = result.data;
  next();
};

export const validateParams = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.params ?? {});
  if (!result.success) {
    next(new ApiError(400, 'Invalid route parameters.', formatZodIssues(result.error.issues)));
    return;
  }
  req.validatedParams = result.data;
  next();
};
