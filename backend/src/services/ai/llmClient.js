import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { aiConnectionTestResponseSchema } from './aiSchemas.js';
import { buildConnectionTestPrompt } from './promptTemplates.js';

const DEFAULT_TIMEOUT_MS = 30000;
const MAX_RETRIES = 2;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const detectProviderMode = () => {
  const provider = (env.llmProvider || 'openai-compatible').toLowerCase();
  const baseUrl = (env.llmApiBaseUrl || '').toLowerCase();
  const model = (env.llmModel || '').toLowerCase();

  if (provider === 'gemini' || provider === 'google') return 'gemini';
  if (baseUrl.includes('generativelanguage.googleapis.com') && !baseUrl.includes('/openai')) {
    return 'gemini';
  }
  if (!baseUrl && model.startsWith('gemini-')) return 'gemini';
  return 'openai-compatible';
};

export const getAiPublicStatus = () => {
  const mode = detectProviderMode();
  const hasKey = Boolean(env.llmApiKey);
  const hasModel = Boolean(env.llmModel);
  const hasBaseUrl = mode === 'gemini' ? true : Boolean(env.llmApiBaseUrl);

  return {
    configured: hasKey && hasModel && hasBaseUrl,
    provider: env.llmProvider,
    resolvedMode: mode,
    apiKeyConfigured: hasKey,
    modelConfigured: hasModel,
    baseUrlConfigured: Boolean(env.llmApiBaseUrl),
  };
};

const ensureAiConfigured = () => {
  const status = getAiPublicStatus();
  if (!status.apiKeyConfigured) {
    throw new ApiError(
      503,
      'AI service is not configured: LLM_API_KEY is missing in backend/.env.',
    );
  }
  if (!status.modelConfigured) {
    throw new ApiError(
      503,
      'AI service is not configured: LLM_MODEL is missing in backend/.env (e.g., gpt-4o-mini or gemini-2.5-flash).',
    );
  }
  if (status.resolvedMode === 'openai-compatible' && !status.baseUrlConfigured) {
    throw new ApiError(
      503,
      'AI service is not configured: LLM_API_BASE_URL is required for openai-compatible mode in backend/.env.',
    );
  }
  return status;
};

const extractJsonString = (rawText) => {
  const trimmed = String(rawText || '').trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
};

const parseJsonSafely = (jsonText) => {
  try {
    return JSON.parse(jsonText);
  } catch {
    // Escape stray single backslashes (e.g. unescaped LaTeX like \Delta) that are not valid JSON escapes.
    const sanitized = jsonText.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
    return JSON.parse(sanitized);
  }
};

const parseProviderError = async (response) => {
  let providerMessage = '';
  try {
    const payload = await response.json();
    providerMessage =
      payload?.error?.message || payload?.message || JSON.stringify(payload).slice(0, 200);
  } catch {
    providerMessage = (await response.text().catch(() => '')).slice(0, 200);
  }

  // Never echo keys or full headers back to callers
  if (response.status === 401 || response.status === 403) {
    return new ApiError(
      502,
      `AI provider rejected the configured API credentials (${response.status}). Check LLM_API_KEY and LLM_MODEL in backend/.env.`,
    );
  }
  if (response.status === 404) {
    return new ApiError(
      502,
      `AI model or endpoint not found (404). Verify LLM_API_BASE_URL and LLM_MODEL in backend/.env.${
        providerMessage ? ` Details: ${providerMessage}` : ''
      }`,
    );
  }
  if (response.status === 429) {
    return new ApiError(
      429,
      'AI provider rate limit or quota exceeded. Please wait a moment and try again.',
    );
  }
  return new ApiError(
    502,
    `AI provider returned status ${response.status}.${
      providerMessage ? ` ${providerMessage}` : ''
    }`,
  );
};

const buildProviderRequest = ({ mode, systemPrompt, userPrompt, temperature, maxTokens, expectJson }) => {
  if (mode === 'gemini') {
    const base = (
      env.llmApiBaseUrl || 'https://generativelanguage.googleapis.com/v1beta'
    ).replace(/\/$/, '');
    const modelPath = env.llmModel.startsWith('models/') ? env.llmModel : `models/${env.llmModel}`;
    const url = `${base}/${modelPath}:generateContent`;

    return {
      url,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.llmApiKey,
      },
      body: {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
          ...(expectJson ? { responseMimeType: 'application/json' } : {}),
        },
      },
      extractText: (data) => {
        const parts = data?.candidates?.[0]?.content?.parts;
        if (!Array.isArray(parts)) return '';
        return parts.map((p) => p?.text || '').join('').trim();
      },
    };
  }

  // OpenAI-compatible chat completions
  const base = env.llmApiBaseUrl.replace(/\/$/, '');
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;

  return {
    url,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.llmApiKey}`,
    },
    body: {
      model: env.llmModel,
      temperature,
      max_tokens: maxTokens,
      ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    },
    extractText: (data) => {
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content === 'string') return content.trim();
      if (Array.isArray(content)) {
        return content.map((part) => part?.text || '').join('').trim();
      }
      return '';
    },
  };
};

export const callLlm = async ({
  systemPrompt,
  userPrompt,
  temperature = 0.4,
  maxTokens = 1600,
  expectJson = false,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) => {
  const status = ensureAiConfigured();
  const reqSpec = buildProviderRequest({
    mode: status.resolvedMode,
    systemPrompt,
    userPrompt,
    temperature,
    maxTokens,
    expectJson,
  });

  let lastError;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(reqSpec.url, {
        method: 'POST',
        headers: reqSpec.headers,
        body: JSON.stringify(reqSpec.body),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const mappedError = await parseProviderError(response);
        const isRetryable = response.status === 429 || response.status >= 500;

        if (isRetryable && attempt < MAX_RETRIES) {
          const retryAfter = Number.parseInt(response.headers.get('retry-after') || '', 10);
          const delayMs =
            !Number.isNaN(retryAfter) && retryAfter > 0
              ? Math.min(retryAfter * 1000, 5000)
              : 700 * (attempt + 1);
          await sleep(delayMs);
          lastError = mappedError;
          continue;
        }

        throw mappedError;
      }

      const payload = await response.json();
      const text = reqSpec.extractText(payload);

      if (!text) {
        throw new ApiError(502, 'AI provider returned an empty response.');
      }

      return {
        text,
        provider: status.resolvedMode,
        model: env.llmModel,
        usage: payload?.usage || payload?.usageMetadata || null,
      };
    } catch (error) {
      clearTimeout(timer);
      if (error.name === 'AbortError') {
        lastError = new ApiError(504, 'AI provider request timed out. Please try again.');
        if (attempt < MAX_RETRIES) continue;
        throw lastError;
      }
      if (error instanceof ApiError) throw error;
      lastError = new ApiError(502, 'Unable to reach the configured AI provider.');
      if (attempt < MAX_RETRIES) {
        await sleep(500 * (attempt + 1));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new ApiError(502, 'AI request failed.');
};

export const callLlmStructured = async ({
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.3,
  maxTokens = 1800,
}) => {
  const firstCall = await callLlm({
    systemPrompt,
    userPrompt,
    temperature,
    maxTokens,
    expectJson: true,
  });

  const tryParseAndValidate = (rawText) => {
    try {
      const jsonText = extractJsonString(rawText);
      const parsed = parseJsonSafely(jsonText);
      const validated = schema.safeParse(parsed);
      if (validated.success) {
        return { ok: true, data: validated.data };
      }
      return { ok: false, reason: validated.error.issues.map((i) => i.message).join('; ') };
    } catch {
      return { ok: false, reason: 'Output was not valid JSON.' };
    }
  };

  const firstAttempt = tryParseAndValidate(firstCall.text);
  if (firstAttempt.ok) {
    return {
      data: firstAttempt.data,
      model: firstCall.model,
      provider: firstCall.provider,
      usage: firstCall.usage,
    };
  }

  // One automatic repair call if the model drifted from JSON schema
  const repairCall = await callLlm({
    systemPrompt: `${systemPrompt}\nCRITICAL: Your previous output failed validation (${firstAttempt.reason}). Return ONLY valid JSON matching the exact schema.`,
    userPrompt: `${userPrompt}\n\nPrevious invalid response:\n${firstCall.text.slice(0, 1500)}`,
    temperature: 0.1,
    maxTokens,
    expectJson: true,
  });

  const secondAttempt = tryParseAndValidate(repairCall.text);
  if (secondAttempt.ok) {
    return {
      data: secondAttempt.data,
      model: repairCall.model,
      provider: repairCall.provider,
      usage: repairCall.usage,
    };
  }

  throw new ApiError(
    502,
    'AI returned a response that failed schema validation. Please try again.',
  );
};

export const testAiConnection = async () => {
  const startedAt = Date.now();
  const prompt = buildConnectionTestPrompt();
  const result = await callLlmStructured({
    ...prompt,
    schema: aiConnectionTestResponseSchema,
    temperature: 0,
    maxTokens: 120,
  });

  return {
    connected: true,
    provider: result.provider,
    model: result.model,
    latencyMs: Date.now() - startedAt,
    response: result.data,
  };
};
