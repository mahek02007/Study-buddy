import { z } from 'zod';

export const studyPlanStatusEnum = z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED']);

export const listStudyPlansQuerySchema = z.object({
  status: studyPlanStatusEnum.optional(),
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
});

export const createStudyPlanSchema = z.object({
  date: z.coerce.date({ invalid_type_error: 'Valid date is required.' }),
  plannedDuration: z.coerce
    .number()
    .int()
    .min(5, 'plannedDuration must be at least 5 minutes.')
    .max(1440, 'plannedDuration cannot exceed 1440 minutes.'),
  status: studyPlanStatusEnum.optional().default('PLANNED'),
});

export const updateStudyPlanSchema = createStudyPlanSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const listStudySessionsQuerySchema = z.object({
  subjectId: z.string().trim().min(1).optional(),
});

export const createStudySessionSchema = z
  .object({
    subjectId: z.string().trim().min(1, 'subjectId is required.'),
    startTime: z.coerce.date({ invalid_type_error: 'Valid startTime is required.' }),
    endTime: z.coerce.date().optional().nullable(),
    duration: z.coerce
      .number()
      .int()
      .min(0, 'duration cannot be negative.')
      .max(1440, 'duration cannot exceed 1440 minutes.'),
  })
  .refine((data) => !data.endTime || data.endTime >= data.startTime, {
    message: 'endTime must be greater than or equal to startTime.',
    path: ['endTime'],
  });

export const updateStudySessionSchema = z
  .object({
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional().nullable(),
    duration: z.coerce.number().int().min(0).max(1440).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });
