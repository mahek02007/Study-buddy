import { z } from 'zod';

const optionalNullableDate = z.preprocess((value) => {
  if (value === '' || value === undefined || value === null) return null;
  return value;
}, z.coerce.date({ invalid_type_error: 'Please provide a valid exam date.' }).nullable());

const optionalNullableString = (maxLength) =>
  z.preprocess((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return value;
  }, z.string().trim().max(maxLength).nullable().optional());

export const idParamSchema = z.object({
  id: z.string().trim().min(1, 'Resource ID is required.'),
});

export const completionStatusEnum = z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']);
export const topicDifficultyEnum = z.enum(['EASY', 'MEDIUM', 'HARD']);

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required.').max(120),
  description: optionalNullableString(1000),
  examDate: optionalNullableDate.optional(),
});

export const updateSubjectSchema = z
  .object({
    name: z.string().trim().min(1, 'Subject name cannot be empty.').max(120).optional(),
    description: optionalNullableString(1000),
    examDate: optionalNullableDate.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const listSyllabusTopicsQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
});

export const createSyllabusTopicSchema = z.object({
  chapter: optionalNullableString(150),
  title: z.string().trim().min(1, 'Topic title is required.').max(200),
  description: optionalNullableString(2000),
  difficulty: topicDifficultyEnum.optional().default('MEDIUM'),
  completionStatus: completionStatusEnum.optional().default('NOT_STARTED'),
  orderIndex: z.coerce.number().int().min(0).optional().default(0),
  subjectId: z.string().trim().min(1, 'subjectId is required.'),
});

export const updateSyllabusTopicSchema = z
  .object({
    chapter: optionalNullableString(150),
    title: z.string().trim().min(1, 'Topic title cannot be empty.').max(200).optional(),
    description: optionalNullableString(2000),
    difficulty: topicDifficultyEnum.optional(),
    completionStatus: completionStatusEnum.optional(),
    orderIndex: z.coerce.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });
