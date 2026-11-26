import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from '../config/index.js';
import { AppContainer } from './container/index.js';
import { createApiRouter } from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(container: AppContainer): Express {
  const app = express();

  app.use(helmet({
    contentSecurityPolicy: false, // Permit frontend communication
  }));

  app.use(
    cors({
      origin: [config.CORS_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use(requestLogger);

  // Mount API routes at both /api/v1 (canonical) and /api (Section 5 REST aliases)
  const apiRouter = createApiRouter(container);
  app.use(config.API_PREFIX, apiRouter);
  if (config.API_PREFIX !== '/api') {
    app.use('/api', apiRouter);
  }

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
}
