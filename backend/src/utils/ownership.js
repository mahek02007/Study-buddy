import { ApiError } from './ApiError.js';

export const ensureUserOwnsSubject = async (prisma, subjectId, userId) => {
  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
    select: { id: true, name: true },
  });

  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  return subject;
};

export const ensureUserOwnsQuiz = async (prisma, quizId, userId) => {
  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, subject: { userId } },
    select: { id: true, title: true, subjectId: true },
  });

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  return quiz;
};
