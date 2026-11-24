import { Router } from 'express';
import { AppContainer } from '../container/index.js';
import { createAuthRouter } from '../../modules/identity/presentation/authRoutes.js';
import { createCandidateRouter } from '../../modules/candidate/presentation/candidateRoutes.js';
import { createResumeRouter } from '../../modules/resume/presentation/resumeRoutes.js';
import { createInterviewRouter } from '../../modules/interview/presentation/interviewRoutes.js';
import { createCodingRouter } from '../../modules/coding-assessment/presentation/codingRoutes.js';
import { createReportRouter } from '../../modules/reporting/presentation/reportRoutes.js';
import { createIntegrationRouter } from '../../modules/learning-integration/presentation/integrationRoutes.js';
import { isDatabaseConnected } from '../../infrastructure/database/connection.js';
import { sendSuccess } from '../../shared/utilities/response.js';

export function createApiRouter(container: AppContainer): Router {
  const router = Router();

  // Health check endpoint
  router.get('/health', (_req, res) => {
    return sendSuccess(res, {
      status: 'UP',
      uptimeSeconds: Math.floor(process.uptime()),
      database: isDatabaseConnected() ? 'connected' : 'in-memory-fallback',
      timestamp: new Date().toISOString(),
    });
  });

  // Verified crisis resources endpoint (publicly accessible)
  router.get('/safety/crisis-resources', (_req, res) => {
    return sendSuccess(res, container.safetyService.getCrisisResources());
  });

  // Feature routers
  router.use('/auth', createAuthRouter(container.authController));
  router.use('/candidates', createCandidateRouter(container.candidateController));
  router.use('/resumes', createResumeRouter(container.resumeController));
  router.use('/interviews', createInterviewRouter(container.interviewController));
  router.use('/coding', createCodingRouter(container.codingController));
  router.use('/reports', createReportRouter(container.reportController));
  router.use('/integrations', createIntegrationRouter(container.integrationController));

  return router;
}
