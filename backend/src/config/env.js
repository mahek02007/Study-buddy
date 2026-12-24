import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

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
  authCookieName: process.env.AUTH_COOKIE_NAME?.trim() || 'sb_token',
  llmProvider: process.env.LLM_PROVIDER?.trim() || 'openai-compatible',
  llmApiBaseUrl: process.env.LLM_API_BASE_URL?.trim() || '',
  llmApiKey: process.env.LLM_API_KEY?.trim() || '',
  llmModel: process.env.LLM_MODEL?.trim() || '',
  llmEmbeddingModel: process.env.LLM_EMBEDDING_MODEL?.trim() || 'gemini-embedding-001',
  llmEmbeddingDimensions: parsePort(process.env.LLM_EMBEDDING_DIMENSIONS, 768),
};

export const hasDatabaseConfig = () => Boolean(env.databaseUrl);
export const hasAuthConfig = () => env.jwtSecret.length >= 16;
export const hasLlmConfig = () => {
  const provider = (env.llmProvider || 'openai-compatible').toLowerCase();
  const baseUrl = (env.llmApiBaseUrl || '').toLowerCase();
  const model = (env.llmModel || '').toLowerCase();
  const isGemini =
    provider === 'gemini' ||
    provider === 'google' ||
    (baseUrl.includes('generativelanguage.googleapis.com') && !baseUrl.includes('/openai')) ||
    (!baseUrl && model.startsWith('gemini-'));

  return Boolean(env.llmApiKey && env.llmModel && (isGemini || env.llmApiBaseUrl));
};
