import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';
import { generateNotesWithAi } from './ai/index.js';

const NOTE_INCLUDE = {
  subject: { select: { id: true, name: true } },
  syllabusTopic: { select: { id: true, chapter: true, title: true } },
  material: { select: { id: true, fileName: true } },
};

const formatNoteBodyFromAi = (aiData) => {
  const sections = [];
  if (aiData.summary) {
    sections.push(`## Summary\n${aiData.summary}`);
  }
  if (Array.isArray(aiData.keyConcepts) && aiData.keyConcepts.length > 0) {
    const conceptsText = aiData.keyConcepts
      .map((c) => `### ${c.heading}\n${c.points.map((p) => `• ${p}`).join('\n')}`)
      .join('\n\n');
    sections.push(`## Key Concepts\n${conceptsText}`);
  }
  if (Array.isArray(aiData.definitions) && aiData.definitions.length > 0) {
    const defsText = aiData.definitions.map((d) => `• ${d.term}: ${d.definition}`).join('\n');
    sections.push(`## Definitions\n${defsText}`);
  }
  if (Array.isArray(aiData.examples) && aiData.examples.length > 0) {
    sections.push(`## Examples\n${aiData.examples.map((ex) => `• ${ex}`).join('\n')}`);
  }
  if (Array.isArray(aiData.formulasOrRules) && aiData.formulasOrRules.length > 0) {
    sections.push(
      `## Formulas & Rules\n${aiData.formulasOrRules.map((f) => `• ${f}`).join('\n')}`,
    );
  }
  if (Array.isArray(aiData.examTips) && aiData.examTips.length > 0) {
    sections.push(`## Exam Tips\n${aiData.examTips.map((t) => `• ${t}`).join('\n')}`);
  }
  return sections.join('\n\n');
};

export const listNotes = async (userId, { subjectId, search } = {}) => {
  const prisma = requireDb();
  return prisma.note.findMany({
    where: {
      userId,
      ...(subjectId ? { subjectId } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { topicTitle: { contains: search, mode: 'insensitive' } },
              { content: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: 'desc' },
    include: NOTE_INCLUDE,
  });
};

export const getNoteById = async (userId, id) => {
  const prisma = requireDb();
  const note = await prisma.note.findFirst({
    where: { id, userId },
    include: NOTE_INCLUDE,
  });
  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }
  return note;
};

export const createNote = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);

  return prisma.note.create({
    data: {
      ...data,
      userId,
    },
    include: NOTE_INCLUDE,
  });
};

export const generateAndSaveNote = async (user, input) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, input.subjectId, user.id);

  const aiResult = await generateNotesWithAi(user, {
    subjectId: input.subjectId,
    syllabusTopicId: input.syllabusTopicId || undefined,
    materialId: input.materialId || undefined,
    topicTitle: input.topicTitle || undefined,
    style: input.style,
  });

  const formattedContent = formatNoteBodyFromAi(aiResult);

  return prisma.note.create({
    data: {
      title: aiResult.title,
      topicTitle: aiResult.topicTitle,
      summary: aiResult.summary,
      content: formattedContent,
      keyConcepts: aiResult.keyConcepts || [],
      definitions: aiResult.definitions || [],
      examples: aiResult.examples || [],
      formulas: aiResult.formulasOrRules || [],
      isAiGenerated: true,
      userId: user.id,
      subjectId: input.subjectId,
      syllabusTopicId: input.syllabusTopicId || null,
      materialId: input.materialId || null,
    },
    include: NOTE_INCLUDE,
  });
};

export const updateNote = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.note.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Note not found.');
  }

  if (data.subjectId) {
    await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  }

  return prisma.note.update({
    where: { id },
    data,
    include: NOTE_INCLUDE,
  });
};

export const deleteNote = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.note.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Note not found.');
  }
  await prisma.note.delete({ where: { id } });
};
