import { ApiError } from '../utils/ApiError.js';
import { requireDb } from '../utils/requireDb.js';

export const listReminders = async (userId, { completed } = {}) => {
  const prisma = requireDb();
  return prisma.reminder.findMany({
    where: {
      userId,
      ...(typeof completed === 'boolean' ? { completed } : {}),
    },
    orderBy: { reminderTime: 'asc' },
  });
};

export const getReminderById = async (userId, id) => {
  const prisma = requireDb();
  const reminder = await prisma.reminder.findFirst({ where: { id, userId } });
  if (!reminder) {
    throw new ApiError(404, 'Reminder not found.');
  }
  return reminder;
};

export const createReminder = async (userId, data) => {
  const prisma = requireDb();
  return prisma.reminder.create({
    data: {
      ...data,
      userId,
    },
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
  return prisma.reminder.update({ where: { id }, data });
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
