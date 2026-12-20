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
import { SAMPLE_STUDENT, SAMPLE_QUIZ_PERFORMANCE } from '../data/sampleData.js';

export const DashboardPage = () => {
  const goalPct = Math.round((SAMPLE_STUDENT.completedGoalHours / SAMPLE_STUDENT.dailyGoalHours) * 100);
  const avgQuiz = Math.round(SAMPLE_QUIZ_PERFORMANCE.reduce((acc, q) => acc + q.score, 0) / SAMPLE_QUIZ_PERFORMANCE.length);
  return (
    <div className="space-y-6">
      <SampleDataNotice text="Your account authentication is live with PostgreSQL. Study metrics, tasks, and quiz charts below use temporary sample data until connected." />
      <WelcomeBanner />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Target} label="Daily Study Goal" value={`${goalPct}%`} sublabel={`${SAMPLE_STUDENT.completedGoalHours} / ${SAMPLE_STUDENT.dailyGoalHours} hrs today`} tone="mint"><ProgressBar value={goalPct} color="mint" /></StatCard>
        <StatCard icon={Clock} label="Total Study Hours" value={`${SAMPLE_STUDENT.totalStudyHours}h`} sublabel={`+${SAMPLE_STUDENT.weeklyStudyHours} hrs this week`} tone="lavender" />
        <StatCard icon={Flame} label="Current Streak" value={`${SAMPLE_STUDENT.currentStreakDays} days`} sublabel={`Best streak: ${SAMPLE_STUDENT.bestStreakDays} days`} tone="peach" />
        <StatCard icon={Trophy} label="Quiz Average" value={`${avgQuiz}%`} sublabel="Across 6 recent sample quizzes" tone="cream" />
      </div>
      <QuickActions />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7"><UpcomingTasksCard /></div>
        <div className="lg:col-span-5"><TodayScheduleCard /></div>
      </div>
      <SubjectProgressGrid />
      <QuizPerformanceCard />
    </div>
  );
};
