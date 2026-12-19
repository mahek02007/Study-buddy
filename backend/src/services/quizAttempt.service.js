import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsQuiz } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

export const listQuizAttempts = async (userId, { quizId } = {}) => {
  const prisma = requireDb();
  return prisma.quizAttempt.findMany({
    where: {
      quiz: { subject: { userId } },
      ...(quizId ? { quizId } : {}),
    },
    orderBy: { completedAt: 'desc' },
    include: {
      quiz: {
        select: {
          id: true,
          title: true,
          difficulty: true,
          subject: { select: { id: true, name: true } },
        },
      },
    },
  });
};

export const getQuizAttemptById = async (userId, id) => {
  const prisma = requireDb();
  const attempt = await prisma.quizAttempt.findFirst({
    where: { id, quiz: { subject: { userId } } },
    include: { quiz: { select: { id: true, title: true, difficulty: true } } },
  });
  if (!attempt) {
    throw new ApiError(404, 'Quiz attempt not found.');
  }
  return attempt;
};

export const createQuizAttempt = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsQuiz(prisma, data.quizId, userId);
  return prisma.quizAttempt.create({ data });
};

export const deleteQuizAttempt = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.quizAttempt.findFirst({
    where: { id, quiz: { subject: { userId } } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Quiz attempt not found.');
  }
  await prisma.quizAttempt.delete({ where: { id } });
};
