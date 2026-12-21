import { useEffect, useState } from 'react';
import { Clock, Flame, Target, Trophy } from 'lucide-react';
import { StatCard } from '../components/common/StatCard.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { WelcomeBanner } from '../components/dashboard/WelcomeBanner.jsx';
import { QuickActions } from '../components/dashboard/QuickActions.jsx';
import { UpcomingTasksCard } from '../components/dashboard/UpcomingTasksCard.jsx';
import { TodayScheduleCard } from '../components/dashboard/TodayScheduleCard.jsx';
import { SubjectProgressGrid } from '../components/dashboard/SubjectProgressGrid.jsx';
import { QuizPerformanceCard } from '../components/dashboard/QuizPerformanceCard.jsx';
import { fetchAnalyticsOverview } from '../services/productivityService.js';

export const DashboardPage = () => {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    fetchAnalyticsOverview()
      .then((data) => setSummary(data?.summary || null))
      .catch(() => {});
  }, []);

  const syllabusPct = summary?.overallSyllabusCompletionPct ?? 0;
  const totalHours = summary?.totalStudyHours ?? 0;
  const weeklyHours = summary?.weeklyStudyHours ?? 0;
  const streakDays = summary?.currentStreakDays ?? 0;
  const avgQuiz =
    summary && summary.totalQuizzesTaken > 0 ? `${summary.averageQuizScore}%` : '—';

  return (
    <div className="space-y-6">
      <WelcomeBanner todayHours={summary?.todayStudyHours ?? 0} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Target}
          label="Syllabus Mastery"
          value={`${syllabusPct}%`}
          sublabel={
            summary
              ? `${summary.completedTopics} / ${summary.totalTopics} topics completed`
              : 'Loading syllabus progress...'
          }
          tone="mint"
        >
          <ProgressBar value={syllabusPct} color="mint" />
        </StatCard>

        <StatCard
          icon={Clock}
          label="Total Study Hours"
          value={`${totalHours}h`}
          sublabel={`+${weeklyHours}h logged this week`}
          tone="lavender"
        />

        <StatCard
          icon={Flame}
          label="Current Streak"
          value={`${streakDays} day${streakDays === 1 ? '' : 's'}`}
          sublabel="Based on study sessions & completed plans"
          tone="peach"
        />

        <StatCard
          icon={Trophy}
          label="Quiz Average"
          value={avgQuiz}
          sublabel={
            summary?.totalQuizzesTaken > 0
              ? `Across ${summary.totalQuizzesTaken} saved attempt(s)`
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
