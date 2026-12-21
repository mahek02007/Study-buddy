import { z } from 'zod';

// --- Outgoing LLM Response Validation Schemas ---

const stringArrayDefaultEmpty = z.preprocess(
  (val) => (val === null || val === undefined ? [] : val),
  z.array(z.string().trim()).default([]),
);

export const quizQuestionAiSchema = z.object({
  questionText: z.string().trim().min(5),
  questionType: z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER']).default('MULTIPLE_CHOICE'),
  options: z.array(z.string().trim().min(1)).nullable().optional(),
  correctAnswer: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
});

export const generatedQuizResponseSchema = z.object({
  title: z.string().trim().min(2),
  questions: z.array(quizQuestionAiSchema).min(1),
});

export const answerEvaluationResponseSchema = z.object({
  isCorrect: z.boolean(),
  score: z.number().min(0).max(100),
  feedback: z.string().trim().min(5),
  keyMissingPoints: z.array(z.string().trim()).default([]),
  improvedAnswer: z.string().trim().min(1),
});

const score0to100 = z.coerce.number().min(0).max(100);

export const descriptiveEvaluationAiResponseSchema = z.object({
  estimatedMarks: z.coerce.number().min(0),
  criteriaScores: z.object({
    relevance: score0to100,
    factualAccuracy: score0to100,
    keywordCoverage: score0to100,
    completeness: score0to100,
    clarityAndStructure: score0to100,
  }),
  keywordAnalysis: z.object({
    covered: stringArrayDefaultEmpty,
    missing: stringArrayDefaultEmpty,
  }),
  strengths: stringArrayDefaultEmpty,
  missingPoints: stringArrayDefaultEmpty,
  suggestions: stringArrayDefaultEmpty,
  overallFeedback: z.string().trim().min(5),
  improvedSampleAnswer: z.string().trim().min(5),
});

export const tutorResponseSchema = z.object({
  explanation: z.string().trim().min(5),
  examples: stringArrayDefaultEmpty,
  stepByStepBreakdown: stringArrayDefaultEmpty,
  analogy: z.string().trim().nullable().optional(),
  quickCheckQuestion: z.string().trim().nullable().optional(),
  followUpSuggestions: stringArrayDefaultEmpty,
  notFoundInSource: z.boolean().optional().default(false),
  citedPassageIndices: z.preprocess(
    (val) => (val === null || val === undefined ? [] : val),
    z.array(z.coerce.number().int().min(1)).default([]),
  ),
});

export const generatedNotesResponseSchema = z.object({
  title: z.string().trim().min(2),
  summary: z.string().trim().min(10),
  keyConcepts: z
    .array(
      z.object({
        heading: z.string().trim().min(1),
        points: z.array(z.string().trim().min(1)).min(1),
      }),
    )
    .min(1),
  definitions: z.preprocess(
    (val) => (val === null || val === undefined ? [] : val),
    z
      .array(
        z.object({
          term: z.string().trim().min(1),
          definition: z.string().trim().min(1),
        }),
      )
      .default([]),
  ),
  examples: stringArrayDefaultEmpty,
  formulasOrRules: stringArrayDefaultEmpty,
  examTips: stringArrayDefaultEmpty,
});

export const generatedFlashcardsResponseSchema = z.object({
  flashcards: z
    .array(
      z.object({
        question: z.string().trim().min(3),
        answer: z.string().trim().min(1),
        hint: z.string().trim().nullable().optional(),
      }),
    )
    .min(1),
});

export const aiConnectionTestResponseSchema = z.object({
  status: z.string().trim().min(1),
  message: z.string().trim().min(1),
});

// --- Incoming API Request Validation Schemas ---

const educationLevelEnum = z.enum(['SCHOOL', 'COLLEGE', 'COMPETITIVE']);

export const generateQuizRequestSchema = z
  .object({
    subjectId: z.string().trim().min(1).optional(),
    subjectName: z.string().trim().min(1).max(120).optional(),
    syllabusTopicId: z.string().trim().min(1).optional(),
    materialId: z.string().trim().min(1).optional(),
    topicTitle: z.string().trim().min(2).max(200).optional(),
    difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional().default('MEDIUM'),
    questionCount: z.coerce.number().int().min(1).max(15).optional().default(5),
    questionType: z.enum(['MULTIPLE_CHOICE', 'SHORT_ANSWER']).optional().default('MULTIPLE_CHOICE'),
    educationLevel: educationLevelEnum.optional(),
    sourceText: z.string().trim().max(12000).optional(),
  })
  .refine((data) => Boolean(data.topicTitle || data.syllabusTopicId || data.materialId || data.subjectId), {
    message: 'Provide a topicTitle, syllabusTopicId, materialId, or subjectId.',
    path: ['topicTitle'],
  });

export const evaluateAnswerRequestSchema = z.object({
  questionText: z.string().trim().min(3, 'questionText is required.').max(2000),
  correctAnswer: z.string().trim().min(1, 'correctAnswer is required.').max(1500),
  studentAnswer: z.string().trim().min(1, 'studentAnswer is required.').max(3000),
  questionType: z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER']).optional().default('SHORT_ANSWER'),
  educationLevel: educationLevelEnum.optional(),
});

export const tutorRequestSchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
  subjectName: z.string().trim().min(1).max(120).optional(),
  syllabusTopicId: z.string().trim().min(1).optional(),
  materialId: z.string().trim().min(1).optional(),
  topicTitle: z.string().trim().max(200).optional(),
  question: z.string().trim().min(2, 'Please enter a question.').max(3000),
  strictSourceMode: z.boolean().optional().default(false),
  educationLevel: educationLevelEnum.optional(),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(2000),
      }),
    )
    .max(12)
    .optional()
    .default([]),
  sourceText: z.string().trim().max(12000).optional(),
});

export const generateNotesRequestSchema = z
  .object({
    subjectId: z.string().trim().min(1).optional(),
    subjectName: z.string().trim().min(1).max(120).optional(),
    syllabusTopicId: z.string().trim().min(1).optional(),
    materialId: z.string().trim().min(1).optional(),
    topicTitle: z.string().trim().min(2).max(200).optional(),
    style: z.enum(['CONCISE', 'DETAILED', 'EXAM_CHEATSHEET']).optional().default('CONCISE'),
    educationLevel: educationLevelEnum.optional(),
    sourceText: z.string().trim().max(12000).optional(),
  })
  .refine((data) => Boolean(data.topicTitle || data.syllabusTopicId || data.materialId || data.subjectId), {
    message: 'Provide a topicTitle, syllabusTopicId, materialId, or subjectId.',
    path: ['topicTitle'],
  });

export const generateFlashcardsRequestSchema = z
  .object({
    subjectId: z.string().trim().min(1).optional(),
    subjectName: z.string().trim().min(1).max(120).optional(),
    syllabusTopicId: z.string().trim().min(1).optional(),
    materialId: z.string().trim().min(1).optional(),
    topicTitle: z.string().trim().min(2).max(200).optional(),
    cardCount: z.coerce.number().int().min(1).max(20).optional().default(6),
    educationLevel: educationLevelEnum.optional(),
    sourceText: z.string().trim().max(12000).optional(),
  })
  .refine((data) => Boolean(data.topicTitle || data.syllabusTopicId || data.materialId || data.subjectId), {
    message: 'Provide a topicTitle, syllabusTopicId, materialId, or subjectId.',
    path: ['topicTitle'],
  });
