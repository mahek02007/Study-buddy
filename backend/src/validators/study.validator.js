import { z } from 'zod';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;

export const studyPlanStatusEnum = z.enum([
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'SKIPPED',
  'MISSED',
]);

export const topicDifficultyEnum = z.enum(['EASY', 'MEDIUM', 'HARD']);
export const planTaskTypeEnum = z.enum(['STUDY', 'REVISION']);
export const preferredTimeEnum = z.enum(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT', 'CUSTOM']);

const optionalNullableDateString = z.preprocess((value) => {
  if (value === '' || value === undefined || value === null) return null;
  return value;
}, z.string().trim().nullable().optional());

export const listStudyPlansQuerySchema = z.object({
  status: studyPlanStatusEnum.optional(),
  subjectId: z.string().trim().min(1).optional(),
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional(),
});

export const createStudyPlanSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required.').max(200),
  date: z.string().trim().regex(dateStringRegex, 'date must be in YYYY-MM-DD format.'),
  startTime: z.string().trim().regex(timeRegex, 'startTime must be in HH:MM format.').default('09:00'),
  endTime: z.string().trim().regex(timeRegex, 'endTime must be in HH:MM format.').optional(),
  plannedDuration: z.coerce
    .number()
    .int()
    .min(5, 'plannedDuration must be at least 5 minutes.')
    .max(720, 'plannedDuration cannot exceed 720 minutes.'),
  taskType: planTaskTypeEnum.optional().default('STUDY'),
  difficulty: topicDifficultyEnum.optional().default('MEDIUM'),
  priority: z.coerce.number().int().min(1).max(3).optional().default(2),
  status: studyPlanStatusEnum.optional().default('PLANNED'),
  notes: z.string().trim().max(1000).optional().nullable(),
  subjectId: z.string().trim().min(1).optional().nullable(),
  syllabusTopicId: z.string().trim().min(1).optional().nullable(),
});

export const updateStudyPlanSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    date: z.string().trim().regex(dateStringRegex, 'date must be in YYYY-MM-DD format.').optional(),
    startTime: z.string().trim().regex(timeRegex, 'startTime must be in HH:MM format.').optional(),
    endTime: z.string().trim().regex(timeRegex, 'endTime must be in HH:MM format.').optional(),
    plannedDuration: z.coerce.number().int().min(5).max(720).optional(),
    completedDuration: z.coerce.number().int().min(0).max(720).optional(),
    taskType: planTaskTypeEnum.optional(),
    difficulty: topicDifficultyEnum.optional(),
    priority: z.coerce.number().int().min(1).max(3).optional(),
    status: studyPlanStatusEnum.optional(),
    notes: z.string().trim().max(1000).optional().nullable(),
    subjectId: z.string().trim().min(1).optional().nullable(),
    syllabusTopicId: z.string().trim().min(1).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

const generatorTopicItemSchema = z.object({
  subjectId: z.string().trim().min(1).optional().nullable(),
  subjectName: z.string().trim().min(1).max(120).optional(),
  examDate: optionalNullableDateString,
  syllabusTopicId: z.string().trim().min(1).optional().nullable(),
  title: z.string().trim().min(1, 'Each topic needs a title.').max(200),
  difficulty: topicDifficultyEnum.optional().default('MEDIUM'),
  priority: z.coerce.number().int().min(1).max(3).optional().default(2),
  estimatedMinutes: z.coerce.number().int().min(15).max(480).optional(),
});

export const generateTimetableSchema = z.object({
  startDate: z
    .string()
    .trim()
    .regex(dateStringRegex, 'startDate must be in YYYY-MM-DD format.')
    .optional(),
  daysAvailable: z.coerce
    .number()
    .int()
    .min(1, 'daysAvailable must be at least 1.')
    .max(60, 'daysAvailable cannot exceed 60 days.'),
  dailyHours: z.coerce
    .number()
    .min(0.5, 'dailyHours must be at least 0.5 hours.')
    .max(16, 'dailyHours cannot exceed 16 hours.'),
  preferredTime: preferredTimeEnum.optional().default('MORNING'),
  preferredStartTime: z.string().trim().regex(timeRegex).optional(),
  includeRevisions: z.boolean().optional().default(true),
  replaceExistingPlanned: z.boolean().optional().default(false),
  allowPartial: z.boolean().optional().default(false),
  items: z
    .array(generatorTopicItemSchema)
    .min(1, 'Select or add at least one topic to generate a timetable.')
    .max(100),
});

export const reorganizeMissedSchema = z.object({
  referenceDate: z.string().trim().regex(dateStringRegex).optional(),
  currentTime: z.string().trim().regex(timeRegex).optional(),
  daysAvailable: z.coerce.number().int().min(1).max(30).optional().default(7),
  dailyHours: z.coerce.number().min(0.5).max(16).optional().default(4),
  preferredTime: preferredTimeEnum.optional().default('MORNING'),
  preferredStartTime: z.string().trim().regex(timeRegex).optional(),
  taskIds: z.array(z.string().trim().min(1)).optional(),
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
