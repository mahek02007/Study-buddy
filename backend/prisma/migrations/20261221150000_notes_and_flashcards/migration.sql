-- CreateEnum
CREATE TYPE "FlashcardStatus" AS ENUM ('NEW', 'NEEDS_REVISION', 'KNOWN');

-- AlterTable: flashcards
ALTER TABLE "flashcards"
ADD COLUMN "hint" TEXT,
ADD COLUMN "topicTitle" TEXT,
ADD COLUMN "status" "FlashcardStatus" NOT NULL DEFAULT 'NEW',
ADD COLUMN "isAiGenerated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "materialId" TEXT;

-- CreateTable: notes
CREATE TABLE "notes" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "topicTitle" TEXT,
    "summary" TEXT,
    "content" TEXT NOT NULL,
    "keyConcepts" JSONB,
    "definitions" JSONB,
    "examples" JSONB,
    "formulas" JSONB,
    "isAiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "syllabusTopicId" TEXT,
    "materialId" TEXT,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "flashcards_subjectId_status_idx" ON "flashcards"("subjectId", "status");

-- CreateIndex
CREATE INDEX "flashcards_materialId_idx" ON "flashcards"("materialId");

-- CreateIndex
CREATE INDEX "notes_userId_updatedAt_idx" ON "notes"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "notes_subjectId_idx" ON "notes"("subjectId");

-- CreateIndex
CREATE INDEX "notes_materialId_idx" ON "notes"("materialId");

-- AddForeignKey
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "study_materials"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_syllabusTopicId_fkey" FOREIGN KEY ("syllabusTopicId") REFERENCES "syllabus_topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "study_materials"("id") ON DELETE SET NULL ON UPDATE CASCADE;
