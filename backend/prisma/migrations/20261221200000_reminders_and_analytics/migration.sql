-- CreateEnum
CREATE TYPE "ReminderType" AS ENUM ('STUDY', 'REVISION', 'EXAM', 'CUSTOM');

-- AlterTable: reminders
ALTER TABLE "reminders"
ADD COLUMN "description" TEXT,
ADD COLUMN "reminderType" "ReminderType" NOT NULL DEFAULT 'CUSTOM',
ADD COLUMN "notified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "subjectId" TEXT;

-- CreateIndex
CREATE INDEX "reminders_subjectId_idx" ON "reminders"("subjectId");

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
