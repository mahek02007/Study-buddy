import { z } from 'zod';

const optionalNullableString = (maxLength) =>
  z.preprocess((value) => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return value;
  }, z.string().trim().max(maxLength).nullable().optional());

export const listEvaluationsQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
});

export const createEvaluationSchema = z
  .object({
    subjectId: optionalNullableString(100),
    subjectName: optionalNullableString(120),
    syllabusTopicId: optionalNullableString(100),
    topicTitle: optionalNullableString(200),
    questionText: z
      .string()
      .trim()
      .min(5, 'Please enter the question (at least 5 characters).')
      .max(3000),
    referenceAnswer: optionalNullableString(8000),
    studentAnswer: z
      .string()
      .trim()
      .min(5, 'Please write your answer before submitting (at least 5 characters).')
      .max(12000),
    maxMarks: z.coerce
      .number()
      .min(1, 'Maximum marks must be at least 1.')
      .max(100, 'Maximum marks cannot exceed 100.')
      .optional()
      .default(10),
  })
  .refine(
    (data) => Boolean(data.subjectId || data.subjectName || data.topicTitle || data.syllabusTopicId),
    {
      message: 'Please select a subject or enter a topic.',
      path: ['topicTitle'],
    },
  );
