import { Router } from 'express';
import multer from 'multer';
import { AppContainer } from '../container/index.js';
import { createAuthRouter } from '../../modules/identity/presentation/authRoutes.js';
import { createCandidateRouter } from '../../modules/candidate/presentation/candidateRoutes.js';
import { createResumeRouter } from '../../modules/resume/presentation/resumeRoutes.js';
import { createInterviewRouter } from '../../modules/interview/presentation/interviewRoutes.js';
import { createCodingRouter } from '../../modules/coding-assessment/presentation/codingRoutes.js';
import { createReportRouter } from '../../modules/reporting/presentation/reportRoutes.js';
import { createIntegrationRouter } from '../../modules/learning-integration/presentation/integrationRoutes.js';
import { isDatabaseConnected } from '../../infrastructure/database/connection.js';
import { llmService } from '../../modules/ai-orchestration/infrastructure/llmService.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { sendSuccess } from '../../shared/utilities/response.js';

const flatUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

export function createApiRouter(container: AppContainer): Router {
  const router = Router();

  // Health check endpoint (includes MongoDB and local Ollama LLM status)
  router.get('/health', async (_req, res) => {
    const llm = await llmService.checkHealth();
    return sendSuccess(res, {
      status: 'UP',
      uptimeSeconds: Math.floor(process.uptime()),
      database: isDatabaseConnected() ? 'connected' : 'local-file-fallback',
      llm,
      timestamp: new Date().toISOString(),
    });
  });

  // Verified crisis resources endpoint (publicly accessible)
  router.get('/safety/crisis-resources', (_req, res) => {
    return sendSuccess(res, container.safetyService.getCrisisResources());
  });

  // Feature routers (canonical v1 paths)
  router.use('/auth', createAuthRouter(container.authController));
  router.use('/candidates', createCandidateRouter(container.candidateController));
  router.use('/resumes', createResumeRouter(container.resumeController));
  router.use('/interviews', createInterviewRouter(container.interviewController));
  router.use('/coding', createCodingRouter(container.codingController));
  router.use('/reports', createReportRouter(container.reportController));
  router.use('/integrations', createIntegrationRouter(container.integrationController));

  // Flat REST aliases matching specification Section 5:
  // POST /api/resume/upload, POST /api/interview/start, POST /api/interview/answer,
  // POST /api/interview/end, GET /api/interview/report/:sessionId, GET /api/sessions
  router.post('/resume/upload', authMiddleware, flatUpload.single('resume'), container.resumeController.upload);
  router.post('/interview/start', authMiddleware, container.interviewController.start);
  router.post('/interview/answer', authMiddleware, container.interviewController.submitAnswer);
  router.post('/interview/end', authMiddleware, container.interviewController.complete);
  router.get('/interview/report/:sessionId', authMiddleware, container.reportController.getBySessionId);
  router.get('/sessions', authMiddleware, container.interviewController.list);

  return router;
}
