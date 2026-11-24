import { Router } from 'express';
import { ReportController } from './reportController.js';
import { authMiddleware } from '../../../app/middleware/authMiddleware.js';

export function createReportRouter(controller: ReportController): Router {
  const router = Router();

  router.use(authMiddleware);
  router.get('/:sessionId', controller.getBySessionId);
  router.get('/user/all', controller.listUserReports);

  return router;
}
