import { useEffect, useState } from 'react';
import { Clock, Flame, Target, Trophy } from 'lucide-react';
import { StatCard } from '../components/common/StatCard.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { SampleDataNotice } from '../components/common/SampleDataNotice.jsx';
import { WelcomeBanner } from '../components/dashboard/WelcomeBanner.jsx';
import { QuickActions } from '../components/dashboard/QuickActions.jsx';
import { UpcomingTasksCard } from '../components/dashboard/UpcomingTasksCard.jsx';
import { TodayScheduleCard } from '../components/dashboard/TodayScheduleCard.jsx';
import { SubjectProgressGrid } from '../components/dashboard/SubjectProgressGrid.jsx';
import { QuizPerformanceCard } from '../components/dashboard/QuizPerformanceCard.jsx';
import { fetchQuizAttempts } from '../services/quizService.js';
import { SAMPLE_STUDENT } from '../data/sampleData.js';

export const DashboardPage = () => {
  const [attempts, setAttempts] = useState([]);

  useEffect(() => {
    fetchQuizAttempts()
      .then(setAttempts)
      .catch(() => {});
  }, []);

  const goalPct = Math.round(
    (SAMPLE_STUDENT.completedGoalHours / SAMPLE_STUDENT.dailyGoalHours) * 100,
  );

  const avgQuiz =
    attempts.length > 0
      ? `${Math.round(attempts.reduce((acc, a) => acc + (a.percentage ?? 0), 0) / attempts.length)}%`
      : '—';

  return (
    <div className="space-y-6">
      <SampleDataNotice text="Subjects, syllabus, planner tasks, and quizzes are live with PostgreSQL. Study streak & focus hour counters remain preview metrics until session logging is wired." />
      <WelcomeBanner />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Target}
          label="Daily Study Goal"
          value={`${goalPct}%`}
          sublabel={`${SAMPLE_STUDENT.completedGoalHours} / ${SAMPLE_STUDENT.dailyGoalHours} hrs today`}
          tone="mint"
        >
          <ProgressBar value={goalPct} color="mint" />
        </StatCard>
        <StatCard
          icon={Clock}
          label="Total Study Hours"
          value={`${SAMPLE_STUDENT.totalStudyHours}h`}
          sublabel={`+${SAMPLE_STUDENT.weeklyStudyHours} hrs this week`}
          tone="lavender"
        />
        <StatCard
          icon={Flame}
          label="Current Streak"
          value={`${SAMPLE_STUDENT.currentStreakDays} days`}
          sublabel={`Best streak: ${SAMPLE_STUDENT.bestStreakDays} days`}
          tone="peach"
        />
        <StatCard
          icon={Trophy}
          label="Quiz Average"
          value={avgQuiz}
          sublabel={
            attempts.length > 0
              ? `Across ${attempts.length} saved attempt(s)`
              : 'Complete a quiz to track'
          }
          tone="cream"
        />
      </div>
      <QuickActions />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <UpcomingTasksCard />
        </div>
        <div className="lg:col-span-5">
          <TodayScheduleCard />
        </div>
      </div>
      <SubjectProgressGrid />
      <QuizPerformanceCard />
    </div>
  );
};
