import { z } from 'zod';

const optionalNullableString = (maxLength) =>
  z.preprocess((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return value;
  }, z.string().trim().max(maxLength).nullable().optional());

export const listNotesQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
  search: z.string().trim().max(120).optional(),
});

const keyConceptSchema = z.object({
  heading: z.string().trim().min(1),
  points: z.array(z.string().trim().min(1)).min(1),
});

const definitionSchema = z.object({
  term: z.string().trim().min(1),
  definition: z.string().trim().min(1),
});

export const createNoteSchema = z.object({
  subjectId: z.string().trim().min(1, 'subjectId is required.'),
  syllabusTopicId: optionalNullableString(100),
  materialId: optionalNullableString(100),
  title: z.string().trim().min(1, 'Note title is required.').max(200),
  topicTitle: optionalNullableString(200),
  summary: optionalNullableString(2000),
  content: z.string().trim().min(1, 'Note content is required.').max(30000),
  keyConcepts: z.array(keyConceptSchema).optional().nullable(),
  definitions: z.array(definitionSchema).optional().nullable(),
  examples: z.array(z.string().trim()).optional().nullable(),
  formulas: z.array(z.string().trim()).optional().nullable(),
  isAiGenerated: z.boolean().optional().default(false),
});

export const updateNoteSchema = z
  .object({
    subjectId: z.string().trim().min(1).optional(),
    title: z.string().trim().min(1, 'Note title cannot be empty.').max(200).optional(),
    topicTitle: optionalNullableString(200),
    summary: optionalNullableString(2000),
    content: z.string().trim().min(1, 'Note content cannot be empty.').max(30000).optional(),
    keyConcepts: z.array(keyConceptSchema).optional().nullable(),
    definitions: z.array(definitionSchema).optional().nullable(),
    examples: z.array(z.string().trim()).optional().nullable(),
    formulas: z.array(z.string().trim()).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const generateAndSaveNoteSchema = z
  .object({
    subjectId: z.string().trim().min(1, 'subjectId is required.'),
    syllabusTopicId: optionalNullableString(100),
    materialId: optionalNullableString(100),
    topicTitle: optionalNullableString(200),
    style: z.enum(['CONCISE', 'DETAILED', 'EXAM_CHEATSHEET']).optional().default('CONCISE'),
  })
  .refine((data) => Boolean(data.topicTitle || data.syllabusTopicId || data.materialId || data.subjectId), {
    message: 'Provide a topicTitle, syllabusTopicId, or materialId.',
    path: ['topicTitle'],
  });
