import { ApiError } from '../utils/ApiError.js';
import {
  deleteMaterialFile,
  resolveSafeMaterialPath,
  sanitizeDisplayFileName,
  saveMaterialBuffer,
} from '../utils/fileStorage.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { extractPdfText } from '../utils/pdfExtractor.js';
import { requireDb } from '../utils/requireDb.js';
import { indexMaterialChunks } from './ai/ragRetriever.js';

const MATERIAL_SELECT = {
  id: true,
  fileName: true,
  fileType: true,
  fileSize: true,
  extractedText: true,
  createdAt: true,
  subjectId: true,
  subject: { select: { id: true, name: true } },
};

export const listStudyMaterials = async (userId, { subjectId } = {}) => {
  const prisma = requireDb();
  return prisma.studyMaterial.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    select: MATERIAL_SELECT,
  });
};

export const getStudyMaterialById = async (userId, id) => {
  const prisma = requireDb();
  const material = await prisma.studyMaterial.findFirst({
    where: { id, subject: { userId } },
    select: MATERIAL_SELECT,
  });
  if (!material) {
    throw new ApiError(404, 'Study material not found.');
  }
  return material;
};

export const getStudyMaterialDownloadInfo = async (userId, id) => {
  const prisma = requireDb();
  const material = await prisma.studyMaterial.findFirst({
    where: { id, subject: { userId } },
    select: {
      id: true,
      fileName: true,
      fileType: true,
      filePath: true,
    },
  });
  if (!material) {
    throw new ApiError(404, 'Study material not found.');
  }

  return {
    ...material,
    absolutePath: resolveSafeMaterialPath(material.filePath),
  };
};

export const createStudyMaterial = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.studyMaterial.create({
    data,
    select: MATERIAL_SELECT,
  });
};

export const uploadPdfMaterial = async (userId, subjectId, file) => {
  if (!subjectId || typeof subjectId !== 'string' || !subjectId.trim()) {
    throw new ApiError(400, 'subjectId is required.');
  }
  if (!file) {
    throw new ApiError(400, 'Please select a PDF file to upload.');
  }

  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, subjectId.trim(), userId);

  // Extract PDF text & validate genuine PDF header before writing to disk.
  const { text, pageCount } = await extractPdfText(file.buffer);
  const safeFileName = sanitizeDisplayFileName(file.originalname);
  const storedRelativePath = await saveMaterialBuffer(userId, file.buffer);

  try {
    const material = await prisma.studyMaterial.create({
      data: {
        fileName: safeFileName,
        fileType: 'application/pdf',
        filePath: storedRelativePath,
        fileSize: file.size,
        extractedText: text || null,
        subjectId: subjectId.trim(),
      },
      select: MATERIAL_SELECT,
    });

    const chunkCount = text ? await indexMaterialChunks(prisma, material.id, text) : 0;

    return {
      ...material,
      pageCount,
      chunkCount,
    };
  } catch (error) {
    await deleteMaterialFile(storedRelativePath);
    throw error;
  }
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
  return prisma.studyMaterial.update({
    where: { id },
    data,
    select: MATERIAL_SELECT,
  });
};

export const deleteStudyMaterial = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.studyMaterial.findFirst({
    where: { id, subject: { userId } },
    select: { id: true, filePath: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study material not found.');
  }
  await prisma.studyMaterial.delete({ where: { id } });
  await deleteMaterialFile(existing.filePath);
};
