import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';

export const listStudyMaterials = async (userId, { subjectId } = {}) => {
  const prisma = requireDb();
  return prisma.studyMaterial.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: { fileName: 'asc' },
    include: { subject: { select: { id: true, name: true } } },
  });
};

export const getStudyMaterialById = async (userId, id) => {
  const prisma = requireDb();
  const material = await prisma.studyMaterial.findFirst({
    where: { id, subject: { userId } },
    include: { subject: { select: { id: true, name: true } } },
  });
  if (!material) {
    throw new ApiError(404, 'Study material not found.');
  }
  return material;
};

export const createStudyMaterial = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.studyMaterial.create({ data });
};

export const updateStudyMaterial = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.studyMaterial.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study material not found.');
  }
  return prisma.studyMaterial.update({ where: { id }, data });
};

export const deleteStudyMaterial = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.studyMaterial.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study material not found.');
  }
  await prisma.studyMaterial.delete({ where: { id } });
};
