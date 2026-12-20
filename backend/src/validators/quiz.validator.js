import { z } from 'zod';

export const quizDifficultyEnum = z.enum(['EASY', 'MEDIUM', 'HARD']);
export const questionTypeEnum = z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER']);

export const listQuizzesQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
  difficulty: quizDifficultyEnum.optional(),
});

export const createQuizSchema = z.object({
  title: z.string().trim().min(1, 'Quiz title is required.').max(200),
  subjectId: z.string().trim().min(1, 'subjectId is required.'),
  difficulty: quizDifficultyEnum.optional().default('MEDIUM'),
});

export const updateQuizSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    difficulty: quizDifficultyEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const listQuestionsQuerySchema = z.object({
  quizId: z.string().trim().min(1).optional(),
});

export const createQuestionSchema = z.object({
  quizId: z.string().trim().min(1, 'quizId is required.'),
  questionText: z.string().trim().min(1, 'questionText is required.').max(2000),
  questionType: questionTypeEnum.optional().default('MULTIPLE_CHOICE'),
  options: z.array(z.string().trim().min(1)).optional().nullable(),
  correctAnswer: z.string().trim().min(1, 'correctAnswer is required.').max(1000),
  explanation: z.string().trim().max(2000).optional().nullable(),
});

export const updateQuestionSchema = z
  .object({
    questionText: z.string().trim().min(1).max(2000).optional(),
    questionType: questionTypeEnum.optional(),
    options: z.array(z.string().trim().min(1)).optional().nullable(),
    correctAnswer: z.string().trim().min(1).max(1000).optional(),
    explanation: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const generateAndSaveQuizSchema = z
  .object({
    subjectId: z.string().trim().min(1, 'subjectId is required.'),
    syllabusTopicId: z.string().trim().min(1).optional().nullable(),
    materialId: z.string().trim().min(1).optional().nullable(),
    topicTitle: z.string().trim().min(2).max(200).optional(),
    title: z.string().trim().min(2).max(200).optional(),
    difficulty: quizDifficultyEnum.optional().default('MEDIUM'),
    questionCount: z.coerce.number().int().min(1).max(15).optional().default(5),
    questionType: z.enum(['MULTIPLE_CHOICE', 'SHORT_ANSWER']).optional().default('MULTIPLE_CHOICE'),
  })
  .refine((data) => Boolean(data.topicTitle || data.syllabusTopicId || data.materialId || data.subjectId), {
    message: 'Provide a topic, chapter, or uploaded study material.',
  });

export const submitQuizSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().trim().min(1, 'questionId is required.'),
        studentAnswer: z.string().max(3000).default(''),
      }),
    )
    .min(1, 'Submit at least one answer.'),
});

export const listQuizAttemptsQuerySchema = z.object({
  quizId: z.string().trim().min(1).optional(),
});

export const createQuizAttemptSchema = z
  .object({
    quizId: z.string().trim().min(1, 'quizId is required.'),
    score: z.coerce.number().int().min(0, 'score cannot be negative.'),
    totalQuestions: z.coerce.number().int().min(1, 'totalQuestions must be at least 1.'),
    completedAt: z.coerce.date().optional(),
  })
  .refine((data) => data.score <= data.totalQuestions, {
    message: 'score cannot exceed totalQuestions.',
    path: ['score'],
  });
