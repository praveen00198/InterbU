import { Response } from 'express';

export function sendSuccess<T>(res: Response, data: T, statusCode = 200, meta: Record<string, unknown> = {}) {
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  });
}

export function sendError(res: Response, message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown, meta: Record<string, unknown> = {}) {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  });
}
