import { generatedNotesResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildNotesGenerationPrompt } from './promptTemplates.js';

export const generateNotesWithAi = async (user, params) => {
  const { subjectName, sourceText } = await resolveSubjectContext(user, params);
  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';

  const prompt = buildNotesGenerationPrompt({
    subjectName,
    topicTitle: params.topicTitle,
    educationLevel,
    style: params.style,
    sourceText,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: generatedNotesResponseSchema,
    temperature: 0.3,
    maxTokens: 2800,
  });

  return {
    ...result.data,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
      style: params.style,
    },
  };
};
