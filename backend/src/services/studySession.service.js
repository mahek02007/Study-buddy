import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

export const listStudySessions = async (userId, { subjectId } = {}) => {
  const prisma = requireDb();
  return prisma.studySession.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: { startTime: 'desc' },
    include: { subject: { select: { id: true, name: true } } },
  });
};

export const getStudySessionById = async (userId, id) => {
  const prisma = requireDb();
  const session = await prisma.studySession.findFirst({
    where: { id, subject: { userId } },
    include: { subject: { select: { id: true, name: true } } },
  });
  if (!session) {
    throw new ApiError(404, 'Study session not found.');
  }
  return session;
};

export const createStudySession = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.studySession.create({ data });
};

export const updateStudySession = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.studySession.findFirst({
    where: { id, subject: { userId } },
    select: { id: true, startTime: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study session not found.');
  }

  const effectiveStart = data.startTime ?? existing.startTime;
  if (data.endTime && data.endTime < effectiveStart) {
    throw new ApiError(400, 'endTime must be greater than or equal to startTime.');
  }

  return prisma.studySession.update({ where: { id }, data });
};

export const deleteStudySession = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.studySession.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study session not found.');
  }
  await prisma.studySession.delete({ where: { id } });
};
