import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { IdentityService } from '../application/IdentityService.js';
import { sendSuccess } from '../../../shared/utilities/response.js';
import { AuthenticatedRequest } from '../../../app/middleware/authMiddleware.js';

const registerSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Full name is required'),
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export class AuthController {
  constructor(private identityService: IdentityService) {}

  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = registerSchema.parse(req.body);
      const result = await this.identityService.register(validated);
      return sendSuccess(res, result, 201);
    } catch (err) {
      return next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = loginSchema.parse(req.body);
      const result = await this.identityService.login(validated);
      return sendSuccess(res, result, 200);
    } catch (err) {
      return next(err);
    }
  };

  me = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
      }
      const user = await this.identityService.getProfile(req.user.userId);
      return sendSuccess(res, { user: user.toJSON() }, 200);
    } catch (err) {
      return next(err);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = refreshSchema.parse(req.body);
      const result = await this.identityService.refresh(validated.refreshToken);
      return sendSuccess(res, result, 200);
    } catch (err) {
      return next(err);
    }
  };
}
