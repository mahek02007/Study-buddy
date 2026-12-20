-- CreateEnum
CREATE TYPE "TopicDifficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- CreateEnum
CREATE TYPE "PlanTaskType" AS ENUM ('STUDY', 'REVISION');

-- AlterEnum
ALTER TYPE "StudyPlanStatus" ADD VALUE 'MISSED';

-- AlterTable: syllabus_topics
ALTER TABLE "syllabus_topics"
ADD COLUMN "difficulty" "TopicDifficulty" NOT NULL DEFAULT 'MEDIUM';

-- AlterTable: study_plans
ALTER TABLE "study_plans"
ADD COLUMN "title" TEXT NOT NULL DEFAULT 'Study Session',
ADD COLUMN "startTime" TEXT NOT NULL DEFAULT '09:00',
ADD COLUMN "endTime" TEXT NOT NULL DEFAULT '10:00',
ADD COLUMN "completedDuration" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "taskType" "PlanTaskType" NOT NULL DEFAULT 'STUDY',
ADD COLUMN "difficulty" "TopicDifficulty" NOT NULL DEFAULT 'MEDIUM',
ADD COLUMN "priority" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN "notes" TEXT,
ADD COLUMN "completedAt" TIMESTAMP(3),
ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "subjectId" TEXT,
ADD COLUMN "syllabusTopicId" TEXT;

-- CreateIndex
CREATE INDEX "study_plans_subjectId_idx" ON "study_plans"("subjectId");

-- CreateIndex
CREATE INDEX "study_plans_syllabusTopicId_idx" ON "study_plans"("syllabusTopicId");

-- AddForeignKey
ALTER TABLE "study_plans" ADD CONSTRAINT "study_plans_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_plans" ADD CONSTRAINT "study_plans_syllabusTopicId_fkey" FOREIGN KEY ("syllabusTopicId") REFERENCES "syllabus_topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
