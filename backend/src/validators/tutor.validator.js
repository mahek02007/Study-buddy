import { z } from 'zod';

const optionalNullableString = (maxLength) =>
  z.preprocess((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return value;
  }, z.string().trim().max(maxLength).nullable().optional());

export const listConversationsQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
});

export const createConversationSchema = z.object({
  title: optionalNullableString(160),
  subjectId: optionalNullableString(100),
  syllabusTopicId: optionalNullableString(100),
  materialId: optionalNullableString(100),
  topicTitle: optionalNullableString(200),
});

export const sendTutorMessageSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, 'Please enter a question (at least 2 characters).')
    .max(3000),
  strictSourceMode: z.boolean().optional().default(false),
  subjectId: optionalNullableString(100),
  syllabusTopicId: optionalNullableString(100),
  materialId: optionalNullableString(100),
  topicTitle: optionalNullableString(200),
});
