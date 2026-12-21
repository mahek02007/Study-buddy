import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';
import { evaluateDescriptiveAnswerWithAi } from './ai/index.js';

const EVALUATION_INCLUDE = {
  subject: {
    select: { id: true, name: true },
  },
  syllabusTopic: {
    select: { id: true, chapter: true, title: true },
  },
};

export const listEvaluations = async (userId, { subjectId } = {}) => {
  const prisma = requireDb();
  return prisma.answerEvaluation.findMany({
    where: {
      userId,
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: EVALUATION_INCLUDE,
  });
};

export const getEvaluationById = async (userId, id) => {
  const prisma = requireDb();
  const evaluation = await prisma.answerEvaluation.findFirst({
    where: { id, userId },
    include: EVALUATION_INCLUDE,
  });
  if (!evaluation) {
    throw new ApiError(404, 'Answer evaluation not found.');
  }
  return evaluation;
};

export const evaluateAndSaveAnswer = async (user, input) => {
  const prisma = requireDb();

  if (input.subjectId) {
    await ensureUserOwnsSubject(prisma, input.subjectId, user.id);
  }

  if (input.syllabusTopicId) {
    const topic = await prisma.syllabusTopic.findFirst({
      where: {
        id: input.syllabusTopicId,
        subject: { userId: user.id },
      },
      select: { id: true, subjectId: true },
    });
    if (!topic) {
      throw new ApiError(404, 'Selected syllabus topic was not found.');
    }
    if (input.subjectId && topic.subjectId !== input.subjectId) {
      throw new ApiError(400, 'Selected syllabus topic does not belong to this subject.');
    }
  }

  const aiResult = await evaluateDescriptiveAnswerWithAi(user, input);

  return prisma.answerEvaluation.create({
    data: {
      topicTitle: aiResult.topicTitle,
      questionText: input.questionText,
      referenceAnswer: input.referenceAnswer || null,
      studentAnswer: input.studentAnswer,
      maxMarks: aiResult.maxMarks,
      estimatedMarks: aiResult.estimatedMarks,
      percentage: aiResult.percentage,
      usedMarkingScheme: aiResult.usedMarkingScheme,
      criteriaScores: aiResult.criteriaScores,
      keywordAnalysis: aiResult.keywordAnalysis,
      strengths: aiResult.strengths,
      missingPoints: aiResult.missingPoints,
      suggestions: aiResult.suggestions,
      overallFeedback: aiResult.overallFeedback,
      improvedSampleAnswer: aiResult.improvedSampleAnswer,
      disclaimer: aiResult.disclaimer,
      userId: user.id,
      subjectId: input.subjectId || null,
      syllabusTopicId: input.syllabusTopicId || null,
    },
    include: EVALUATION_INCLUDE,
  });
};

export const deleteEvaluation = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.answerEvaluation.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Answer evaluation not found.');
  }
  await prisma.answerEvaluation.delete({ where: { id } });
};
