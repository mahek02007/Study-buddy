import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

const REMINDER_INCLUDE = {
  subject: { select: { id: true, name: true } },
};

export const listReminders = async (
  userId,
  { completed, reminderType, upcoming } = {},
) => {
  const prisma = requireDb();
  return prisma.reminder.findMany({
    where: {
      userId,
      ...(typeof completed === 'boolean' ? { completed } : {}),
      ...(reminderType ? { reminderType } : {}),
      ...(upcoming ? { completed: false, reminderTime: { gte: new Date() } } : {}),
    },
    orderBy: { reminderTime: 'asc' },
    include: REMINDER_INCLUDE,
  });
};

export const getReminderById = async (userId, id) => {
  const prisma = requireDb();
  const reminder = await prisma.reminder.findFirst({
    where: { id, userId },
    include: REMINDER_INCLUDE,
  });
  if (!reminder) {
    throw new ApiError(404, 'Reminder not found.');
  }
  return reminder;
};

export const createReminder = async (userId, data) => {
  const prisma = requireDb();
  if (data.subjectId) {
    await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  }
  return prisma.reminder.create({
    data: {
      ...data,
      userId,
    },
    include: REMINDER_INCLUDE,
  });
};

export const updateReminder = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.reminder.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Reminder not found.');
  }
  if (data.subjectId) {
    await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  }
  return prisma.reminder.update({
    where: { id },
    data,
    include: REMINDER_INCLUDE,
  });
};

export const deleteReminder = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.reminder.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Reminder not found.');
  }
  await prisma.reminder.delete({ where: { id } });
};
