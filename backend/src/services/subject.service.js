import { ApiError } from '../utils/ApiError.js';
import { deleteMaterialFile } from '../utils/fileStorage.js';
import { requireDb } from '../utils/requireDb.js';

const computeSyllabusStats = (topics = []) => {
  const totalTopics = topics.length;
  const completedTopics = topics.filter((t) => t.completionStatus === 'COMPLETED').length;
  const inProgressTopics = topics.filter((t) => t.completionStatus === 'IN_PROGRESS').length;
  const pendingTopics = totalTopics - completedTopics;
  const completionPercentage =
    totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100);

  return {
    totalTopics,
    completedTopics,
    inProgressTopics,
    pendingTopics,
    completionPercentage,
  };
};

export const listSubjects = async (userId) => {
  const prisma = requireDb();
  const subjects = await prisma.subject.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { name: 'asc' }],
    include: {
      syllabusTopics: {
        select: { completionStatus: true },
      },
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

  return subjects.map(({ syllabusTopics, ...subject }) => ({
    ...subject,
    syllabusStats: computeSyllabusStats(syllabusTopics),
  }));
};

export const getSubjectById = async (userId, id) => {
  const prisma = requireDb();
  const subject = await prisma.subject.findFirst({
    where: { id, userId },
    include: {
      syllabusTopics: {
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      },
      studyMaterials: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSize: true,
          extractedText: true,
          createdAt: true,
          subjectId: true,
        },
      },
      quizzes: { orderBy: { title: 'asc' } },
      _count: {
        select: {
          syllabusTopics: true,
          studySessions: true,
          studyMaterials: true,
          flashcards: true,
          quizzes: true,
        },
      },
    },
  });

  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  return {
    ...subject,
    syllabusStats: computeSyllabusStats(subject.syllabusTopics),
  };
};

export const createSubject = async (userId, data) => {
  const prisma = requireDb();
  const subject = await prisma.subject.create({
    data: {
      ...data,
      userId,
    },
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

  return {
    ...subject,
    syllabusStats: computeSyllabusStats([]),
  };
};

export const updateSubject = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.subject.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) {
    throw new ApiError(404, 'Subject not found.');
  }

  const updated = await prisma.subject.update({
    where: { id },
    data,
    include: {
      syllabusTopics: { select: { completionStatus: true } },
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

  const { syllabusTopics, ...rest } = updated;
  return {
    ...rest,
    syllabusStats: computeSyllabusStats(syllabusTopics),
  };
};

export const deleteSubject = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.subject.findFirst({
    where: { id, userId },
    select: {
      id: true,
      studyMaterials: {
        select: { filePath: true },
      },
    },
  });
  if (!existing) {
    throw new ApiError(404, 'Subject not found.');
  }

  await prisma.subject.delete({ where: { id } });

  await Promise.all(existing.studyMaterials.map((mat) => deleteMaterialFile(mat.filePath)));
};
