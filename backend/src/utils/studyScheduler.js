const DAY_MS = 24 * 60 * 60 * 1000;

export const PREFERRED_START_MAP = {
  MORNING: '08:30',
  AFTERNOON: '14:00',
  EVENING: '17:30',
  NIGHT: '20:30',
  CUSTOM: '09:00',
};

const DIFFICULTY_DEFAULT_MINUTES = {
  EASY: 45,
  MEDIUM: 60,
  HARD: 90,
};

const REVISION_DURATION_MINUTES = {
  EASY: 20,
  MEDIUM: 25,
  HARD: 30,
};

const DIFFICULTY_SCORE = {
  HARD: 30,
  MEDIUM: 20,
  EASY: 10,
};

const PRIORITY_SCORE = {
  3: 24,
  2: 14,
  1: 6,
};

export const toUtcDateString = (dateInput) => {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const date = new Date(dateInput);
  return date.toISOString().slice(0, 10);
};

export const toUtcMidnightDate = (dateStr) => new Date(`${toUtcDateString(dateStr)}T00:00:00.000Z`);

export const addDaysToDateString = (dateStr, days) => {
  const base = toUtcMidnightDate(dateStr);
  return new Date(base.getTime() + days * DAY_MS).toISOString().slice(0, 10);
};

export const parseTimeToMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
};

export const minutesToTime = (totalMinutes) => {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export const intervalsOverlap = (startA, endA, startB, endB) => startA < endB && startB < endA;

export const resolvePreferredStartMinutes = (preferredTime, preferredStartTime) => {
  if (preferredStartTime) return parseTimeToMinutes(preferredStartTime);
  const mapped = PREFERRED_START_MAP[preferredTime] || PREFERRED_START_MAP.MORNING;
  return parseTimeToMinutes(mapped);
};

const computeUrgencyScore = (item, startDateStr) => {
  let score = (DIFFICULTY_SCORE[item.difficulty] || 20) + (PRIORITY_SCORE[item.priority] || 14);
  if (item.examDate) {
    const examStr = toUtcDateString(item.examDate);
    const daysUntilExam = Math.round(
      (toUtcMidnightDate(examStr).getTime() - toUtcMidnightDate(startDateStr).getTime()) / DAY_MS,
    );
    if (daysUntilExam <= 2) score += 80;
    else if (daysUntilExam <= 5) score += 60;
    else if (daysUntilExam <= 10) score += 40;
    else if (daysUntilExam <= 21) score += 22;
    else score += 10;
  }
  return score;
};

const splitIntoStudyBlocks = (item, startDateStr) => {
  const baseMinutes =
    item.estimatedMinutes ?? DIFFICULTY_DEFAULT_MINUTES[item.difficulty] ?? 60;
  const maxSessionMinutes = 60;
  const blocks = [];
  let remaining = baseMinutes;
  let part = 1;
  const totalParts = Math.ceil(baseMinutes / maxSessionMinutes);

  while (remaining > 0) {
    const duration = remaining > maxSessionMinutes ? maxSessionMinutes : remaining;
    blocks.push({
      key: `${item.syllabusTopicId || item.title}-${part}`,
      title: totalParts > 1 ? `${item.title} (Part ${part}/${totalParts})` : item.title,
      baseTitle: item.title,
      subjectId: item.subjectId || null,
      subjectName: item.subjectName || null,
      syllabusTopicId: item.syllabusTopicId || null,
      examDate: item.examDate ? toUtcDateString(item.examDate) : null,
      difficulty: item.difficulty || 'MEDIUM',
      priority: item.priority || 2,
      plannedDuration: duration,
      taskType: 'STUDY',
      urgencyScore: computeUrgencyScore(item, startDateStr),
    });
    remaining -= duration;
    part += 1;
  }

  return blocks;
};

/**
 * Finds the earliest non-overlapping [startMin, endMin) slot on a given day,
 * preferring preferredStartMin onward, then wrapping to 07:00..preferredStartMin if needed.
 */
export const findNonOverlappingSlot = (occupiedIntervals, preferredStartMin, durationMin) => {
  const sorted = [...occupiedIntervals].sort((a, b) => a.start - b.start);
  const dayLatestEnd = 23 * 60 + 30;
  const dayEarliestStart = 6 * 60 + 30;
  const gap = 10;

  const tryFrom = (initialStart, limitEnd) => {
    let candidate = initialStart;
    while (candidate + durationMin <= limitEnd) {
      const candidateEnd = candidate + durationMin;
      const conflict = sorted.find((iv) => intervalsOverlap(candidate, candidateEnd, iv.start, iv.end));
      if (!conflict) {
        return { start: candidate, end: candidateEnd };
      }
      candidate = conflict.end + gap;
    }
    return null;
  };

  return (
    tryFrom(preferredStartMin, dayLatestEnd) ||
    tryFrom(dayEarliestStart, preferredStartMin + durationMin)
  );
};

export const generateTimetablePlan = ({
  startDate,
  daysAvailable,
  dailyHours,
  preferredTime = 'MORNING',
  preferredStartTime,
  includeRevisions = true,
  allowPartial = false,
  items,
  existingTasks = [],
}) => {
  const startDateStr = toUtcDateString(startDate || new Date());
  const dailyCapacityMinutes = Math.round(dailyHours * 60);
  const preferredStartMin = resolvePreferredStartMinutes(preferredTime, preferredStartTime);

  // Build day slots for [startDateStr, startDateStr + daysAvailable - 1]
  const days = [];
  for (let i = 0; i < daysAvailable; i += 1) {
    const dateStr = addDaysToDateString(startDateStr, i);
    const existingOnDay = existingTasks.filter(
      (t) =>
        toUtcDateString(t.date) === dateStr &&
        t.status !== 'SKIPPED' &&
        t.status !== 'MISSED',
    );
    const usedMinutes = existingOnDay.reduce((sum, t) => sum + (t.plannedDuration || 0), 0);
    const occupied = existingOnDay.map((t) => ({
      start: parseTimeToMinutes(t.startTime || '09:00'),
      end: parseTimeToMinutes(t.endTime || '10:00'),
    }));

    days.push({
      dayIndex: i,
      dateStr,
      remainingMinutes: Math.max(0, dailyCapacityMinutes - usedMinutes),
      occupied,
      assignedCount: 0,
    });
  }

  const totalAvailableMinutes = days.reduce((sum, d) => sum + d.remainingMinutes, 0);

  // Prepare study blocks + optional revision blocks
  const sortedItems = [...items].sort(
    (a, b) => computeUrgencyScore(b, startDateStr) - computeUrgencyScore(a, startDateStr),
  );

  const itemPlans = sortedItems.map((item) => {
    const studyBlocks = splitIntoStudyBlocks(item, startDateStr);
    const revisionMinutes = includeRevisions
      ? REVISION_DURATION_MINUTES[item.difficulty || 'MEDIUM'] || 25
      : 0;
    const revisionBlock = includeRevisions
      ? {
          title: `Revision: ${item.title}`,
          baseTitle: item.title,
          subjectId: item.subjectId || null,
          subjectName: item.subjectName || null,
          syllabusTopicId: item.syllabusTopicId || null,
          examDate: item.examDate ? toUtcDateString(item.examDate) : null,
          difficulty: item.difficulty || 'MEDIUM',
          priority: item.priority || 2,
          plannedDuration: revisionMinutes,
          taskType: 'REVISION',
          urgencyScore: computeUrgencyScore(item, startDateStr),
        }
      : null;

    const totalItemMinutes =
      studyBlocks.reduce((acc, b) => acc + b.plannedDuration, 0) + revisionMinutes;

    return {
      item,
      studyBlocks,
      revisionBlock,
      totalItemMinutes,
    };
  });

  const totalRequiredMinutes = itemPlans.reduce((sum, p) => sum + p.totalItemMinutes, 0);
  const existingUsedTotal = days.length * dailyCapacityMinutes - totalAvailableMinutes;

  // Check if any topic requires a block that exceeds max daily hours itself
  const maxDailyBlockConflict = itemPlans.some((p) =>
    p.studyBlocks.some((b) => b.plannedDuration > dailyCapacityMinutes),
  );

  // Check capacity before exam dates as well
  let examWindowDeficit = null;
  const examItems = itemPlans.filter((p) => p.item.examDate);
  if (examItems.length > 0) {
    const uniqueExamDates = [...new Set(examItems.map((p) => toUtcDateString(p.item.examDate)))].sort();
    for (const examStr of uniqueExamDates) {
      const neededBeforeExam = itemPlans
        .filter((p) => p.item.examDate && toUtcDateString(p.item.examDate) <= examStr)
        .reduce((sum, p) => sum + p.totalItemMinutes, 0);
      const capBeforeExam = days
        .filter((d) => d.dateStr <= examStr)
        .reduce((sum, d) => sum + d.remainingMinutes, 0);

      if (neededBeforeExam > capBeforeExam && examStr <= days[days.length - 1].dateStr) {
        examWindowDeficit = {
          examDate: examStr,
          neededMinutes: neededBeforeExam,
          availableBeforeExamMinutes: capBeforeExam,
        };
        break;
      }
    }
  }

  const isInsufficient =
    totalRequiredMinutes > totalAvailableMinutes ||
    Boolean(examWindowDeficit) ||
    maxDailyBlockConflict;

  // Simulate allocation to see what fits cleanly
  const simulatedDays = days.map((d) => ({
    ...d,
    occupied: d.occupied.map((iv) => ({ ...iv })),
  }));

  const scheduledTasks = [];
  const unscheduledTopics = [];

  for (const plan of itemPlans) {
    // Check if the entire item (its study blocks + revision) can be placed
    const tentativeDays = simulatedDays.map((d) => ({
      ...d,
      occupied: d.occupied.map((iv) => ({ ...iv })),
    }));

    const examDeadline = plan.item.examDate ? toUtcDateString(plan.item.examDate) : null;
    const itemScheduledBlocks = [];
    let lastStudyDayIndex = -1;
    let itemFailed = false;

    for (const block of plan.studyBlocks) {
      // Candidate days: prefer before/on exam date, ordered by fewest tasks so topics distribute evenly
      const eligibleDays = tentativeDays
        .filter((d) => d.remainingMinutes >= block.plannedDuration)
        .filter((d) => (examDeadline && examDeadline >= startDateStr ? d.dateStr <= examDeadline : true))
        .filter((d) => d.dayIndex >= lastStudyDayIndex);

      // Sort eligible days to spread topics cleanly while keeping high-priority items early
      eligibleDays.sort((a, b) => {
        if (a.assignedCount !== b.assignedCount) return a.assignedCount - b.assignedCount;
        return a.dayIndex - b.dayIndex;
      });

      let placed = null;
      for (const day of eligibleDays) {
        const slot = findNonOverlappingSlot(day.occupied, preferredStartMin, block.plannedDuration);
        if (slot) {
          day.remainingMinutes -= block.plannedDuration;
          day.assignedCount += 1;
          day.occupied.push(slot);
          lastStudyDayIndex = day.dayIndex;
          placed = {
            ...block,
            dateStr: day.dateStr,
            date: toUtcMidnightDate(day.dateStr),
            startTime: minutesToTime(slot.start),
            endTime: minutesToTime(slot.end),
          };
          break;
        }
      }

      if (!placed) {
        itemFailed = true;
        break;
      }
      itemScheduledBlocks.push(placed);
    }

    // Place revision session 1–3 days after last study block (and before exam date if possible)
    if (!itemFailed && plan.revisionBlock) {
      const rev = plan.revisionBlock;
      const idealRevMinDay = Math.min(tentativeDays.length - 1, lastStudyDayIndex + 1);
      const revCandidates = tentativeDays
        .filter((d) => d.remainingMinutes >= rev.plannedDuration)
        .filter((d) => (examDeadline && examDeadline >= startDateStr ? d.dateStr <= examDeadline : true))
        .sort((a, b) => {
          const aAfter = a.dayIndex >= idealRevMinDay ? 0 : 1;
          const bAfter = b.dayIndex >= idealRevMinDay ? 0 : 1;
          if (aAfter !== bAfter) return aAfter - bAfter;
          if (a.dayIndex > lastStudyDayIndex && b.dayIndex <= lastStudyDayIndex) return -1;
          if (b.dayIndex > lastStudyDayIndex && a.dayIndex <= lastStudyDayIndex) return 1;
          if (a.assignedCount !== b.assignedCount) return a.assignedCount - b.assignedCount;
          return a.dayIndex - b.dayIndex;
        });

      let revPlaced = null;
      for (const day of revCandidates) {
        const slot = findNonOverlappingSlot(day.occupied, preferredStartMin, rev.plannedDuration);
        if (slot) {
          day.remainingMinutes -= rev.plannedDuration;
          day.assignedCount += 1;
          day.occupied.push(slot);
          revPlaced = {
            ...rev,
            dateStr: day.dateStr,
            date: toUtcMidnightDate(day.dateStr),
            startTime: minutesToTime(slot.start),
            endTime: minutesToTime(slot.end),
          };
          break;
        }
      }

      if (!revPlaced) {
        itemFailed = true;
      } else {
        itemScheduledBlocks.push(revPlaced);
      }
    }

    if (itemFailed) {
      unscheduledTopics.push({
        title: plan.item.title,
        subjectName: plan.item.subjectName || null,
        requiredMinutes: plan.totalItemMinutes,
        examDate: examDeadline,
        reason: examDeadline
          ? `Insufficient capacity before exam date (${examDeadline}).`
          : 'Not enough remaining daily study hours.',
      });
    } else {
      // Commit tentativeDays back to simulatedDays
      for (let i = 0; i < simulatedDays.length; i += 1) {
        simulatedDays[i] = tentativeDays[i];
      }
      scheduledTasks.push(...itemScheduledBlocks);
    }
  }

  const deficitMinutes = Math.max(0, totalRequiredMinutes - totalAvailableMinutes);
  const recommendedDailyHours = Number(
    ((totalRequiredMinutes + existingUsedTotal) / (daysAvailable * 60)).toFixed(1),
  );
  const recommendedDays =
    dailyCapacityMinutes > 0
      ? Math.ceil((totalRequiredMinutes + existingUsedTotal) / dailyCapacityMinutes)
      : daysAvailable;

  const hasShortfall = isInsufficient || unscheduledTopics.length > 0;

  const recommendations = [];
  if (hasShortfall) {
    if (deficitMinutes > 0) {
      recommendations.push(
        `Increase daily study time from ${dailyHours} hrs/day to at least ${recommendedDailyHours} hrs/day.`,
      );
      recommendations.push(
        `Or extend your planning window from ${daysAvailable} days to ${recommendedDays} days.`,
      );
    }
    if (examWindowDeficit) {
      recommendations.push(
        `Exam on ${examWindowDeficit.examDate} requires ${(examWindowDeficit.neededMinutes / 60).toFixed(1)} hrs before the exam, but only ${(examWindowDeficit.availableBeforeExamMinutes / 60).toFixed(1)} hrs are available before that date.`,
      );
    }
    if (includeRevisions) {
      recommendations.push(
        'Alternatively, disable automatic revision sessions or select fewer topics for this cycle.',
      );
    }
  }

  const capacityAnalysis = {
    sufficient: !hasShortfall,
    requiredMinutes: totalRequiredMinutes,
    availableMinutes: totalAvailableMinutes,
    deficitMinutes,
    daysAvailable,
    dailyHours,
    recommendedDailyHours,
    recommendedDays,
    scheduledTopicsCount: sortedItems.length - unscheduledTopics.length,
    totalTopicsCount: sortedItems.length,
    unscheduledTopics,
    recommendations,
    message: hasShortfall
      ? `Available time (${(totalAvailableMinutes / 60).toFixed(1)} hrs) is insufficient to cover all selected topics & revisions (${(totalRequiredMinutes / 60).toFixed(1)} hrs).`
      : 'All selected topics and revision sessions fit comfortably within your available schedule.',
  };

  if (hasShortfall && !allowPartial) {
    return {
      generated: false,
      partial: false,
      scheduledTasks: [],
      capacityAnalysis,
    };
  }

  // Sort final tasks chronologically
  scheduledTasks.sort((a, b) => {
    if (a.dateStr !== b.dateStr) return a.dateStr.localeCompare(b.dateStr);
    return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
  });

  return {
    generated: true,
    partial: hasShortfall,
    scheduledTasks,
    capacityAnalysis,
  };
};

export const reorganizeMissedTasks = ({
  tasksToReschedule,
  existingUpcomingTasks = [],
  startDate,
  daysAvailable = 7,
  dailyHours = 4,
  preferredTime = 'MORNING',
  preferredStartTime,
}) => {
  const startDateStr = toUtcDateString(startDate || new Date());
  const dailyCapacityMinutes = Math.round(dailyHours * 60);
  const preferredStartMin = resolvePreferredStartMinutes(preferredTime, preferredStartTime);

  const days = [];
  for (let i = 0; i < daysAvailable; i += 1) {
    const dateStr = addDaysToDateString(startDateStr, i);
    const onDay = existingUpcomingTasks.filter(
      (t) =>
        toUtcDateString(t.date) === dateStr &&
        t.status !== 'SKIPPED' &&
        t.status !== 'MISSED',
    );
    const used = onDay.reduce((sum, t) => sum + (t.plannedDuration || 0), 0);
    days.push({
      dayIndex: i,
      dateStr,
      remainingMinutes: Math.max(0, dailyCapacityMinutes - used),
      occupied: onDay.map((t) => ({
        start: parseTimeToMinutes(t.startTime || '09:00'),
        end: parseTimeToMinutes(t.endTime || '10:00'),
      })),
      assignedCount: onDay.length,
    });
  }

  const prioritized = [...tasksToReschedule].sort((a, b) => {
    const scoreA = computeUrgencyScore(
      {
        difficulty: a.difficulty,
        priority: a.priority,
        examDate: a.subject?.examDate || null,
      },
      startDateStr,
    );
    const scoreB = computeUrgencyScore(
      {
        difficulty: b.difficulty,
        priority: b.priority,
        examDate: b.subject?.examDate || null,
      },
      startDateStr,
    );
    return scoreB - scoreA;
  });

  const rescheduledUpdates = [];
  const unscheduledTasks = [];

  for (const task of prioritized) {
    const examDeadline = task.subject?.examDate ? toUtcDateString(task.subject.examDate) : null;
    const candidates = [...days]
      .filter((d) => d.remainingMinutes >= task.plannedDuration)
      .filter((d) => (examDeadline && examDeadline >= startDateStr ? d.dateStr <= examDeadline : true))
      .sort((a, b) => {
        if (a.assignedCount !== b.assignedCount) return a.assignedCount - b.assignedCount;
        return a.dayIndex - b.dayIndex;
      });

    let placed = null;
    for (const day of candidates) {
      const slot = findNonOverlappingSlot(day.occupied, preferredStartMin, task.plannedDuration);
      if (slot) {
        day.remainingMinutes -= task.plannedDuration;
        day.assignedCount += 1;
        day.occupied.push(slot);
        placed = {
          id: task.id,
          title: task.title,
          date: toUtcMidnightDate(day.dateStr),
          dateStr: day.dateStr,
          startTime: minutesToTime(slot.start),
          endTime: minutesToTime(slot.end),
          status: 'PLANNED',
        };
        break;
      }
    }

    if (placed) {
      rescheduledUpdates.push(placed);
    } else {
      unscheduledTasks.push({
        id: task.id,
        title: task.title,
        plannedDuration: task.plannedDuration,
      });
    }
  }

  return {
    rescheduledUpdates,
    unscheduledTasks,
  };
};
