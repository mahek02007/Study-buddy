import { tutorResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildTutorPrompt } from './promptTemplates.js';

export const askTutorWithAi = async (user, params) => {
  const { subjectName, sourceText } = await resolveSubjectContext(user, params);
  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';

  const prompt = buildTutorPrompt({
    subjectName,
    topicTitle: params.topicTitle,
    educationLevel,
    question: params.question,
    conversationHistory: params.conversationHistory,
    sourceText,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: tutorResponseSchema,
    temperature: 0.4,
    maxTokens: 1600,
  });

  return {
    ...result.data,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
      subjectName,
    },
  };
};
