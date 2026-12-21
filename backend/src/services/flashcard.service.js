import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';
import { generateFlashcardsWithAi } from './ai/index.js';

const FLASHCARD_INCLUDE = {
  subject: { select: { id: true, name: true } },
  material: { select: { id: true, fileName: true } },
};

export const listFlashcards = async (userId, { subjectId, status } = {}) => {
  const prisma = requireDb();
  return prisma.flashcard.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: FLASHCARD_INCLUDE,
  });
};

export const getFlashcardById = async (userId, id) => {
  const prisma = requireDb();
  const card = await prisma.flashcard.findFirst({
    where: { id, subject: { userId } },
    include: FLASHCARD_INCLUDE,
  });
  if (!card) {
    throw new ApiError(404, 'Flashcard not found.');
  }
  return card;
};

export const createFlashcard = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.flashcard.create({
    data,
    include: FLASHCARD_INCLUDE,
  });
};

export const generateAndSaveFlashcards = async (user, input) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, input.subjectId, user.id);

  const aiResult = await generateFlashcardsWithAi(user, {
    subjectId: input.subjectId,
    syllabusTopicId: input.syllabusTopicId || undefined,
    materialId: input.materialId || undefined,
    topicTitle: input.topicTitle || undefined,
    cardCount: input.cardCount,
  });

  const batchTime = new Date();
  await prisma.flashcard.createMany({
    data: aiResult.flashcards.map((c) => ({
      question: c.question,
      answer: c.answer,
      hint: c.hint ?? null,
      topicTitle: aiResult.topicTitle,
      status: 'NEW',
      isAiGenerated: true,
      subjectId: input.subjectId,
      materialId: input.materialId || null,
      createdAt: batchTime,
    })),
  });

  const createdCards = await prisma.flashcard.findMany({
    where: {
      subjectId: input.subjectId,
      createdAt: batchTime,
    },
    include: FLASHCARD_INCLUDE,
  });

  return createdCards;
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
  return prisma.flashcard.update({
    where: { id },
    data,
    include: FLASHCARD_INCLUDE,
  });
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
