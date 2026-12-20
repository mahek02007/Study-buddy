import { generatedFlashcardsResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildFlashcardGenerationPrompt } from './promptTemplates.js';

export const generateFlashcardsWithAi = async (user, params) => {
  const { subjectName, sourceText } = await resolveSubjectContext(user, params);
  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';

  const prompt = buildFlashcardGenerationPrompt({
    subjectName,
    topicTitle: params.topicTitle,
    educationLevel,
    cardCount: params.cardCount,
    sourceText,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: generatedFlashcardsResponseSchema,
    temperature: 0.35,
    maxTokens: 1600,
  });

  return {
    ...result.data,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
    },
  };
};
