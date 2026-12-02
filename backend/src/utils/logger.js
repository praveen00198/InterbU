/**
 * Simple structured console logger for backend operations.
 */
export const logger = {
  info(message, meta = {}) {
    console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: 'info', message, ...meta }));
  },
  warn(message, meta = {}) {
    console.warn(JSON.stringify({ timestamp: new Date().toISOString(), level: 'warn', message, ...meta }));
  },
  error(message, err, meta = {}) {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        message,
        error: err ? err.message : undefined,
        ...meta,
      })
    );
  },
};
