import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

async function startServer() {
  await connectDatabase();
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info(`InterviewGenAI backend listening on http://localhost:${env.PORT}`, {
      model: env.MODEL_NAME,
      llmUrl: env.LLM_URL,
      mockMode: env.USE_MOCK_LLM,
    });
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  logger.error('Failed to start server', err);
  process.exit(1);
});
