import { descriptiveEvaluationAiResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildDescriptiveEvaluationPrompt } from './promptTemplates.js';

export const AI_EVALUATION_DISCLAIMER =
  'This score is an AI-generated estimate for practice and self-improvement only — not guaranteed official examination marks.';

const clampAndRoundHalf = (value, maxMarks) => {
  const clamped = Math.max(0, Math.min(maxMarks, Number(value) || 0));
  return Math.round(clamped * 2) / 2;
};

export const evaluateDescriptiveAnswerWithAi = async (user, params) => {
  const context = await resolveSubjectContext(user, {
    subjectId: params.subjectId,
    subjectName: params.subjectName,
    syllabusTopicId: params.syllabusTopicId,
    topicTitle: params.topicTitle,
  });

  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';
  const topicTitle = params.topicTitle || context.topicTitle || context.subjectName || 'General Topic';
  const maxMarks = Number(params.maxMarks) || 10;

  const prompt = buildDescriptiveEvaluationPrompt({
    subjectName: context.subjectName,
    topicTitle,
    questionText: params.questionText,
    referenceAnswer: params.referenceAnswer,
    studentAnswer: params.studentAnswer,
    maxMarks,
    educationLevel,
    sourceText: context.sourceText,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: descriptiveEvaluationAiResponseSchema,
    temperature: 0.2,
    maxTokens: 2200,
  });

  const estimatedMarks = clampAndRoundHalf(result.data.estimatedMarks, maxMarks);
  const percentage = Math.max(0, Math.min(100, Math.round((estimatedMarks / maxMarks) * 100)));

  return {
    topicTitle,
    subjectName: context.subjectName,
    maxMarks,
    estimatedMarks,
    percentage,
    usedMarkingScheme: Boolean(params.referenceAnswer && params.referenceAnswer.trim()),
    criteriaScores: {
      relevance: Math.round(result.data.criteriaScores.relevance),
      factualAccuracy: Math.round(result.data.criteriaScores.factualAccuracy),
      keywordCoverage: Math.round(result.data.criteriaScores.keywordCoverage),
      completeness: Math.round(result.data.criteriaScores.completeness),
      clarityAndStructure: Math.round(result.data.criteriaScores.clarityAndStructure),
    },
    keywordAnalysis: result.data.keywordAnalysis,
    strengths: result.data.strengths,
    missingPoints: result.data.missingPoints,
    suggestions: result.data.suggestions,
    overallFeedback: result.data.overallFeedback,
    improvedSampleAnswer: result.data.improvedSampleAnswer,
    disclaimer: AI_EVALUATION_DISCLAIMER,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
    },
  };
};
