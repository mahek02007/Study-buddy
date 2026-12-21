import { generatedFlashcardsResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildFlashcardGenerationPrompt } from './promptTemplates.js';

export const generateFlashcardsWithAi = async (user, params) => {
  const context = await resolveSubjectContext(user, {
    subjectId: params.subjectId,
    subjectName: params.subjectName,
    syllabusTopicId: params.syllabusTopicId,
    materialId: params.materialId,
    topicTitle: params.topicTitle,
    sourceText: params.sourceText,
  });

  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';
  const topicTitle =
    params.topicTitle ||
    context.topicTitle ||
    (context.subjectName ? `${context.subjectName} Flashcards` : 'Study Flashcards');

  const prompt = buildFlashcardGenerationPrompt({
    subjectName: context.subjectName,
    topicTitle,
    educationLevel,
    cardCount: params.cardCount,
    sourceText: context.sourceText,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: generatedFlashcardsResponseSchema,
    temperature: 0.35,
    maxTokens: 2200,
  });

  return {
    ...result.data,
    topicTitle,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
      materialName: context.materialName,
    },
  };
};
