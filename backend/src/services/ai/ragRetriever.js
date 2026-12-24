import { Prisma } from '@prisma/client';
import {
  formatVectorLiteral,
  generateEmbedding,
  generateEmbeddingsBatch,
  getEmbeddingConfig,
} from './embeddingClient.js';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for', 'from',
  'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'please', 'tell', 'that',
  'the', 'this', 'to', 'what', 'when', 'where', 'which', 'who', 'why', 'with', 'you',
]);

const RRF_K = 60;
const DEFAULT_MIN_SEMANTIC_SIMILARITY = 0.32;

export const tokenizeForRag = (text = '') => {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
};

export const chunkDocumentText = (rawText, { chunkSize = 700, overlap = 120 } = {}) => {
  const cleaned = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleaned) return [];
  if (cleaned.length <= chunkSize) {
    return [{ chunkIndex: 0, content: cleaned, wordCount: cleaned.split(/\s+/).length }];
  }

  const chunks = [];
  let start = 0;
  let idx = 0;

  while (start < cleaned.length) {
    let end = Math.min(cleaned.length, start + chunkSize);

    if (end < cleaned.length) {
      const slice = cleaned.slice(start, end);
      const breakCandidates = [
        slice.lastIndexOf('\n\n'),
        slice.lastIndexOf('. '),
        slice.lastIndexOf('\n'),
        slice.lastIndexOf(' '),
      ];
      const bestBreak = breakCandidates.find((pos) => pos > chunkSize * 0.45);
      if (bestBreak !== undefined) {
        end = start + bestBreak + 1;
      }
    }

    const piece = cleaned.slice(start, end).trim();
    if (piece.length > 0) {
      chunks.push({
        chunkIndex: idx,
        content: piece,
        wordCount: piece.split(/\s+/).length,
      });
      idx += 1;
    }

    if (end >= cleaned.length) break;
    start = Math.max(start + 1, end - overlap);
  }

  return chunks;
};

/**
 * Persists embedding vectors onto existing study_material_chunks rows in a single
 * batched parameterized SQL statement (no N+1 round-trips inside transactions).
 */
const storeChunkEmbeddings = async (tx, chunkIds, vectors, modelName) => {
  if (!chunkIds.length) return;
  const vectorLiterals = vectors.map((vec) => formatVectorLiteral(vec));
  await tx.$executeRaw`
    UPDATE "study_material_chunks" AS c
    SET "embedding" = v."vec"::vector,
        "embeddingModel" = ${modelName}
    FROM unnest(${chunkIds}::text[], ${vectorLiterals}::text[]) AS v("id", "vec")
    WHERE c."id" = v."id"
  `;
};

/**
 * Indexes a material's chunks and embeddings safely:
 * - Prepares chunks and embeddings BEFORE deleting existing rows.
 * - Executes replacement atomically inside a transaction.
 * - If embedding generation fails, logs a warning and still saves text chunks
 *   so PDF uploads never fail due to transient embedding API issues.
 */
export const indexMaterialChunks = async (prisma, materialId, extractedText) => {
  const chunks = chunkDocumentText(extractedText);
  if (chunks.length === 0) {
    await prisma.studyMaterialChunk.deleteMany({ where: { materialId } });
    return 0;
  }

  const embeddingCfg = getEmbeddingConfig();
  let vectors = null;
  if (embeddingCfg.enabled) {
    try {
      vectors = await generateEmbeddingsBatch(
        chunks.map((c) => c.content),
        { taskType: 'RETRIEVAL_DOCUMENT' },
      );
    } catch (error) {
      console.warn(
        `[RAG] Embedding generation failed during indexing for material ${materialId}; continuing with BM25 text chunks: ${error.message}`,
      );
      vectors = null;
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.studyMaterialChunk.deleteMany({ where: { materialId } });

    const createdRows = await tx.studyMaterialChunk.createManyAndReturn({
      data: chunks.map((c) => ({
        materialId,
        chunkIndex: c.chunkIndex,
        content: c.content,
        wordCount: c.wordCount,
        embeddingModel: vectors ? embeddingCfg.model : null,
      })),
      select: { id: true, chunkIndex: true },
    });

    createdRows.sort((a, b) => a.chunkIndex - b.chunkIndex);
    const createdIds = createdRows.map((row) => row.id);

    if (vectors && vectors.length === createdIds.length) {
      await storeChunkEmbeddings(tx, createdIds, vectors, embeddingCfg.model);
    }
  });

  return chunks.length;
};

export const ensureMaterialsIndexed = async (prisma, userId, { subjectId, materialId } = {}) => {
  const unindexed = await prisma.studyMaterial.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
      ...(materialId ? { id: materialId } : {}),
      extractedText: { not: null },
      chunks: { none: {} },
    },
    select: { id: true, extractedText: true },
  });

  for (const mat of unindexed) {
    if (mat.extractedText && mat.extractedText.trim()) {
      try {
        await indexMaterialChunks(prisma, mat.id, mat.extractedText);
      } catch (error) {
        console.error(
          `[RAG] Failed lazy indexing for material ${mat.id}:`,
          error.message,
        );
      }
    }
  }
};

/**
 * Safely backfills missing embeddings for existing chunks scoped to a user/subject/material.
 * Never throws on embedding API failures so retrieval can degrade gracefully to BM25.
 */
export const ensureChunkEmbeddings = async (
  prisma,
  userId,
  { subjectId, materialId, limit = 25 } = {},
) => {
  const embeddingCfg = getEmbeddingConfig();
  if (!embeddingCfg.enabled) return 0;

  try {
    const subjectFilter = subjectId
      ? Prisma.sql`AND m."subjectId" = ${subjectId}`
      : Prisma.empty;
    const materialFilter = materialId
      ? Prisma.sql`AND m."id" = ${materialId}`
      : Prisma.empty;

    const missing = await prisma.$queryRaw`
      SELECT c."id", c."content"
      FROM "study_material_chunks" c
      JOIN "study_materials" m ON m."id" = c."materialId"
      JOIN "subjects" s ON s."id" = m."subjectId"
      WHERE s."userId" = ${userId}
        AND c."embedding" IS NULL
        ${subjectFilter}
        ${materialFilter}
      ORDER BY c."createdAt" ASC
      LIMIT ${limit}
    `;

    if (!missing || missing.length === 0) return 0;

    const vectors = await generateEmbeddingsBatch(
      missing.map((row) => row.content),
      { taskType: 'RETRIEVAL_DOCUMENT' },
    );

    await prisma.$transaction(async (tx) => {
      await storeChunkEmbeddings(
        tx,
        missing.map((row) => row.id),
        vectors,
        embeddingCfg.model,
      );
    });

    return missing.length;
  } catch (error) {
    console.warn(`[RAG] Lazy embedding backfill skipped: ${error.message}`);
    return 0;
  }
};

/**
 * Global safe backfill for all existing chunks with NULL embeddings (CLI / maintenance use).
 */
export const backfillAllChunkEmbeddings = async (prisma, { batchSize = 50 } = {}) => {
  const embeddingCfg = getEmbeddingConfig();
  if (!embeddingCfg.enabled) {
    throw new Error('Gemini embedding API is not configured.');
  }

  let totalUpdated = 0;

  while (true) {
    const missing = await prisma.$queryRaw`
      SELECT "id", "content"
      FROM "study_material_chunks"
      WHERE "embedding" IS NULL
      ORDER BY "createdAt" ASC
      LIMIT ${batchSize}
    `;

    if (!missing || missing.length === 0) break;

    const vectors = await generateEmbeddingsBatch(
      missing.map((row) => row.content),
      { taskType: 'RETRIEVAL_DOCUMENT' },
    );

    await prisma.$transaction(async (tx) => {
      await storeChunkEmbeddings(
        tx,
        missing.map((row) => row.id),
        vectors,
        embeddingCfg.model,
      );
    });

    totalUpdated += missing.length;
  }

  return totalUpdated;
};

/**
 * Preserved BM25 + exact-phrase lexical scorer over user-owned chunks.
 */
export const scoreChunksWithBm25 = (chunks, query) => {
  const queryTerms = tokenizeForRag(query);
  const uniqueQueryTerms = [...new Set(queryTerms)];
  const lowerQuery = String(query || '').toLowerCase().trim();

  if (uniqueQueryTerms.length === 0 || chunks.length === 0) {
    return [];
  }

  const docCount = chunks.length;
  const avgDocLen =
    chunks.reduce((sum, c) => sum + (c.wordCount || 1), 0) / Math.max(1, docCount);

  const tokenizedDocs = chunks.map((c) => {
    const tokens = tokenizeForRag(c.content);
    const freqMap = new Map();
    for (const tok of tokens) {
      freqMap.set(tok, (freqMap.get(tok) || 0) + 1);
    }
    return {
      chunk: c,
      len: Math.max(1, tokens.length),
      freqMap,
      lowerContent: c.content.toLowerCase(),
    };
  });

  const dfMap = new Map();
  for (const term of uniqueQueryTerms) {
    let df = 0;
    for (const doc of tokenizedDocs) {
      if (doc.freqMap.has(term)) df += 1;
    }
    dfMap.set(term, df);
  }

  const k1 = 1.5;
  const b = 0.75;

  const scored = tokenizedDocs.map((doc) => {
    let bm25 = 0;
    let matchedTerms = 0;

    for (const term of uniqueQueryTerms) {
      const tf = doc.freqMap.get(term) || 0;
      if (tf === 0) continue;
      matchedTerms += 1;
      const df = dfMap.get(term) || 0;
      const idf = Math.log(1 + (docCount - df + 0.5) / (df + 0.5));
      const norm = (tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * doc.len) / avgDocLen));
      bm25 += idf * norm;
    }

    let phraseBonus = 0;
    if (lowerQuery.length >= 6 && doc.lowerContent.includes(lowerQuery)) {
      phraseBonus += 4;
    } else if (matchedTerms >= 2) {
      phraseBonus += matchedTerms * 0.4;
    }

    return {
      chunkId: doc.chunk.id,
      materialId: doc.chunk.material.id,
      fileName: doc.chunk.material.fileName,
      chunkIndex: doc.chunk.chunkIndex,
      content: doc.chunk.content,
      score: Number((bm25 + phraseBonus).toFixed(3)),
    };
  });

  scored.sort((a, bScore) => {
    if (bScore.score !== a.score) return bScore.score - a.score;
    return a.chunkIndex - b.chunkIndex;
  });

  return scored.filter((item) => item.score > 0);
};

/**
 * Semantic vector similarity retrieval via pgvector cosine distance (<=>),
 * strictly scoped to the logged-in user's selected subject or specific material.
 */
export const retrieveSemanticPassages = async (
  prisma,
  userId,
  {
    subjectId,
    materialId,
    queryEmbedding,
    topK = 12,
    minSimilarity = DEFAULT_MIN_SEMANTIC_SIMILARITY,
  } = {},
) => {
  if (!queryEmbedding || (!subjectId && !materialId)) return [];

  const vectorLiteral = formatVectorLiteral(queryEmbedding);
  const subjectFilter = subjectId
    ? Prisma.sql`AND m."subjectId" = ${subjectId}`
    : Prisma.empty;
  const materialFilter = materialId
    ? Prisma.sql`AND m."id" = ${materialId}`
    : Prisma.empty;

  const rows = await prisma.$queryRaw`
    SELECT
      c."id" AS "chunkId",
      m."id" AS "materialId",
      m."fileName" AS "fileName",
      c."chunkIndex" AS "chunkIndex",
      c."content" AS "content",
      (1 - (c."embedding" <=> ${vectorLiteral}::vector))::float8 AS "similarity"
    FROM "study_material_chunks" c
    JOIN "study_materials" m ON m."id" = c."materialId"
    JOIN "subjects" s ON s."id" = m."subjectId"
    WHERE s."userId" = ${userId}
      AND c."embedding" IS NOT NULL
      ${subjectFilter}
      ${materialFilter}
    ORDER BY c."embedding" <=> ${vectorLiteral}::vector ASC, c."chunkIndex" ASC
    LIMIT ${topK}
  `;

  return rows
    .filter((row) => Number(row.similarity) >= minSimilarity)
    .map((row) => ({
      chunkId: row.chunkId,
      materialId: row.materialId,
      fileName: row.fileName,
      chunkIndex: Number(row.chunkIndex),
      content: row.content,
      similarity: Number(Number(row.similarity).toFixed(4)),
    }));
};

/**
 * Combines BM25 keyword results and pgvector semantic results using Reciprocal Rank Fusion (RRF).
 */
export const fuseWithReciprocalRankFusion = (
  bm25Ranked,
  semanticRanked,
  { topK = 5, rrfK = RRF_K } = {},
) => {
  const fusedMap = new Map();

  bm25Ranked.forEach((item, index) => {
    const rank = index + 1;
    const entry = fusedMap.get(item.chunkId) || {
      chunkId: item.chunkId,
      materialId: item.materialId,
      fileName: item.fileName,
      chunkIndex: item.chunkIndex,
      content: item.content,
      bm25Score: 0,
      semanticScore: 0,
      rrfScore: 0,
    };
    entry.bm25Score = item.score;
    entry.rrfScore += 1 / (rrfK + rank);
    fusedMap.set(item.chunkId, entry);
  });

  semanticRanked.forEach((item, index) => {
    const rank = index + 1;
    const entry = fusedMap.get(item.chunkId) || {
      chunkId: item.chunkId,
      materialId: item.materialId,
      fileName: item.fileName,
      chunkIndex: item.chunkIndex,
      content: item.content,
      bm25Score: 0,
      semanticScore: 0,
      rrfScore: 0,
    };
    entry.semanticScore = item.similarity;
    entry.rrfScore += 1 / (rrfK + rank);
    fusedMap.set(item.chunkId, entry);
  });

  return [...fusedMap.values()]
    .sort((a, b) => {
      if (b.rrfScore !== a.rrfScore) return b.rrfScore - a.rrfScore;
      return a.chunkIndex - b.chunkIndex;
    })
    .slice(0, topK)
    .map((item) => ({
      chunkId: item.chunkId,
      materialId: item.materialId,
      fileName: item.fileName,
      chunkIndex: item.chunkIndex,
      content: item.content,
      score: Number(item.rrfScore.toFixed(6)),
      bm25Score: item.bm25Score,
      semanticScore: item.semanticScore,
    }));
};

/**
 * Retrieves the top-K most relevant study material passages using Hybrid Retrieval
 * (BM25 lexical scoring + pgvector cosine similarity combined via Reciprocal Rank Fusion),
 * strictly isolated to the logged-in user's selected subject or specific material.
 */
export const retrieveRelevantPassages = async (
  prisma,
  userId,
  { subjectId, materialId, query, topK = 5 } = {},
) => {
  if (!subjectId && !materialId) {
    return { passages: [], hasIndexedMaterials: false, totalChunksSearched: 0 };
  }

  await ensureMaterialsIndexed(prisma, userId, { subjectId, materialId });
  await ensureChunkEmbeddings(prisma, userId, { subjectId, materialId });

  const chunks = await prisma.studyMaterialChunk.findMany({
    where: {
      material: {
        subject: { userId },
        ...(subjectId ? { subjectId } : {}),
        ...(materialId ? { id: materialId } : {}),
      },
    },
    orderBy: [{ materialId: 'asc' }, { chunkIndex: 'asc' }],
    include: {
      material: {
        select: { id: true, fileName: true, subjectId: true },
      },
    },
  });

  if (chunks.length === 0) {
    return { passages: [], hasIndexedMaterials: false, totalChunksSearched: 0 };
  }

  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) {
    return {
      passages: chunks.slice(0, topK).map((c) => ({
        chunkId: c.id,
        materialId: c.material.id,
        fileName: c.material.fileName,
        chunkIndex: c.chunkIndex,
        content: c.content,
        score: 0,
      })),
      hasIndexedMaterials: true,
      totalChunksSearched: chunks.length,
    };
  }

  const bm25Ranked = scoreChunksWithBm25(chunks, cleanQuery).slice(0, Math.max(topK * 3, 12));

  let semanticRanked = [];
  const embeddingCfg = getEmbeddingConfig();
  if (embeddingCfg.enabled) {
    try {
      const queryEmbedding = await generateEmbedding(cleanQuery, {
        taskType: 'RETRIEVAL_QUERY',
      });
      semanticRanked = await retrieveSemanticPassages(prisma, userId, {
        subjectId,
        materialId,
        queryEmbedding,
        topK: Math.max(topK * 3, 12),
      });
    } catch (error) {
      console.warn(
        `[RAG] Semantic query embedding failed; falling back to BM25 retrieval: ${error.message}`,
      );
      semanticRanked = [];
    }
  }

  const passages =
    semanticRanked.length > 0
      ? fuseWithReciprocalRankFusion(bm25Ranked, semanticRanked, { topK })
      : bm25Ranked.slice(0, topK);

  return {
    passages,
    hasIndexedMaterials: true,
    totalChunksSearched: chunks.length,
    retrievalMode: semanticRanked.length > 0 ? 'hybrid-rrf' : 'bm25-fallback',
  };
};
