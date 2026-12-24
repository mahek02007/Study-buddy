import { env } from '../../config/env.js';

const DEFAULT_TIMEOUT_MS = 25000;
const MAX_RETRIES = 2;
const BATCH_SIZE = 50;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeEmbeddingModelPath = (modelName) => {
  const clean = String(modelName || 'gemini-embedding-001').trim();
  return clean.startsWith('models/') ? clean : `models/${clean}`;
};

const isGeminiEmbeddingConfigured = () => {
  const provider = (env.llmProvider || 'openai-compatible').toLowerCase();
  const baseUrl = (env.llmApiBaseUrl || '').toLowerCase();
  const isGemini =
    provider === 'gemini' ||
    provider === 'google' ||
    (baseUrl.includes('generativelanguage.googleapis.com') && !baseUrl.includes('/openai')) ||
    (!baseUrl && (env.llmModel || '').toLowerCase().startsWith('gemini-'));

  return Boolean(isGemini && env.llmApiKey);
};

export const getEmbeddingConfig = () => ({
  enabled: isGeminiEmbeddingConfigured(),
  model: env.llmEmbeddingModel || 'gemini-embedding-001',
  dimensions: env.llmEmbeddingDimensions || 768,
});

/**
 * L2-normalizes a vector so truncated Matryoshka embeddings (e.g. 768-dim)
 * preserve accurate cosine similarity with pgvector's <=> operator.
 */
export const normalizeVector = (values) => {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('Embedding response contained an empty vector.');
  }
  let sumSq = 0;
  for (let i = 0; i < values.length; i += 1) {
    const v = Number(values[i]);
    if (!Number.isFinite(v)) {
      throw new Error('Embedding vector contained a non-finite number.');
    }
    sumSq += v * v;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return values.map(() => 0);
  return values.map((v) => Number(v) / norm);
};

export const formatVectorLiteral = (vector) => `[${vector.join(',')}]`;

const fetchWithRetry = async (url, body) => {
  let lastError = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.llmApiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        let detail = '';
        try {
          const payload = await response.json();
          detail = payload?.error?.message || payload?.message || '';
        } catch {
          detail = '';
        }
        const err = new Error(
          `Gemini embedding API returned status ${response.status}${detail ? `: ${detail}` : ''}`,
        );
        err.status = response.status;
        if ((response.status === 429 || response.status >= 500) && attempt < MAX_RETRIES) {
          lastError = err;
          await sleep(600 * (attempt + 1));
          continue;
        }
        throw err;
      }

      return await response.json();
    } catch (error) {
      lastError = error;
      const isTimeoutOrNet = error.name === 'AbortError' || !error.status;
      if (isTimeoutOrNet && attempt < MAX_RETRIES) {
        await sleep(600 * (attempt + 1));
        continue;
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
};

/**
 * Generates a single normalized embedding vector for a query or document.
 */
export const generateEmbedding = async (text, { taskType = 'RETRIEVAL_QUERY' } = {}) => {
  const { enabled, model, dimensions } = getEmbeddingConfig();
  if (!enabled) {
    throw new Error('Gemini embedding API is not configured.');
  }

  const cleanText = String(text || '').trim();
  if (!cleanText) {
    throw new Error('Cannot generate embedding for empty text.');
  }

  const base = (
    env.llmApiBaseUrl || 'https://generativelanguage.googleapis.com/v1beta'
  ).replace(/\/$/, '');
  const modelPath = normalizeEmbeddingModelPath(model);
  const url = `${base}/${modelPath}:embedContent`;

  const data = await fetchWithRetry(url, {
    model: modelPath,
    content: { parts: [{ text: cleanText }] },
    taskType,
    outputDimensionality: dimensions,
  });

  const values = data?.embedding?.values;
  if (!Array.isArray(values) || values.length !== dimensions) {
    throw new Error(
      `Unexpected embedding dimension: expected ${dimensions}, got ${values?.length ?? 0}.`,
    );
  }

  return normalizeVector(values);
};

/**
 * Generates normalized embedding vectors for an array of texts in batches
 * using Gemini's batchEmbedContents endpoint.
 */
export const generateEmbeddingsBatch = async (
  texts,
  { taskType = 'RETRIEVAL_DOCUMENT' } = {},
) => {
  const { enabled, model, dimensions } = getEmbeddingConfig();
  if (!enabled) {
    throw new Error('Gemini embedding API is not configured.');
  }

  if (!Array.isArray(texts) || texts.length === 0) return [];

  const base = (
    env.llmApiBaseUrl || 'https://generativelanguage.googleapis.com/v1beta'
  ).replace(/\/$/, '');
  const modelPath = normalizeEmbeddingModelPath(model);
  const url = `${base}/${modelPath}:batchEmbedContents`;

  const allVectors = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const slice = texts.slice(i, i + BATCH_SIZE);
    const requests = slice.map((text) => ({
      model: modelPath,
      content: { parts: [{ text: String(text || '').trim() || ' ' }] },
      taskType,
      outputDimensionality: dimensions,
    }));

    const data = await fetchWithRetry(url, { requests });
    const embeddings = data?.embeddings;
    if (!Array.isArray(embeddings) || embeddings.length !== slice.length) {
      throw new Error(
        `Batch embedding count mismatch: expected ${slice.length}, got ${embeddings?.length ?? 0}.`,
      );
    }

    for (const item of embeddings) {
      const values = item?.values;
      if (!Array.isArray(values) || values.length !== dimensions) {
        throw new Error(
          `Unexpected batch embedding dimension: expected ${dimensions}, got ${values?.length ?? 0}.`,
        );
      }
      allVectors.push(normalizeVector(values));
    }
  }

  return allVectors;
};
