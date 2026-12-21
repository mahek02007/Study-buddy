const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for', 'from',
  'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'please', 'tell', 'that',
  'the', 'this', 'to', 'what', 'when', 'where', 'which', 'who', 'why', 'with', 'you',
]);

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

export const indexMaterialChunks = async (prisma, materialId, extractedText) => {
  const chunks = chunkDocumentText(extractedText);
  await prisma.studyMaterialChunk.deleteMany({ where: { materialId } });

  if (chunks.length === 0) return 0;

  await prisma.studyMaterialChunk.createMany({
    data: chunks.map((c) => ({
      materialId,
      chunkIndex: c.chunkIndex,
      content: c.content,
      wordCount: c.wordCount,
    })),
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
      await indexMaterialChunks(prisma, mat.id, mat.extractedText);
    }
  }
};

/**
 * Retrieves the top-K most relevant study material passages using BM25 + exact-phrase scoring,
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

  const queryTerms = tokenizeForRag(query);
  const uniqueQueryTerms = [...new Set(queryTerms)];
  const lowerQuery = String(query || '').toLowerCase().trim();

  if (uniqueQueryTerms.length === 0) {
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

  // Document frequency per query term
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
      const norm = tf * (k1 + 1) / (tf + k1 * (1 - b + (b * doc.len) / avgDocLen));
      bm25 += idf * norm;
    }

    // Bonus for multi-word phrase or exact stem overlap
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
    return a.chunkIndex - bScore.chunkIndex;
  });

  const relevantOnly = scored.filter((item) => item.score > 0).slice(0, topK);

  return {
    passages: relevantOnly,
    hasIndexedMaterials: true,
    totalChunksSearched: chunks.length,
  };
};
