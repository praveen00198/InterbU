import { Router } from 'express';
import { CandidateController } from './candidateController.js';
import { authMiddleware } from '../../../app/middleware/authMiddleware.js';

export function createCandidateRouter(controller: CandidateController): Router {
  const router = Router();

  router.use(authMiddleware);
  router.get('/profile', controller.getProfile);
  router.put('/profile', controller.updateProfile);

  return router;
}
