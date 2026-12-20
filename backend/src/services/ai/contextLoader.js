import { getPrismaClient } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

export const resolveSubjectContext = async (
  user,
  { subjectId, subjectName, syllabusTopicId, materialId, topicTitle, sourceText } = {},
) => {
  const prisma = getPrismaClient();
  let resolvedSubjectName = subjectName || null;
  let resolvedTopicTitle = topicTitle || null;
  let resolvedSourceText = sourceText || '';
  let resolvedMaterialName = null;

  if (subjectId) {
    if (!prisma) {
      throw new ApiError(503, 'Database is not configured.');
    }

    const subject = await prisma.subject.findFirst({
      where: { id: subjectId, userId: user.id },
      select: {
        id: true,
        name: true,
        description: true,
        syllabusTopics: {
          orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
          take: 20,
          select: { id: true, chapter: true, title: true, description: true },
        },
        studyMaterials: {
          where: { extractedText: { not: null } },
          orderBy: { createdAt: 'desc' },
          take: 3,
          select: { id: true, fileName: true, extractedText: true },
        },
      },
    });

    if (!subject) {
      throw new ApiError(404, 'Subject not found.');
    }

    resolvedSubjectName = resolvedSubjectName || subject.name;

    // If a specific syllabus topic was chosen, validate it belongs to this subject
    if (syllabusTopicId) {
      const topic = await prisma.syllabusTopic.findFirst({
        where: { id: syllabusTopicId, subjectId: subject.id },
        select: { id: true, chapter: true, title: true, description: true },
      });
      if (!topic) {
        throw new ApiError(404, 'Selected syllabus topic was not found in this subject.');
      }
      const topicLabel = topic.chapter ? `${topic.chapter}: ${topic.title}` : topic.title;
      resolvedTopicTitle = resolvedTopicTitle || topicLabel;
      if (topic.description && !resolvedSourceText) {
        resolvedSourceText = `Syllabus Topic: ${topicLabel}\nDetails: ${topic.description}`;
      }
    }

    // If a specific uploaded PDF material was chosen, ground specifically on that PDF
    if (materialId) {
      const material = await prisma.studyMaterial.findFirst({
        where: { id: materialId, subjectId: subject.id },
        select: { id: true, fileName: true, extractedText: true },
      });
      if (!material) {
        throw new ApiError(404, 'Selected study material was not found in this subject.');
      }
      if (!material.extractedText || !material.extractedText.trim()) {
        throw new ApiError(
          400,
          `The PDF "${material.fileName}" has no extractable text layer to generate questions from.`,
        );
      }
      resolvedMaterialName = material.fileName;
      resolvedTopicTitle = resolvedTopicTitle || material.fileName.replace(/\.pdf$/i, '');
      resolvedSourceText = `[Uploaded Study Material: ${material.fileName}]\n${material.extractedText}`.slice(
        0,
        9000,
      );
    } else if (!resolvedSourceText) {
      // Otherwise combine subject syllabus topics + recent PDF text
      const chunks = [];
      if (subject.description) {
        chunks.push(`Subject Overview: ${subject.description}`);
      }
      if (subject.syllabusTopics.length > 0) {
        chunks.push(
          `Syllabus Topics:\n${subject.syllabusTopics
            .map((t) => `- ${t.chapter ? `[${t.chapter}] ` : ''}${t.title}${t.description ? `: ${t.description}` : ''}`)
            .join('\n')}`,
        );
      }
      if (subject.studyMaterials.length > 0) {
        chunks.push(
          subject.studyMaterials
            .map((m) => `[Uploaded PDF: ${m.fileName}]\n${m.extractedText}`)
            .join('\n\n'),
        );
      }
      resolvedSourceText = chunks.join('\n\n').slice(0, 9000);
    }
  }

  return {
    subjectName: resolvedSubjectName,
    topicTitle: resolvedTopicTitle,
    materialName: resolvedMaterialName,
    sourceText: resolvedSourceText || undefined,
  };
};
