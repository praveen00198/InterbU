import { Router } from 'express';
import { IntegrationController } from './integrationController.js';

export function createIntegrationRouter(controller: IntegrationController): Router {
  const router = Router();

  router.post('/launch', controller.launch);
  router.post('/test-token', controller.generateTestToken);

  return router;
}
