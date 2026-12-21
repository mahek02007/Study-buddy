import { z } from 'zod';

export const subjectFilterQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
});

export const createStudyMaterialSchema = z.object({
  fileName: z.string().trim().min(1, 'fileName is required.').max(255),
  fileType: z.string().trim().min(1, 'fileType is required.').max(100),
  filePath: z.string().trim().min(1, 'filePath is required.').max(1000),
  subjectId: z.string().trim().min(1, 'subjectId is required.'),
});

export const updateStudyMaterialSchema = z
  .object({
    fileName: z.string().trim().min(1).max(255).optional(),
    fileType: z.string().trim().min(1).max(100).optional(),
    filePath: z.string().trim().min(1).max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const flashcardStatusEnum = z.enum(['NEW', 'NEEDS_REVISION', 'KNOWN']);

export const listFlashcardsQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
  status: flashcardStatusEnum.optional(),
});

export const createFlashcardSchema = z.object({
  question: z.string().trim().min(1, 'question is required.').max(2000),
  answer: z.string().trim().min(1, 'answer is required.').max(2000),
  hint: z.string().trim().max(500).optional().nullable(),
  topicTitle: z.string().trim().max(200).optional().nullable(),
  status: flashcardStatusEnum.optional().default('NEW'),
  subjectId: z.string().trim().min(1, 'subjectId is required.'),
});

export const updateFlashcardSchema = z
  .object({
    question: z.string().trim().min(1).max(2000).optional(),
    answer: z.string().trim().min(1).max(2000).optional(),
    hint: z.string().trim().max(500).optional().nullable(),
    topicTitle: z.string().trim().max(200).optional().nullable(),
    status: flashcardStatusEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const generateAndSaveFlashcardsSchema = z
  .object({
    subjectId: z.string().trim().min(1, 'subjectId is required.'),
    syllabusTopicId: z.string().trim().min(1).optional().nullable(),
    materialId: z.string().trim().min(1).optional().nullable(),
    topicTitle: z.string().trim().min(2).max(200).optional().nullable(),
    cardCount: z.coerce.number().int().min(1).max(20).optional().default(6),
  })
  .refine((data) => Boolean(data.topicTitle || data.syllabusTopicId || data.materialId || data.subjectId), {
    message: 'Provide a topicTitle, syllabusTopicId, or materialId.',
    path: ['topicTitle'],
  });

export const reminderTypeEnum = z.enum(['STUDY', 'REVISION', 'EXAM', 'CUSTOM']);

const optionalNullableString = (maxLength) =>
  z.preprocess((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return value;
  }, z.string().trim().max(maxLength).nullable().optional());

export const listRemindersQuerySchema = z.object({
  completed: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  reminderType: reminderTypeEnum.optional(),
  upcoming: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const createReminderSchema = z.object({
  title: z.string().trim().min(1, 'Reminder title is required.').max(200),
  description: optionalNullableString(1000),
  reminderType: reminderTypeEnum.optional().default('CUSTOM'),
  reminderTime: z.coerce.date({ invalid_type_error: 'Valid reminderTime is required.' }),
  completed: z.boolean().optional().default(false),
  subjectId: optionalNullableString(100),
});

export const updateReminderSchema = z
  .object({
    title: z.string().trim().min(1, 'Reminder title cannot be empty.').max(200).optional(),
    description: optionalNullableString(1000),
    reminderType: reminderTypeEnum.optional(),
    reminderTime: z.coerce.date().optional(),
    completed: z.boolean().optional(),
    notified: z.boolean().optional(),
    subjectId: optionalNullableString(100),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });
