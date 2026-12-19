import { checkDatabaseConnection } from '../config/db.js';
import { env, hasAuthConfig, hasLlmConfig } from '../config/env.js';

export const getHealthStatus = async () => {
  const database = await checkDatabaseConnection();
  const isHealthy = database.status === 'connected';

  return {
    status: isHealthy ? 'ok' : 'degraded',
    service: 'study-buddy-api',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    checks: {
      api: {
        status: 'connected',
      },
      database,
      auth: {
        configured: hasAuthConfig(),
      },
      ai: {
        configured: hasLlmConfig(),
        provider: env.llmProvider,
      },
    },
  };
};
