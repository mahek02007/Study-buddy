-- AlterTable: quizzes
ALTER TABLE "quizzes"
ADD COLUMN "topicTitle" TEXT,
ADD COLUMN "materialId" TEXT,
ADD COLUMN "questionType" "QuestionType" NOT NULL DEFAULT 'MULTIPLE_CHOICE',
ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable: quiz_attempts
ALTER TABLE "quiz_attempts"
ADD COLUMN "percentage" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "results" JSONB;

-- CreateIndex
CREATE INDEX "quizzes_materialId_idx" ON "quizzes"("materialId");

-- AddForeignKey
ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "study_materials"("id") ON DELETE SET NULL ON UPDATE CASCADE;
