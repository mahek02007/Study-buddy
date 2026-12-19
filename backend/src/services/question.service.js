import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsQuiz } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

export const listQuestions = async (userId, { quizId } = {}) => {
  const prisma = requireDb();
  return prisma.question.findMany({
    where: {
      quiz: { subject: { userId } },
      ...(quizId ? { quizId } : {}),
    },
    include: { quiz: { select: { id: true, title: true } } },
  });
};

export const getQuestionById = async (userId, id) => {
  const prisma = requireDb();
  const question = await prisma.question.findFirst({
    where: { id, quiz: { subject: { userId } } },
    include: { quiz: { select: { id: true, title: true } } },
  });
  if (!question) {
    throw new ApiError(404, 'Question not found.');
  }
  return question;
};

export const createQuestion = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsQuiz(prisma, data.quizId, userId);
  return prisma.question.create({ data });
};

export const updateQuestion = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.question.findFirst({
    where: { id, quiz: { subject: { userId } } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Question not found.');
  }
  return prisma.question.update({ where: { id }, data });
};

export const deleteQuestion = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.question.findFirst({
    where: { id, quiz: { subject: { userId } } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Question not found.');
  }
  await prisma.question.delete({ where: { id } });
};
