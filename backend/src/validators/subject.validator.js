import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().trim().min(1, 'Resource ID is required.'),
});

export const completionStatusEnum = z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']);

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required.').max(120),
  description: z.string().trim().max(1000).optional().nullable(),
});

export const updateSubjectSchema = createSubjectSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const listSyllabusTopicsQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
});

export const createSyllabusTopicSchema = z.object({
  title: z.string().trim().min(1, 'Topic title is required.').max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  completionStatus: completionStatusEnum.optional().default('NOT_STARTED'),
  subjectId: z.string().trim().min(1, 'subjectId is required.'),
});

export const updateSyllabusTopicSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional().nullable(),
    completionStatus: completionStatusEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });
