import { Router } from 'express';
import { CodingController } from './codingController.js';
import { authMiddleware } from '../../../app/middleware/authMiddleware.js';

export function createCodingRouter(controller: CodingController): Router {
  const router = Router();

  router.use(authMiddleware);
  router.post('/execute', controller.execute);

  return router;
}
