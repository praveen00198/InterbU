import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/errors/index.js';
import { logger } from '../../shared/utilities/logger.js';
import { sendError } from '../../shared/utilities/response.js';

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  const requestId = (req as any).requestId || 'unknown';

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(`[${requestId}] Operational Server Error: ${err.message}`, err, {
        operation: 'ErrorHandler',
        requestId,
      });
    } else {
      logger.warn(`[${requestId}] Client Error (${err.statusCode}): ${err.message}`, {
        operation: 'ErrorHandler',
        requestId,
      });
    }

    return sendError(res, err.message, err.statusCode, err.code, err.details, { requestId });
  }

  logger.error(`[${requestId}] Unhandled Exception: ${err.message}`, err, {
    operation: 'ErrorHandler',
    requestId,
  });

  return sendError(
    res,
    process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred' : err.message,
    500,
    'INTERNAL_SERVER_ERROR',
    undefined,
    { requestId }
  );
}
