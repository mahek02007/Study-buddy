import { getPrismaClient } from '../../config/db.js';
import { tutorResponseSchema } from './aiSchemas.js';
import { resolveSubjectContext } from './contextLoader.js';
import { callLlmStructured } from './llmClient.js';
import { buildTutorPrompt } from './promptTemplates.js';
import { retrieveRelevantPassages } from './ragRetriever.js';

export const askTutorWithAi = async (user, params) => {
  const context = await resolveSubjectContext(user, {
    subjectId: params.subjectId,
    subjectName: params.subjectName,
    syllabusTopicId: params.syllabusTopicId,
    materialId: params.materialId,
    topicTitle: params.topicTitle,
    sourceText: params.sourceText,
  });

  const educationLevel = params.educationLevel || user.educationLevel || 'COLLEGE';
  const resolvedTopicTitle = params.topicTitle || context.topicTitle || undefined;
  const strictSourceMode = Boolean(params.strictSourceMode);

  // Retrieve relevant passages from uploaded PDFs via RAG
  let ragResult = { passages: [], hasIndexedMaterials: false, totalChunksSearched: 0 };
  const prisma = getPrismaClient();
  if (prisma && (params.subjectId || params.materialId)) {
    const ragQuery = [resolvedTopicTitle, params.question].filter(Boolean).join(' ');
    ragResult = await retrieveRelevantPassages(prisma, user.id, {
      subjectId: params.subjectId,
      materialId: params.materialId,
      query: ragQuery,
      topK: 5,
    });
  }

  // Deterministic guardrail: in strict source mode, if zero matching passages exist,
  // avoid fabricating an answer from general LLM weights and return an honest not-found response.
  if (strictSourceMode && ragResult.passages.length === 0) {
    return {
      explanation: ragResult.hasIndexedMaterials
        ? 'I searched your uploaded study materials, and I could not find information answering this question in the uploaded source. Try rephrasing with keywords from your notes, or switch off "Strict Uploaded Material Only" mode for a general explanation.'
        : 'No uploaded PDF study materials with extractable text were found for this subject/material yet. Upload a PDF in Subjects & Syllabus or disable "Strict Uploaded Material Only" mode.',
      examples: [],
      stepByStepBreakdown: [],
      analogy: null,
      quickCheckQuestion: null,
      followUpSuggestions: [
        'Which topics are covered in my uploaded PDF?',
        'Turn off strict mode and explain this concept generally',
      ],
      notFoundInSource: true,
      groundedInMaterial: false,
      citations: [],
      meta: {
        provider: 'rag-guardrail',
        model: 'deterministic',
        educationLevel,
        subjectName: context.subjectName,
        totalChunksSearched: ragResult.totalChunksSearched,
      },
    };
  }

  const prompt = buildTutorPrompt({
    subjectName: context.subjectName,
    topicTitle: resolvedTopicTitle,
    educationLevel,
    question: params.question,
    conversationHistory: params.conversationHistory,
    retrievedPassages: ragResult.passages,
    hasIndexedMaterials: ragResult.hasIndexedMaterials,
    strictSourceMode,
    sourceText: ragResult.passages.length === 0 ? context.sourceText : undefined,
  });

  const result = await callLlmStructured({
    ...prompt,
    schema: tutorResponseSchema,
    temperature: strictSourceMode ? 0.15 : 0.35,
    maxTokens: 2000,
  });

  // Map validated 1-based passage citations back to exact retrieved chunks (never fabricated)
  const validCitations = [];
  const seenChunks = new Set();
  for (const idx of result.data.citedPassageIndices || []) {
    const passage = ragResult.passages[idx - 1];
    if (passage && !seenChunks.has(passage.chunkId)) {
      seenChunks.add(passage.chunkId);
      validCitations.push({
        materialId: passage.materialId,
        fileName: passage.fileName,
        chunkIndex: passage.chunkIndex,
        excerpt: passage.content.slice(0, 260),
        score: passage.score,
      });
    }
  }

  // If grounded passages were provided and the model didn't mark notFoundInSource,
  // attach top matching citations when model omitted indices.
  if (
    validCitations.length === 0 &&
    !result.data.notFoundInSource &&
    ragResult.passages.length > 0
  ) {
    for (const passage of ragResult.passages.slice(0, 2)) {
      if (passage.score > 0) {
        validCitations.push({
          materialId: passage.materialId,
          fileName: passage.fileName,
          chunkIndex: passage.chunkIndex,
          excerpt: passage.content.slice(0, 260),
          score: passage.score,
        });
      }
    }
  }

  return {
    explanation: result.data.explanation,
    examples: result.data.examples || [],
    stepByStepBreakdown: result.data.stepByStepBreakdown || [],
    analogy: result.data.analogy ?? null,
    quickCheckQuestion: result.data.quickCheckQuestion ?? null,
    followUpSuggestions: result.data.followUpSuggestions || [],
    notFoundInSource: Boolean(result.data.notFoundInSource),
    groundedInMaterial: validCitations.length > 0 && !result.data.notFoundInSource,
    citations: validCitations,
    meta: {
      provider: result.provider,
      model: result.model,
      educationLevel,
      subjectName: context.subjectName,
      totalChunksSearched: ragResult.totalChunksSearched,
    },
  };
};
