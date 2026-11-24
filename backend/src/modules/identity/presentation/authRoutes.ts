import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from './authController.js';
import { authMiddleware } from '../../../app/middleware/authMiddleware.js';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // limit each IP to 30 authentication attempts per window
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please try again after 15 minutes.',
      },
    },
  });

  router.post('/register', authLimiter, controller.register);
  router.post('/login', authLimiter, controller.login);
  router.post('/refresh', controller.refresh);
  router.get('/me', authMiddleware, controller.me);

  return router;
}
