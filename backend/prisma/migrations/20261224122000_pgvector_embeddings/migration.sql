-- Enable pgvector extension for semantic similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding vector(768) and embeddingModel metadata to study_material_chunks
ALTER TABLE "study_material_chunks"
  ADD COLUMN IF NOT EXISTS "embedding" vector(768),
  ADD COLUMN IF NOT EXISTS "embeddingModel" TEXT;

-- Create HNSW index for fast cosine distance (<=>) retrieval
CREATE INDEX IF NOT EXISTS "study_material_chunks_embedding_hnsw_idx"
  ON "study_material_chunks" USING hnsw ("embedding" vector_cosine_ops);
