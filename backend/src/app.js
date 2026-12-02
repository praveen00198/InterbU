import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { isDatabaseConnected } from './config/db.js';
import { checkOllamaHealth } from './services/llmService.js';
import resumeRoutes from './routes/resumeRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: [env.CORS_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Local system health check (Server + MongoDB + Ollama LLaMA)
  app.get('/api/health', async (_req, res) => {
    const llm = await checkOllamaHealth();
    res.json({
      success: true,
      data: {
        status: 'UP',
        database: isDatabaseConnected() ? 'mongodb' : 'local-json-fallback',
        llm,
        timestamp: new Date().toISOString(),
      },
    });
  });

  // Core REST endpoints
  app.use('/api/resume', resumeRoutes);
  app.use('/api/interview', interviewRoutes);
  app.use('/api/sessions', sessionRoutes);

  app.use(errorHandler);
  return app;
}
