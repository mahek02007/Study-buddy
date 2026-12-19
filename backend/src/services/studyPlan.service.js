import { ApiError } from '../utils/ApiError.js';
import { requireDb } from '../utils/requireDb.js';

export const listStudyPlans = async (userId, { status, fromDate, toDate } = {}) => {
  const prisma = requireDb();
  const dateFilter = {};
  if (fromDate) dateFilter.gte = new Date(fromDate);
  if (toDate) dateFilter.lte = new Date(toDate);

  return prisma.studyPlan.findMany({
    where: {
      userId,
      ...(status ? { status } : {}),
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
    },
    orderBy: { date: 'asc' },
  });
};

export const getStudyPlanById = async (userId, id) => {
  const prisma = requireDb();
  const plan = await prisma.studyPlan.findFirst({ where: { id, userId } });
  if (!plan) {
    throw new ApiError(404, 'Study plan not found.');
  }
  return plan;
};

export const createStudyPlan = async (userId, data) => {
  const prisma = requireDb();
  return prisma.studyPlan.create({
    data: {
      ...data,
      userId,
    },
  });
};

export const updateStudyPlan = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.studyPlan.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study plan not found.');
  }
  return prisma.studyPlan.update({ where: { id }, data });
};

export const deleteStudyPlan = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.studyPlan.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study plan not found.');
  }
  await prisma.studyPlan.delete({ where: { id } });
};
