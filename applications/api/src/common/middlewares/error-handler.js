import { ZodError } from 'zod';
import { AppError, sendError } from '../contract/response.js';

export function notFoundHandler(req, res) {
  return sendError(res, 404, `Route ${req.method} ${req.originalUrl} not found`, 'NOT_FOUND');
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return sendError(
      res,
      400,
      'Validation failed',
      'VALIDATION_ERROR',
      err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    );
  }
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.message, err.code, err.details);
  }
  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return sendError(res, 401, 'Invalid or expired token', 'UNAUTHORIZED');
  }
  if (err?.name === 'SequelizeUniqueConstraintError') {
    return sendError(
      res,
      409,
      'Resource already exists',
      'CONFLICT',
      err.errors?.map((e) => ({ path: e.path, message: e.message })) ?? [],
    );
  }
  if (err?.name === 'SequelizeValidationError') {
    return sendError(
      res,
      400,
      'Validation failed',
      'VALIDATION_ERROR',
      err.errors?.map((e) => ({ path: e.path, message: e.message })) ?? [],
    );
  }
  if (err?.name === 'SequelizeForeignKeyConstraintError') {
    return sendError(res, 409, 'Referenced resource conflict', 'CONFLICT');
  }
  if (err?.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Malformed JSON body', 'BAD_REQUEST');
  }
  if (err?.type === 'entity.too.large') {
    return sendError(res, 413, 'Request body too large', 'PAYLOAD_TOO_LARGE');
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[${req.requestId ?? '-'}]`, err);
  }
  const isProd = process.env.NODE_ENV === 'production';
  return sendError(res, 500, 'Internal server error', 'INTERNAL_ERROR', isProd ? [] : [String(err?.message ?? err)]);
}
