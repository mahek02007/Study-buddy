import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

export const listSyllabusTopics = async (userId, { subjectId } = {}) => {
  const prisma = requireDb();
  return prisma.syllabusTopic.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
    include: { subject: { select: { id: true, name: true } } },
  });
};

export const getSyllabusTopicById = async (userId, id) => {
  const prisma = requireDb();
  const topic = await prisma.syllabusTopic.findFirst({
    where: { id, subject: { userId } },
    include: { subject: { select: { id: true, name: true } } },
  });

  if (!topic) {
    throw new ApiError(404, 'Syllabus topic not found.');
  }

  return topic;
};

export const createSyllabusTopic = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.syllabusTopic.create({ data });
};

export const updateSyllabusTopic = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.syllabusTopic.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Syllabus topic not found.');
  }

  return prisma.syllabusTopic.update({ where: { id }, data });
};

export const deleteSyllabusTopic = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.syllabusTopic.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Syllabus topic not found.');
  }

  await prisma.syllabusTopic.delete({ where: { id } });
};
