import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../../shared/errors/index.js';
import { verifyToken, TokenPayload } from '../../shared/utilities/crypto.js';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
  requestId?: string;
}

export function authMiddleware(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or malformed Authorization header'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = verifyToken(token);
    req.user = payload;
    return next();
  } catch (err) {
    return next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}

export function optionalAuthMiddleware(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const payload = verifyToken(token);
      req.user = payload;
    } catch {
      // Ignored for optional auth
    }
  }

  return next();
}
