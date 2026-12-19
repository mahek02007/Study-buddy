import dotenv from 'dotenv';

dotenv.config();

const parsePort = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) || parsed <= 0 ? fallback : parsed;
};

const parseOrigins = (value) => {
  if (!value) return ['http://localhost:5173'];
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: parsePort(process.env.PORT, 5000),
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  jwtSecret: process.env.JWT_SECRET?.trim() || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  llmProvider: process.env.LLM_PROVIDER?.trim() || 'openai-compatible',
  llmApiBaseUrl: process.env.LLM_API_BASE_URL?.trim() || '',
  llmApiKey: process.env.LLM_API_KEY?.trim() || '',
  llmModel: process.env.LLM_MODEL?.trim() || '',
};

export const hasDatabaseConfig = () => Boolean(env.databaseUrl);
export const hasAuthConfig = () => env.jwtSecret.length >= 16;
export const hasLlmConfig = () => Boolean(env.llmApiKey && env.llmModel);
