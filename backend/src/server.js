import app from './app.js';
import { env, hasAuthConfig, hasDatabaseConfig, hasLlmConfig } from './config/env.js';
import { disconnectDatabase } from './config/db.js';

const server = app.listen(env.port, () => {
  console.log(`LearnSphere API running on http://localhost:${env.port} (${env.nodeEnv})`);
  console.log(
    `Config status -> DB: ${hasDatabaseConfig() ? 'set' : 'not set'}, Auth JWT: ${
      hasAuthConfig() ? 'set' : 'not set'
    }, LLM API: ${hasLlmConfig() ? 'set' : 'not set'}`,
  );
});

const shutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down LearnSphere API...`);
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
