import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

export const listQuizzes = async (userId, { subjectId, difficulty } = {}) => {
  const prisma = requireDb();
  return prisma.quiz.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
      ...(difficulty ? { difficulty } : {}),
    },
    orderBy: { title: 'asc' },
    include: {
      subject: { select: { id: true, name: true } },
      _count: { select: { questions: true, attempts: true } },
    },
  });
};

export const getQuizById = async (userId, id) => {
  const prisma = requireDb();
  const quiz = await prisma.quiz.findFirst({
    where: { id, subject: { userId } },
    include: {
      subject: { select: { id: true, name: true } },
      questions: true,
      attempts: { orderBy: { completedAt: 'desc' } },
    },
  });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }
  return quiz;
};

export const createQuiz = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.quiz.create({ data });
};

export const updateQuiz = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.quiz.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Quiz not found.');
  }
  return prisma.quiz.update({ where: { id }, data });
};

export const deleteQuiz = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.quiz.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Quiz not found.');
  }
  await prisma.quiz.delete({ where: { id } });
};
