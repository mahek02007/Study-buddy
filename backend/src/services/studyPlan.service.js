import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';
import {
  addDaysToDateString,
  generateTimetablePlan,
  intervalsOverlap,
  minutesToTime,
  parseTimeToMinutes,
  reorganizeMissedTasks,
  toUtcDateString,
  toUtcMidnightDate,
} from '../utils/studyScheduler.js';

const PLAN_INCLUDE = {
  subject: {
    select: { id: true, name: true, examDate: true },
  },
  syllabusTopic: {
    select: { id: true, title: true, chapter: true, difficulty: true, completionStatus: true },
  },
};

const INACTIVE_SLOT_STATUSES = new Set(['SKIPPED', 'MISSED']);

const buildPlannerSummary = (plans = []) => {
  let totalPlannedMinutes = 0;
  let totalCompletedMinutes = 0;
  const counts = {
    planned: 0,
    inProgress: 0,
    completed: 0,
    missed: 0,
    skipped: 0,
  };
  const byDayMap = new Map();

  for (const plan of plans) {
    if (plan.status !== 'SKIPPED') {
      totalPlannedMinutes += plan.plannedDuration || 0;
    }
    const effectiveCompleted =
      plan.status === 'COMPLETED'
        ? plan.completedDuration > 0
          ? plan.completedDuration
          : plan.plannedDuration
        : plan.completedDuration || 0;
    totalCompletedMinutes += effectiveCompleted;

    if (plan.status === 'PLANNED') counts.planned += 1;
    else if (plan.status === 'IN_PROGRESS') counts.inProgress += 1;
    else if (plan.status === 'COMPLETED') counts.completed += 1;
    else if (plan.status === 'MISSED') counts.missed += 1;
    else if (plan.status === 'SKIPPED') counts.skipped += 1;

    const dateStr = toUtcDateString(plan.date);
    if (!byDayMap.has(dateStr)) {
      byDayMap.set(dateStr, { date: dateStr, plannedMinutes: 0, completedMinutes: 0 });
    }
    const dayEntry = byDayMap.get(dateStr);
    if (plan.status !== 'SKIPPED') {
      dayEntry.plannedMinutes += plan.plannedDuration || 0;
    }
    dayEntry.completedMinutes += effectiveCompleted;
  }

  const completionPercentage =
    totalPlannedMinutes === 0
      ? 0
      : Math.min(100, Math.round((totalCompletedMinutes / totalPlannedMinutes) * 100));

  return {
    totalPlannedMinutes,
    totalCompletedMinutes,
    completionPercentage,
    counts,
    byDay: Array.from(byDayMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
  };
};

const ensureNoOverlapForSlot = async (
  prisma,
  userId,
  dateObj,
  startTime,
  endTime,
  excludePlanId = null,
) => {
  const candidateStart = parseTimeToMinutes(startTime);
  const candidateEnd = parseTimeToMinutes(endTime);
  if (candidateEnd <= candidateStart) {
    throw new ApiError(400, 'endTime must be later than startTime.');
  }

  const sameDayPlans = await prisma.studyPlan.findMany({
    where: {
      userId,
      date: dateObj,
      status: { notIn: ['SKIPPED', 'MISSED'] },
      ...(excludePlanId ? { id: { not: excludePlanId } } : {}),
    },
    select: { id: true, title: true, startTime: true, endTime: true },
  });

  const conflict = sameDayPlans.find((other) =>
    intervalsOverlap(
      candidateStart,
      candidateEnd,
      parseTimeToMinutes(other.startTime),
      parseTimeToMinutes(other.endTime),
    ),
  );

  if (conflict) {
    throw new ApiError(
      409,
      `Time slot (${startTime}–${endTime}) overlaps with "${conflict.title}" (${conflict.startTime}–${conflict.endTime}).`,
    );
  }
};

const validateOwnershipRefs = async (prisma, userId, subjectId, syllabusTopicId) => {
  if (subjectId) {
    await ensureUserOwnsSubject(prisma, subjectId, userId);
  }
  if (syllabusTopicId) {
    const topic = await prisma.syllabusTopic.findFirst({
      where: { id: syllabusTopicId, subject: { userId } },
      select: { id: true, subjectId: true },
    });
    if (!topic) {
      throw new ApiError(404, 'Syllabus topic not found.');
    }
    if (subjectId && topic.subjectId !== subjectId) {
      throw new ApiError(400, 'Syllabus topic does not belong to the selected subject.');
    }
  }
};

export const listStudyPlans = async (userId, { status, subjectId, fromDate, toDate } = {}) => {
  const prisma = requireDb();
  const dateFilter = {};
  if (fromDate) dateFilter.gte = toUtcMidnightDate(fromDate);
  if (toDate) dateFilter.lte = toUtcMidnightDate(toDate);

  const plans = await prisma.studyPlan.findMany({
    where: {
      userId,
      ...(status ? { status } : {}),
      ...(subjectId ? { subjectId } : {}),
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
    },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    include: PLAN_INCLUDE,
  });

  return {
    plans,
    summary: buildPlannerSummary(plans),
  };
};

export const getStudyPlanById = async (userId, id) => {
  const prisma = requireDb();
  const plan = await prisma.studyPlan.findFirst({
    where: { id, userId },
    include: PLAN_INCLUDE,
  });
  if (!plan) {
    throw new ApiError(404, 'Study plan task not found.');
  }
  return plan;
};

export const createStudyPlan = async (userId, data) => {
  const prisma = requireDb();
  await validateOwnershipRefs(prisma, userId, data.subjectId, data.syllabusTopicId);

  const dateObj = toUtcMidnightDate(data.date);
  const startMin = parseTimeToMinutes(data.startTime);
  const computedEndTime = data.endTime || minutesToTime(startMin + data.plannedDuration);
  const computedDuration = data.endTime
    ? parseTimeToMinutes(data.endTime) - startMin
    : data.plannedDuration;

  if (computedDuration < 5) {
    throw new ApiError(400, 'Study session must be at least 5 minutes long.');
  }

  if (!INACTIVE_SLOT_STATUSES.has(data.status)) {
    await ensureNoOverlapForSlot(prisma, userId, dateObj, data.startTime, computedEndTime);
  }

  const isCompleted = data.status === 'COMPLETED';

  return prisma.studyPlan.create({
    data: {
      title: data.title,
      date: dateObj,
      startTime: data.startTime,
      endTime: computedEndTime,
      plannedDuration: computedDuration,
      completedDuration: isCompleted ? computedDuration : 0,
      completedAt: isCompleted ? new Date() : null,
      taskType: data.taskType,
      difficulty: data.difficulty,
      priority: data.priority,
      status: data.status,
      notes: data.notes ?? null,
      subjectId: data.subjectId ?? null,
      syllabusTopicId: data.syllabusTopicId ?? null,
      userId,
    },
    include: PLAN_INCLUDE,
  });
};

export const updateStudyPlan = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.studyPlan.findFirst({
    where: { id, userId },
  });
  if (!existing) {
    throw new ApiError(404, 'Study plan task not found.');
  }

  const nextSubjectId = data.subjectId !== undefined ? data.subjectId : existing.subjectId;
  const nextTopicId =
    data.syllabusTopicId !== undefined ? data.syllabusTopicId : existing.syllabusTopicId;
  await validateOwnershipRefs(prisma, userId, nextSubjectId, nextTopicId);

  const nextDate = data.date ? toUtcMidnightDate(data.date) : existing.date;
  const nextStartTime = data.startTime ?? existing.startTime;
  const nextPlannedDuration = data.plannedDuration ?? existing.plannedDuration;
  let nextEndTime = data.endTime ?? existing.endTime;

  if (data.startTime !== undefined || data.plannedDuration !== undefined) {
    if (data.endTime === undefined) {
      nextEndTime = minutesToTime(parseTimeToMinutes(nextStartTime) + nextPlannedDuration);
    }
  }

  const finalDuration =
    data.endTime !== undefined && data.plannedDuration === undefined
      ? parseTimeToMinutes(nextEndTime) - parseTimeToMinutes(nextStartTime)
      : nextPlannedDuration;

  if (finalDuration < 5) {
    throw new ApiError(400, 'Study session must be at least 5 minutes long.');
  }

  const nextStatus = data.status ?? existing.status;

  if (!INACTIVE_SLOT_STATUSES.has(nextStatus)) {
    await ensureNoOverlapForSlot(prisma, userId, nextDate, nextStartTime, nextEndTime, id);
  }

  let nextCompletedDuration =
    data.completedDuration !== undefined ? data.completedDuration : existing.completedDuration;
  let nextCompletedAt = existing.completedAt;

  if (data.status === 'COMPLETED' && existing.status !== 'COMPLETED') {
    if (data.completedDuration === undefined) nextCompletedDuration = finalDuration;
    nextCompletedAt = new Date();
  } else if (data.status && data.status !== 'COMPLETED' && existing.status === 'COMPLETED') {
    if (data.completedDuration === undefined) nextCompletedDuration = 0;
    nextCompletedAt = null;
  }

  return prisma.studyPlan.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      date: nextDate,
      startTime: nextStartTime,
      endTime: nextEndTime,
      plannedDuration: finalDuration,
      completedDuration: nextCompletedDuration,
      completedAt: nextCompletedAt,
      ...(data.taskType !== undefined ? { taskType: data.taskType } : {}),
      ...(data.difficulty !== undefined ? { difficulty: data.difficulty } : {}),
      ...(data.priority !== undefined ? { priority: data.priority } : {}),
      status: nextStatus,
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.subjectId !== undefined ? { subjectId: data.subjectId } : {}),
      ...(data.syllabusTopicId !== undefined ? { syllabusTopicId: data.syllabusTopicId } : {}),
    },
    include: PLAN_INCLUDE,
  });
};

export const deleteStudyPlan = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.studyPlan.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Study plan task not found.');
  }
  await prisma.studyPlan.delete({ where: { id } });
};

export const generateTimetable = async (userId, input) => {
  const prisma = requireDb();

  const startDateStr = input.startDate || toUtcDateString(new Date());
  const endDateStr = addDaysToDateString(startDateStr, input.daysAvailable - 1);

  // Validate subject & topic ownership and hydrate missing subjectName / examDate
  const subjectIds = [...new Set(input.items.map((i) => i.subjectId).filter(Boolean))];
  const topicIds = [...new Set(input.items.map((i) => i.syllabusTopicId).filter(Boolean))];

  const ownedSubjects =
    subjectIds.length > 0
      ? await prisma.subject.findMany({
          where: { userId, id: { in: subjectIds } },
          select: { id: true, name: true, examDate: true },
        })
      : [];
  const subjectMap = new Map(ownedSubjects.map((s) => [s.id, s]));

  for (const sid of subjectIds) {
    if (!subjectMap.has(sid)) {
      throw new ApiError(404, 'One or more selected subjects were not found.');
    }
  }

  const ownedTopics =
    topicIds.length > 0
      ? await prisma.syllabusTopic.findMany({
          where: { id: { in: topicIds }, subject: { userId } },
          select: { id: true, title: true, subjectId: true, difficulty: true },
        })
      : [];
  const topicMap = new Map(ownedTopics.map((t) => [t.id, t]));

  for (const tid of topicIds) {
    if (!topicMap.has(tid)) {
      throw new ApiError(404, 'One or more selected syllabus topics were not found.');
    }
  }

  const enrichedItems = input.items.map((item) => {
    const subject = item.subjectId ? subjectMap.get(item.subjectId) : null;
    const topic = item.syllabusTopicId ? topicMap.get(item.syllabusTopicId) : null;
    return {
      ...item,
      subjectId: item.subjectId || topic?.subjectId || null,
      subjectName: item.subjectName || subject?.name || null,
      examDate: item.examDate || (subject?.examDate ? toUtcDateString(subject.examDate) : null),
      difficulty: item.difficulty || topic?.difficulty || 'MEDIUM',
    };
  });

  // Load existing scheduled tasks in the date window to prevent overlaps
  const existingInWindow = await prisma.studyPlan.findMany({
    where: {
      userId,
      date: {
        gte: toUtcMidnightDate(startDateStr),
        lte: toUtcMidnightDate(endDateStr),
      },
      ...(input.replaceExistingPlanned ? { status: { not: 'PLANNED' } } : {}),
    },
    select: {
      id: true,
      date: true,
      startTime: true,
      endTime: true,
      plannedDuration: true,
      status: true,
    },
  });

  const planResult = generateTimetablePlan({
    startDate: startDateStr,
    daysAvailable: input.daysAvailable,
    dailyHours: input.dailyHours,
    preferredTime: input.preferredTime,
    preferredStartTime: input.preferredStartTime,
    includeRevisions: input.includeRevisions,
    allowPartial: input.allowPartial,
    items: enrichedItems,
    existingTasks: existingInWindow,
  });

  if (!planResult.generated) {
    return {
      generated: false,
      partial: false,
      createdTasks: [],
      capacityAnalysis: planResult.capacityAnalysis,
    };
  }

  const batchTag = new Date();
  const createdTasks = await prisma.$transaction(
    async (tx) => {
      if (input.replaceExistingPlanned) {
        await tx.studyPlan.deleteMany({
          where: {
            userId,
            status: 'PLANNED',
            date: {
              gte: toUtcMidnightDate(startDateStr),
              lte: toUtcMidnightDate(endDateStr),
            },
          },
        });
      }

      const rowsToInsert = planResult.scheduledTasks.map((block) => ({
        title: block.title,
        date: block.date,
        startTime: block.startTime,
        endTime: block.endTime,
        plannedDuration: block.plannedDuration,
        completedDuration: 0,
        taskType: block.taskType,
        difficulty: block.difficulty,
        priority: block.priority,
        status: 'PLANNED',
        subjectId: block.subjectId,
        syllabusTopicId: block.syllabusTopicId,
        userId,
        createdAt: batchTag,
      }));

      await tx.studyPlan.createMany({ data: rowsToInsert });

      return tx.studyPlan.findMany({
        where: {
          userId,
          createdAt: batchTag,
        },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        include: PLAN_INCLUDE,
      });
    },
    { maxWait: 10000, timeout: 20000 },
  );

  return {
    generated: true,
    partial: planResult.partial,
    createdTasks,
    capacityAnalysis: planResult.capacityAnalysis,
  };
};

export const reorganizeMissed = async (userId, input) => {
  const prisma = requireDb();

  const referenceDateStr = input.referenceDate || toUtcDateString(new Date());
  const currentTimeStr = input.currentTime || '23:59';
  const refDateObj = toUtcMidnightDate(referenceDateStr);
  const horizonEndStr = addDaysToDateString(referenceDateStr, input.daysAvailable - 1);

  // Locate tasks to reschedule:
  // Either explicit taskIds (not completed), or status MISSED, or overdue PLANNED tasks before referenceDate/currentTime
  const allCandidateTasks = await prisma.studyPlan.findMany({
    where: {
      userId,
      status: { notIn: ['COMPLETED', 'SKIPPED'] },
      ...(input.taskIds?.length ? { id: { in: input.taskIds } } : {}),
    },
    include: {
      subject: { select: { id: true, name: true, examDate: true } },
    },
  });

  const tasksToReschedule = input.taskIds?.length
    ? allCandidateTasks
    : allCandidateTasks.filter((t) => {
        if (t.status === 'MISSED') return true;
        const tDateStr = toUtcDateString(t.date);
        if (tDateStr < referenceDateStr) return true;
        if (tDateStr === referenceDateStr && t.endTime < currentTimeStr) return true;
        return false;
      });

  if (tasksToReschedule.length === 0) {
    return {
      reorganizedCount: 0,
      updatedTasks: [],
      unscheduledTasks: [],
      message: 'No missed or overdue pending tasks found to reorganize.',
    };
  }

  const rescheduleIds = new Set(tasksToReschedule.map((t) => t.id));

  const existingUpcomingTasks = await prisma.studyPlan.findMany({
    where: {
      userId,
      id: { notIn: Array.from(rescheduleIds) },
      date: {
        gte: refDateObj,
        lte: toUtcMidnightDate(horizonEndStr),
      },
      status: { notIn: ['SKIPPED', 'MISSED'] },
    },
    select: {
      id: true,
      date: true,
      startTime: true,
      endTime: true,
      plannedDuration: true,
      status: true,
    },
  });

  const { rescheduledUpdates, unscheduledTasks } = reorganizeMissedTasks({
    tasksToReschedule,
    existingUpcomingTasks,
    startDate: referenceDateStr,
    daysAvailable: input.daysAvailable,
    dailyHours: input.dailyHours,
    preferredTime: input.preferredTime,
    preferredStartTime: input.preferredStartTime,
  });

  const updatedTasks = await prisma.$transaction(
    async (tx) => {
      const saved = await Promise.all(
        rescheduledUpdates.map((upd) =>
          tx.studyPlan.update({
            where: { id: upd.id },
            data: {
              date: upd.date,
              startTime: upd.startTime,
              endTime: upd.endTime,
              status: 'PLANNED',
            },
            include: PLAN_INCLUDE,
          }),
        ),
      );

      if (unscheduledTasks.length > 0) {
        await tx.studyPlan.updateMany({
          where: { id: { in: unscheduledTasks.map((m) => m.id) } },
          data: { status: 'MISSED' },
        });
      }

      return saved;
    },
    { maxWait: 10000, timeout: 20000 },
  );

  return {
    reorganizedCount: updatedTasks.length,
    updatedTasks,
    unscheduledTasks,
    message:
      unscheduledTasks.length > 0
        ? `Rescheduled ${updatedTasks.length} session(s). ${unscheduledTasks.length} task(s) could not fit in the next ${input.daysAvailable} days—try increasing daily hours or extending the horizon.`
        : `Successfully reorganized ${updatedTasks.length} missed/overdue session(s) into upcoming free slots.`,
  };
};
