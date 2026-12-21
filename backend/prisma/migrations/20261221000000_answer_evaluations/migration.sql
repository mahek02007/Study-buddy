-- CreateTable
CREATE TABLE "answer_evaluations" (
    "id" TEXT NOT NULL,
    "topicTitle" TEXT NOT NULL,
    "questionText" TEXT NOT NULL,
    "referenceAnswer" TEXT,
    "studentAnswer" TEXT NOT NULL,
    "maxMarks" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "estimatedMarks" DOUBLE PRECISION NOT NULL,
    "percentage" INTEGER NOT NULL,
    "usedMarkingScheme" BOOLEAN NOT NULL DEFAULT false,
    "criteriaScores" JSONB NOT NULL,
    "keywordAnalysis" JSONB NOT NULL,
    "strengths" JSONB NOT NULL,
    "missingPoints" JSONB NOT NULL,
    "suggestions" JSONB NOT NULL,
    "overallFeedback" TEXT NOT NULL,
    "improvedSampleAnswer" TEXT NOT NULL,
    "disclaimer" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,
    "subjectId" TEXT,
    "syllabusTopicId" TEXT,

    CONSTRAINT "answer_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "answer_evaluations_userId_createdAt_idx" ON "answer_evaluations"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "answer_evaluations_subjectId_idx" ON "answer_evaluations"("subjectId");

-- AddForeignKey
ALTER TABLE "answer_evaluations" ADD CONSTRAINT "answer_evaluations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer_evaluations" ADD CONSTRAINT "answer_evaluations_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer_evaluations" ADD CONSTRAINT "answer_evaluations_syllabusTopicId_fkey" FOREIGN KEY ("syllabusTopicId") REFERENCES "syllabus_topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
