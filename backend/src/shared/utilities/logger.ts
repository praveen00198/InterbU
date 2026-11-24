type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogPayload {
  message: string;
  module?: string;
  operation?: string;
  requestId?: string;
  sessionId?: string;
  durationMs?: number;
  data?: unknown;
  error?: unknown;
}

export const logger = {
  log(level: LogLevel, payload: LogPayload) {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      ...payload,
    };
    if (level === 'error') {
      console.error(JSON.stringify(entry));
    } else if (level === 'warn') {
      console.warn(JSON.stringify(entry));
    } else {
      console.log(JSON.stringify(entry));
    }
  },

  info(message: string, meta?: Partial<LogPayload>) {
    this.log('info', { message, ...meta });
  },

  warn(message: string, meta?: Partial<LogPayload>) {
    this.log('warn', { message, ...meta });
  },

  error(message: string, error?: unknown, meta?: Partial<LogPayload>) {
    this.log('error', { message, error: error instanceof Error ? { message: error.message, stack: error.stack } : error, ...meta });
  },

  debug(message: string, meta?: Partial<LogPayload>) {
    if (process.env.NODE_ENV !== 'production') {
      this.log('debug', { message, ...meta });
    }
  },
};
