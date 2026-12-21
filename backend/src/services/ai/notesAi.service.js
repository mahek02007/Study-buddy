import { generatedNotesResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildNotesGenerationPrompt } from './promptTemplates.js';

export const generateNotesWithAi = async (user, params) => {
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
    (context.subjectName ? `${context.subjectName} Study Notes` : 'Study Notes');

  const prompt = buildNotesGenerationPrompt({
    subjectName: context.subjectName,
    topicTitle,
    educationLevel,
    style: params.style,
    sourceText: context.sourceText,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: generatedNotesResponseSchema,
    temperature: 0.3,
    maxTokens: 3000,
  });

  return {
    ...result.data,
    topicTitle,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
      style: params.style,
      materialName: context.materialName,
    },
  };
};
