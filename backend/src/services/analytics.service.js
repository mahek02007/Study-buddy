import { requireDb } from '../utils/requireDb.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const toUtcDateKey = (date) => new Date(date).toISOString().slice(0, 10);

const formatShortDay = (dateStr) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${dateStr}T00:00:00.000Z`));

const calculateStreakDays = (activeDateSet, todayStr) => {
  let streak = 0;
  let cursor = new Date(`${todayStr}T00:00:00.000Z`);

  // If no activity logged today yet, allow streak starting from yesterday
  if (!activeDateSet.has(todayStr)) {
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  while (activeDateSet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  return streak;
};

export const getStudentAnalyticsOverview = async (userId) => {
  const prisma = requireDb();

  const [subjects, studySessions, studyPlans, quizAttempts, evaluations, flashcards] =
    await Promise.all([
      prisma.subject.findMany({
        where: { userId },
        include: {
          syllabusTopics: {
            select: { id: true, title: true, completionStatus: true },
          },
        },
      }),
      prisma.studySession.findMany({
        where: { subject: { userId } },
        orderBy: { startTime: 'asc' },
        include: { subject: { select: { id: true, name: true } } },
      }),
      prisma.studyPlan.findMany({
        where: { userId },
        orderBy: { date: 'asc' },
      }),
      prisma.quizAttempt.findMany({
        where: { quiz: { subject: { userId } } },
        orderBy: { completedAt: 'asc' },
        include: {
          quiz: {
            select: {
              id: true,
              title: true,
              topicTitle: true,
              difficulty: true,
              subject: { select: { id: true, name: true } },
            },
          },
        },
      }),
      prisma.answerEvaluation.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        include: {
          subject: { select: { id: true, name: true } },
        },
      }),
      prisma.flashcard.findMany({
        where: { subject: { userId } },
        select: {
          id: true,
          topicTitle: true,
          status: true,
          subject: { select: { id: true, name: true } },
        },
      }),
    ]);

  const now = new Date();
  const todayStr = toUtcDateKey(now);
  const weekAgoStr = toUtcDateKey(new Date(now.getTime() - 6 * DAY_MS));

  // 1. Total, weekly & today study time from StudySession records
  let totalMinutes = 0;
  let weeklyMinutes = 0;
  let todayMinutes = 0;

  const dailySessionMap = new Map();
  const subjectMinutesMap = new Map();
  const activeDates = new Set();

  for (const sub of subjects) {
    subjectMinutesMap.set(sub.id, {
      subjectId: sub.id,
      name: sub.name,
      minutes: 0,
      sessionsCount: 0,
    });
  }

  for (const session of studySessions) {
    const mins = session.duration || 0;
    const dayKey = toUtcDateKey(session.startTime);
    totalMinutes += mins;
    if (dayKey >= weekAgoStr) weeklyMinutes += mins;
    if (dayKey === todayStr) todayMinutes += mins;
    if (mins > 0) activeDates.add(dayKey);

    if (!dailySessionMap.has(dayKey)) {
      dailySessionMap.set(dayKey, { minutes: 0, sessionsCount: 0 });
    }
    const dayBucket = dailySessionMap.get(dayKey);
    dayBucket.minutes += mins;
    dayBucket.sessionsCount += 1;

    if (session.subject) {
      if (!subjectMinutesMap.has(session.subject.id)) {
        subjectMinutesMap.set(session.subject.id, {
          subjectId: session.subject.id,
          name: session.subject.name,
          minutes: 0,
          sessionsCount: 0,
        });
      }
      const subBucket = subjectMinutesMap.get(session.subject.id);
      subBucket.minutes += mins;
      subBucket.sessionsCount += 1;
    }
  }

  // Also count completed StudyPlan dates toward active streak
  for (const plan of studyPlans) {
    if (plan.status === 'COMPLETED') {
      activeDates.add(toUtcDateKey(plan.date));
    }
  }

  // 2. Last 7 days daily study activity
  const dailyActivity = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dStr = toUtcDateKey(new Date(now.getTime() - i * DAY_MS));
    const bucket = dailySessionMap.get(dStr) || { minutes: 0, sessionsCount: 0 };
    dailyActivity.push({
      date: dStr,
      label: formatShortDay(dStr).split(',')[0],
      fullDate: formatShortDay(dStr),
      hours: Number((bucket.minutes / 60).toFixed(2)),
      minutes: bucket.minutes,
      sessionsCount: bucket.sessionsCount,
    });
  }

  // 3. Last 4 weeks study activity
  const weeklyActivity = [];
  for (let w = 3; w >= 0; w -= 1) {
    const endOffset = w * 7;
    const startOffset = endOffset + 6;
    const startKey = toUtcDateKey(new Date(now.getTime() - startOffset * DAY_MS));
    const endKey = toUtcDateKey(new Date(now.getTime() - endOffset * DAY_MS));

    let weekMins = 0;
    let weekSessions = 0;
    for (const [dKey, bucket] of dailySessionMap.entries()) {
      if (dKey >= startKey && dKey <= endKey) {
        weekMins += bucket.minutes;
        weekSessions += bucket.sessionsCount;
      }
    }

    weeklyActivity.push({
      label: w === 0 ? 'This Week' : `${w}w Ago`,
      range: `${startKey.slice(5)} – ${endKey.slice(5)}`,
      hours: Number((weekMins / 60).toFixed(2)),
      minutes: weekMins,
      sessionsCount: weekSessions,
    });
  }

  // 4. Subject-wise study time
  const subjectStudyTime = Array.from(subjectMinutesMap.values())
    .map((item) => ({
      ...item,
      hours: Number((item.minutes / 60).toFixed(2)),
    }))
    .sort((a, b) => b.minutes - a.minutes);

  // 5. Syllabus completion percentage (overall + per subject)
  let totalTopics = 0;
  let completedTopics = 0;
  const syllabusBreakdown = subjects.map((sub) => {
    const subTotal = sub.syllabusTopics.length;
    const subCompleted = sub.syllabusTopics.filter((t) => t.completionStatus === 'COMPLETED').length;
    totalTopics += subTotal;
    completedTopics += subCompleted;
    return {
      subjectId: sub.id,
      name: sub.name,
      totalTopics: subTotal,
      completedTopics: subCompleted,
      completionPercentage: subTotal === 0 ? 0 : Math.round((subCompleted / subTotal) * 100),
    };
  });

  const overallSyllabusCompletionPct =
    totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100);

  // 6. Quiz score history
  const quizHistory = quizAttempts.map((a) => ({
    id: a.id,
    title: a.quiz?.title || 'Quiz',
    topicTitle: a.quiz?.topicTitle || a.quiz?.title || 'General',
    subjectName: a.quiz?.subject?.name || 'Subject',
    difficulty: a.quiz?.difficulty || 'MEDIUM',
    score: a.score,
    totalQuestions: a.totalQuestions,
    percentage: a.percentage ?? 0,
    completedAt: a.completedAt,
    dateLabel: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
      new Date(a.completedAt),
    ),
  }));

  const averageQuizScore =
    quizHistory.length > 0
      ? Math.round(quizHistory.reduce((s, q) => s + q.percentage, 0) / quizHistory.length)
      : 0;

  // 7. Strong & Weak topics aggregated from Quizzes, Answer Evaluations, and Flashcards
  const topicPerfMap = new Map();
  const addTopicSignal = (topicName, subjectName, scorePct, source) => {
    const cleanTopic = (topicName || subjectName || 'General').trim();
    const key = `${subjectName || 'General'}::${cleanTopic.toLowerCase()}`;
    if (!topicPerfMap.has(key)) {
      topicPerfMap.set(key, {
        topic: cleanTopic,
        subjectName: subjectName || 'General',
        scores: [],
        sources: new Set(),
      });
    }
    const entry = topicPerfMap.get(key);
    entry.scores.push(scorePct);
    entry.sources.add(source);
  };

  for (const q of quizHistory) {
    addTopicSignal(q.topicTitle, q.subjectName, q.percentage, 'Quiz');
  }
  for (const ev of evaluations) {
    addTopicSignal(ev.topicTitle, ev.subject?.name, ev.percentage, 'Evaluation');
  }
  for (const fc of flashcards) {
    if (fc.status === 'KNOWN') {
      addTopicSignal(fc.topicTitle || fc.subject?.name, fc.subject?.name, 90, 'Flashcard');
    } else if (fc.status === 'NEEDS_REVISION') {
      addTopicSignal(fc.topicTitle || fc.subject?.name, fc.subject?.name, 40, 'Flashcard');
    }
  }

  const topicAverages = Array.from(topicPerfMap.values()).map((t) => ({
    topic: t.topic,
    subjectName: t.subjectName,
    averageScore: Math.round(t.scores.reduce((s, x) => s + x, 0) / t.scores.length),
    assessmentsCount: t.scores.length,
    sources: Array.from(t.sources),
  }));

  const strongTopics = topicAverages
    .filter((t) => t.averageScore >= 75)
    .sort((a, b) => b.averageScore - a.averageScore)
    .slice(0, 6);

  const weakTopics = topicAverages
    .filter((t) => t.averageScore < 75)
    .sort((a, b) => a.averageScore - b.averageScore)
    .slice(0, 6);

  // 8. Planned vs Completed StudyPlan sessions (last 7 days + overall totals)
  let plannedSessionsCount = 0;
  let completedSessionsCount = 0;
  let missedSessionsCount = 0;
  let plannedMinutes = 0;
  let completedPlanMinutes = 0;

  const planByDayMap = new Map();
  for (const plan of studyPlans) {
    if (plan.status !== 'SKIPPED') {
      plannedSessionsCount += 1;
      plannedMinutes += plan.plannedDuration || 0;
    }
    if (plan.status === 'COMPLETED') {
      completedSessionsCount += 1;
      completedPlanMinutes +=
        plan.completedDuration > 0 ? plan.completedDuration : plan.plannedDuration || 0;
    } else if (plan.status === 'MISSED') {
      missedSessionsCount += 1;
    }

    const dKey = toUtcDateKey(plan.date);
    if (!planByDayMap.has(dKey)) {
      planByDayMap.set(dKey, { planned: 0, completed: 0, plannedMinutes: 0, completedMinutes: 0 });
    }
    const bucket = planByDayMap.get(dKey);
    if (plan.status !== 'SKIPPED') {
      bucket.planned += 1;
      bucket.plannedMinutes += plan.plannedDuration || 0;
    }
    if (plan.status === 'COMPLETED') {
      bucket.completed += 1;
      bucket.completedMinutes +=
        plan.completedDuration > 0 ? plan.completedDuration : plan.plannedDuration || 0;
    }
  }

  const plannedVsCompletedDaily = Array.from(planByDayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([dateStr, val]) => ({
      date: dateStr,
      label: formatShortDay(dateStr).split(',')[0],
      ...val,
      plannedHours: Number((val.plannedMinutes / 60).toFixed(2)),
      completedHours: Number((val.completedMinutes / 60).toFixed(2)),
    }));

  return {
    summary: {
      totalStudyHours: Number((totalMinutes / 60).toFixed(2)),
      totalStudyMinutes: totalMinutes,
      weeklyStudyHours: Number((weeklyMinutes / 60).toFixed(2)),
      todayStudyHours: Number((todayMinutes / 60).toFixed(2)),
      currentStreakDays: calculateStreakDays(activeDates, todayStr),
      averageQuizScore,
      totalQuizzesTaken: quizHistory.length,
      overallSyllabusCompletionPct,
      completedTopics,
      totalTopics,
      plannedSessionsCount,
      completedSessionsCount,
      missedSessionsCount,
      plannedMinutes,
      completedPlanMinutes,
    },
    dailyActivity,
    weeklyActivity,
    subjectStudyTime,
    quizHistory,
    syllabusBreakdown,
    strongTopics,
    weakTopics,
    plannedVsCompletedDaily,
  };
};
