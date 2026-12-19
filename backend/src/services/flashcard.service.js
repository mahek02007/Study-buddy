import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

export const listFlashcards = async (userId, { subjectId } = {}) => {
  const prisma = requireDb();
  return prisma.flashcard.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
    },
    include: { subject: { select: { id: true, name: true } } },
  });
};

export const getFlashcardById = async (userId, id) => {
  const prisma = requireDb();
  const card = await prisma.flashcard.findFirst({
    where: { id, subject: { userId } },
    include: { subject: { select: { id: true, name: true } } },
  });
  if (!card) {
    throw new ApiError(404, 'Flashcard not found.');
  }
  return card;
};

export const createFlashcard = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.flashcard.create({ data });
};

export const updateFlashcard = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.flashcard.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Flashcard not found.');
  }
  return prisma.flashcard.update({ where: { id }, data });
};

export const deleteFlashcard = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.flashcard.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Flashcard not found.');
  }
  await prisma.flashcard.delete({ where: { id } });
};
