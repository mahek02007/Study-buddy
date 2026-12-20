import { generatedQuizResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildQuizGenerationPrompt } from './promptTemplates.js';

export const generateQuizWithAi = async (user, params) => {
  const context = await resolveSubjectContext(user, params);
  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';
  const topicTitle =
    params.topicTitle ||
    context.topicTitle ||
    (context.subjectName ? `${context.subjectName} Comprehensive Review` : 'Study Practice');
  const questionType = params.questionType || 'MULTIPLE_CHOICE';

  const prompt = buildQuizGenerationPrompt({
    subjectName: context.subjectName,
    topicTitle,
    educationLevel,
    difficulty: params.difficulty,
    questionCount: params.questionCount,
    questionType,
    sourceText: context.sourceText,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: generatedQuizResponseSchema,
    temperature: 0.3,
    maxTokens: 3200,
  });

  const normalizedQuestions = result.data.questions.map((q) => {
    if (questionType === 'SHORT_ANSWER') {
      return {
        ...q,
        questionType: 'SHORT_ANSWER',
        options: null,
      };
    }

    const opts = Array.isArray(q.options) && q.options.length >= 2 ? q.options : null;
    return {
      ...q,
      questionType: opts ? 'MULTIPLE_CHOICE' : 'SHORT_ANSWER',
      options: opts,
    };
  });

  return {
    title: result.data.title,
    topicTitle,
    questions: normalizedQuestions,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
      difficulty: params.difficulty,
      questionType,
      materialName: context.materialName,
    },
  };
};
