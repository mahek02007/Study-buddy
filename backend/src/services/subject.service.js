import { ApiError } from '../utils/ApiError.js';
import { requireDb } from '../utils/requireDb.js';

export const listSubjects = async (userId) => {
  const prisma = requireDb();
  return prisma.subject.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: {
          syllabusTopics: true,
          studySessions: true,
          quizzes: true,
          studyMaterials: true,
          flashcards: true,
        },
      },
    },
  });
};

export const getSubjectById = async (userId, id) => {
  const prisma = requireDb();
  const subject = await prisma.subject.findFirst({
    where: { id, userId },
    include: {
      syllabusTopics: { orderBy: { title: 'asc' } },
      quizzes: { orderBy: { title: 'asc' } },
      _count: {
        select: {
          studySessions: true,
          studyMaterials: true,
          flashcards: true,
        },
      },
    },
  });

  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  return subject;
};

export const createSubject = async (userId, data) => {
  const prisma = requireDb();
  return prisma.subject.create({
    data: {
      ...data,
      userId,
    },
  });
};

export const updateSubject = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.subject.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) {
    throw new ApiError(404, 'Subject not found.');
  }

  return prisma.subject.update({
    where: { id },
    data,
  });
};

export const deleteSubject = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.subject.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) {
    throw new ApiError(404, 'Subject not found.');
  }

  await prisma.subject.delete({ where: { id } });
};
