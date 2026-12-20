import { ERROR_CODE_BY_STATUS } from '../../constants/index.js';

const DEFAULT_MESSAGES = { 200: 'OK', 201: 'Created', 202: 'Accepted' };

export function sendSuccess(res, data = null, message, statusCode = 200, meta = null) {
  return res.status(statusCode).json({
    success: true,
    message: message ?? DEFAULT_MESSAGES[statusCode] ?? 'OK',
    data: data ?? null,
    meta,
    error: null,
    requestId: res.req?.requestId ?? null,
  });
}

export const sendCreated = (res, data = null, message = 'Created') =>
  sendSuccess(res, data, message, 201);

export const sendPaginated = (res, items, pagination, message = 'OK') =>
  sendSuccess(res, items, message, 200, { pagination });

export const sendDeleted = (res, message = 'Deleted') =>
  sendSuccess(res, null, message, 200, null);

export function sendError(res, statusCode, message, code, details = []) {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    meta: null,
    error: {
      code: code ?? ERROR_CODE_BY_STATUS[statusCode] ?? 'INTERNAL_ERROR',
      details: Array.isArray(details) ? details : [details],
    },
    requestId: res.req?.requestId ?? null,
  });
}

export class AppError extends Error {
  constructor(statusCode, message, code, details = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code ?? ERROR_CODE_BY_STATUS[statusCode] ?? 'ERROR';
    this.details = details;
  }
}
