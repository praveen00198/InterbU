import { config } from '../config/index.js';
import { connectDatabase, disconnectDatabase } from '../infrastructure/database/connection.js';
import { createContainer } from './container/index.js';
import { createApp } from './app.js';
import { logger } from '../shared/utilities/logger.js';

async function bootstrap() {
  await connectDatabase();

  const container = createContainer();
  const app = createApp(container);

  const server = app.listen(config.PORT, () => {
    logger.info(`InterviewGenAI Backend Server running on port ${config.PORT}`, {
      operation: 'ServerBootstrap',
      data: {
        port: config.PORT,
        env: config.NODE_ENV,
        apiPrefix: config.API_PREFIX,
      },
    });
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`, { operation: 'ServerShutdown' });
    server.close(async () => {
      await disconnectDatabase();
      logger.info('Server closed successfully.', { operation: 'ServerShutdown' });
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forceful shutdown timeout exceeded. Exiting.', undefined, { operation: 'ServerShutdown' });
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  logger.error('Fatal bootstrap failure:', err, { operation: 'ServerBootstrap' });
  process.exit(1);
});
