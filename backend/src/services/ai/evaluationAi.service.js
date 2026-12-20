import { answerEvaluationResponseSchema } from './aiSchemas.js';
import { callLlmStructured } from './llmClient.js';
import { buildAnswerEvaluationPrompt } from './promptTemplates.js';

export const evaluateAnswerWithAi = async (user, params) => {
  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';

  const prompt = buildAnswerEvaluationPrompt({
    questionText: params.questionText,
    correctAnswer: params.correctAnswer,
    studentAnswer: params.studentAnswer,
    questionType: params.questionType,
    educationLevel,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: answerEvaluationResponseSchema,
    temperature: 0.2,
    maxTokens: 900,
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
