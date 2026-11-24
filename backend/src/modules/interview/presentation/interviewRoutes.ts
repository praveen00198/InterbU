import { Router } from 'express';
import { InterviewController } from './interviewController.js';
import { authMiddleware } from '../../../app/middleware/authMiddleware.js';

export function createInterviewRouter(controller: InterviewController): Router {
  const router = Router();

  router.use(authMiddleware);
  router.post('/', controller.create);
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/:id/start', controller.start);
  router.post('/:id/turns', controller.submitAnswer);
  router.post('/:id/complete', controller.complete);

  return router;
}
