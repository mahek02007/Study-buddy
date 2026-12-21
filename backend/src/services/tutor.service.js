import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';
import { askTutorWithAi } from './ai/index.js';

const CONVERSATION_SUMMARY_INCLUDE = {
  subject: { select: { id: true, name: true } },
  syllabusTopic: { select: { id: true, chapter: true, title: true } },
  material: { select: { id: true, fileName: true } },
  _count: { select: { messages: true } },
};

const validateContextOwnership = async (
  prisma,
  userId,
  { subjectId, syllabusTopicId, materialId },
) => {
  if (subjectId) {
    await ensureUserOwnsSubject(prisma, subjectId, userId);
  }

  if (syllabusTopicId) {
    const topic = await prisma.syllabusTopic.findFirst({
      where: { id: syllabusTopicId, subject: { userId } },
      select: { id: true, subjectId: true },
    });
    if (!topic) {
      throw new ApiError(404, 'Selected syllabus topic was not found.');
    }
    if (subjectId && topic.subjectId !== subjectId) {
      throw new ApiError(400, 'Selected syllabus topic does not belong to this subject.');
    }
  }

  if (materialId) {
    const material = await prisma.studyMaterial.findFirst({
      where: { id: materialId, subject: { userId } },
      select: { id: true, subjectId: true },
    });
    if (!material) {
      throw new ApiError(404, 'Selected study material was not found.');
    }
    if (subjectId && material.subjectId !== subjectId) {
      throw new ApiError(400, 'Selected study material does not belong to this subject.');
    }
  }
};

export const listConversations = async (userId, { subjectId } = {}) => {
  const prisma = requireDb();
  return prisma.tutorConversation.findMany({
    where: {
      userId,
      ...(subjectId ? { subjectId } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    include: CONVERSATION_SUMMARY_INCLUDE,
  });
};

export const getConversationById = async (userId, id) => {
  const prisma = requireDb();
  const conversation = await prisma.tutorConversation.findFirst({
    where: { id, userId },
    include: {
      ...CONVERSATION_SUMMARY_INCLUDE,
      messages: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!conversation) {
    throw new ApiError(404, 'Tutor conversation not found.');
  }

  return conversation;
};

export const createConversation = async (userId, input) => {
  const prisma = requireDb();
  await validateContextOwnership(prisma, userId, input);

  return prisma.tutorConversation.create({
    data: {
      title: input.title || 'New Study Chat',
      topicTitle: input.topicTitle || null,
      subjectId: input.subjectId || null,
      syllabusTopicId: input.syllabusTopicId || null,
      materialId: input.materialId || null,
      userId,
    },
    include: {
      ...CONVERSATION_SUMMARY_INCLUDE,
      messages: true,
    },
  });
};

export const sendMessageToConversation = async (user, conversationId, input) => {
  const prisma = requireDb();

  const conversation = await prisma.tutorConversation.findFirst({
    where: { id: conversationId, userId: user.id },
    include: {
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });

  if (!conversation) {
    throw new ApiError(404, 'Tutor conversation not found.');
  }

  const effectiveSubjectId =
    input.subjectId !== undefined ? input.subjectId : conversation.subjectId;
  const effectiveTopicId =
    input.syllabusTopicId !== undefined ? input.syllabusTopicId : conversation.syllabusTopicId;
  const effectiveMaterialId =
    input.materialId !== undefined ? input.materialId : conversation.materialId;
  const effectiveTopicTitle =
    input.topicTitle !== undefined ? input.topicTitle : conversation.topicTitle;

  await validateContextOwnership(prisma, user.id, {
    subjectId: effectiveSubjectId,
    syllabusTopicId: effectiveTopicId,
    materialId: effectiveMaterialId,
  });

  // Update conversation context if changed, and auto-title on first question
  const isFirstMessage = conversation.messages.length === 0;
  const autoTitle =
    isFirstMessage && conversation.title === 'New Study Chat'
      ? input.question.slice(0, 64) + (input.question.length > 64 ? '...' : '')
      : conversation.title;

  const historyForLlm = [...conversation.messages]
    .reverse()
    .map((m) => ({
      role: m.role === 'USER' ? 'user' : 'assistant',
      text: m.content,
    }));

  // Call AI Tutor with RAG + conversation history
  const aiReply = await askTutorWithAi(user, {
    subjectId: effectiveSubjectId || undefined,
    syllabusTopicId: effectiveTopicId || undefined,
    materialId: effectiveMaterialId || undefined,
    topicTitle: effectiveTopicTitle || undefined,
    question: input.question,
    strictSourceMode: input.strictSourceMode,
    conversationHistory: historyForLlm,
  });

  const result = await prisma.$transaction(async (tx) => {
    const userMessage = await tx.tutorMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'USER',
        content: input.question,
      },
    });

    const assistantMessage = await tx.tutorMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'ASSISTANT',
        content: aiReply.explanation,
        structured: aiReply,
      },
    });

    const updatedConversation = await tx.tutorConversation.update({
      where: { id: conversation.id },
      data: {
        title: autoTitle,
        subjectId: effectiveSubjectId ?? null,
        syllabusTopicId: effectiveTopicId ?? null,
        materialId: effectiveMaterialId ?? null,
        topicTitle: effectiveTopicTitle ?? null,
      },
      include: CONVERSATION_SUMMARY_INCLUDE,
    });

    return {
      conversation: updatedConversation,
      userMessage,
      assistantMessage,
    };
  });

  return result;
};

export const deleteConversation = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.tutorConversation.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Tutor conversation not found.');
  }
  await prisma.tutorConversation.delete({ where: { id } });
};
