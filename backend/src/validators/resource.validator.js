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

export const createFlashcardSchema = z.object({
  question: z.string().trim().min(1, 'question is required.').max(2000),
  answer: z.string().trim().min(1, 'answer is required.').max(2000),
  subjectId: z.string().trim().min(1, 'subjectId is required.'),
});

export const updateFlashcardSchema = z
  .object({
    question: z.string().trim().min(1).max(2000).optional(),
    answer: z.string().trim().min(1).max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const listRemindersQuerySchema = z.object({
  completed: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const createReminderSchema = z.object({
  title: z.string().trim().min(1, 'Reminder title is required.').max(200),
  reminderTime: z.coerce.date({ invalid_type_error: 'Valid reminderTime is required.' }),
  completed: z.boolean().optional().default(false),
});

export const updateReminderSchema = createReminderSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });
