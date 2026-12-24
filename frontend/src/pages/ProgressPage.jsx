import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  Clock,
  Flame,
  Trophy,
  BookCheck,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { fetchAnalyticsOverview } from '../services/productivityService.js';
import { extractApiError } from '../services/axiosClient.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { cn } from '../utils/cn.js';

const SUBJECT_PALETTE = ['#a089ff', '#ff9f7d', '#2f9e79', '#7c62e8', '#f07e57', '#58c49e'];

export const ProgressPage = () => {
  const { isDark } = useTheme();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activityRange, setActivityRange] = useState('daily'); // 'daily' | 'weekly'

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAnalyticsOverview();
      setAnalytics(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load progress analytics.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = analytics?.summary || {
    totalStudyHours: 0,
    weeklyStudyHours: 0,
    todayStudyHours: 0,
    currentStreakDays: 0,
    averageQuizScore: 0,
    totalQuizzesTaken: 0,
    overallSyllabusCompletionPct: 0,
    completedTopics: 0,
    totalTopics: 0,
    plannedSessionsCount: 0,
    completedSessionsCount: 0,
  };

  const activityData =
    activityRange === 'daily'
      ? analytics?.dailyActivity || []
      : analytics?.weeklyActivity || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Live PostgreSQL Metrics"
        title="My Progress & Analytics"
        description="Calculated from your actual study sessions, syllabus progress, quiz attempts, evaluations, flashcards, and study plans."
        showSampleBadge={false}
        actions={
          <Button variant="secondary" size="sm" onClick={loadAnalytics} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-xs sm:text-sm font-bold text-ink-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Clock}
          label="Total Study Hours"
          value={`${summary.totalStudyHours}h`}
          sublabel={`${summary.weeklyStudyHours}h this week · ${summary.todayStudyHours}h today`}
          tone="lavender"
        />
        <StatCard
          icon={Flame}
          label="Current Streak"
          value={`${summary.currentStreakDays} days`}
          sublabel="Based on study sessions & completed plans"
          tone="peach"
        />
        <StatCard
          icon={Trophy}
          label="Quiz Average"
          value={summary.totalQuizzesTaken > 0 ? `${summary.averageQuizScore}%` : '—'}
          sublabel={`Across ${summary.totalQuizzesTaken} saved quiz attempt(s)`}
          tone="mint"
        />
        <StatCard
          icon={BookCheck}
          label="Syllabus Completion"
          value={`${summary.overallSyllabusCompletionPct}%`}
          sublabel={`${summary.completedTopics} of ${summary.totalTopics} topics completed`}
          tone="cream"
        >
          <ProgressBar value={summary.overallSyllabusCompletionPct} color="mint" />
        </StatCard>
      </div>

      {/* Row 1: Daily/Weekly Study Activity + Subject-wise Study Time */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card tone="white" className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">Study Activity</h2>
              <p className="text-xs font-semibold text-ink-500">
                Logged hours from Focus Timer sessions
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-lavender-50 p-1">
              <button
                type="button"
                onClick={() => setActivityRange('daily')}
                className={cn(
                  'rounded-lg px-3 py-1 text-xs font-bold cursor-pointer',
                  activityRange === 'daily'
                    ? 'bg-white dark:bg-[#292943] text-lavender-600 shadow-soft'
                    : 'text-ink-500',
                )}
              >
                Daily (7d)
              </button>
              <button
                type="button"
                onClick={() => setActivityRange('weekly')}
                className={cn(
                  'rounded-lg px-3 py-1 text-xs font-bold cursor-pointer',
                  activityRange === 'weekly'
                    ? 'bg-white dark:bg-[#292943] text-lavender-600 shadow-soft'
                    : 'text-ink-500',
                )}
              >
                Weekly (4w)
              </button>
            </div>
          </div>

          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={isDark ? '#34334D' : '#e9e4ff'} vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 12, fontWeight: 600 }}
                  tickFormatter={(v) => `${v}h`}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(169, 155, 255, 0.12)' : '#f3f1ff' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#292943' : '#FFFFFF',
                    color: isDark ? '#F4F2FF' : '#25243A',
                    borderRadius: '16px',
                    border: `1px solid ${isDark ? '#34334D' : '#d8d0ff'}`,
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="hours"
                  name="Study hours"
                  fill="#a089ff"
                  radius={[12, 12, 4, 4]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card tone="white" className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Subject-Wise Study Time</h2>
          <p className="text-xs font-semibold text-ink-500">Total hours logged per subject</p>

          {(analytics?.subjectStudyTime || []).length === 0 ? (
            <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-lavender-200 bg-cream-50/50 p-6 text-center text-xs font-semibold text-ink-500">
              Add subjects and complete Focus Timer sessions to see subject-wise hours here.
            </div>
          ) : (
            <div className="mt-5 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.subjectStudyTime}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke={isDark ? '#34334D' : '#ffead6'} vertical={false} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 11, fontWeight: 600 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 12, fontWeight: 600 }}
                    tickFormatter={(v) => `${v}h`}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255, 190, 131, 0.12)' : '#fff6ed' }}
                    contentStyle={{
                      backgroundColor: isDark ? '#292943' : '#FFFFFF',
                      color: isDark ? '#F4F2FF' : '#25243A',
                      borderRadius: '16px',
                      border: `1px solid ${isDark ? '#34334D' : '#ffd4ad'}`,
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="hours" name="Hours" radius={[12, 12, 4, 4]} maxBarSize={44}>
                    {analytics.subjectStudyTime.map((entry, idx) => (
                      <Cell
                        key={entry.subjectId}
                        fill={SUBJECT_PALETTE[idx % SUBJECT_PALETTE.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Row 2: Quiz Score History + Planned vs Completed Sessions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card tone="white" className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Quiz Score History</h2>
          <p className="text-xs font-semibold text-ink-500">
            Percentage trend across your saved quiz attempts
          </p>

          {(analytics?.quizHistory || []).length === 0 ? (
            <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-mint-200 bg-mint-50/40 p-6 text-center text-xs font-semibold text-ink-500">
              Complete a quiz in Practice & Quizzes to track your score progression.
            </div>
          ) : (
            <div className="mt-5 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={analytics.quizHistory}
                  margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke={isDark ? '#34334D' : '#d9f6ee'} vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 12, fontWeight: 600 }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#292943' : '#FFFFFF',
                      color: isDark ? '#F4F2FF' : '#25243A',
                      borderRadius: '16px',
                      border: `1px solid ${isDark ? '#34334D' : '#b2ecdc'}`,
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    name="Score (%)"
                    stroke={isDark ? '#83E2CA' : '#2f9e79'}
                    strokeWidth={3.5}
                    dot={{
                      r: 5,
                      fill: isDark ? '#83E2CA' : '#2f9e79',
                      stroke: isDark ? '#202038' : '#ffffff',
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card tone="white" className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">
                Planned vs Completed Sessions
              </h2>
              <p className="text-xs font-semibold text-ink-500">
                {summary.completedSessionsCount} completed of {summary.plannedSessionsCount} planned
                session(s)
              </p>
            </div>
            <Badge color="lavender">
              {summary.plannedSessionsCount > 0
                ? `${Math.round((summary.completedSessionsCount / summary.plannedSessionsCount) * 100)}% done`
                : '0 planned'}
            </Badge>
          </div>

          {(analytics?.plannedVsCompletedDaily || []).length === 0 ? (
            <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-lavender-200 bg-cream-50/50 p-6 text-center text-xs font-semibold text-ink-500">
              Schedule study sessions in the Study Planner to compare planned vs completed hours.
            </div>
          ) : (
            <div className="mt-5 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.plannedVsCompletedDaily}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke={isDark ? '#34334D' : '#e9e4ff'} vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 12, fontWeight: 600 }}
                    tickFormatter={(v) => `${v}h`}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(169, 155, 255, 0.12)' : '#f3f1ff' }}
                    contentStyle={{
                      backgroundColor: isDark ? '#292943' : '#FFFFFF',
                      color: isDark ? '#F4F2FF' : '#25243A',
                      borderRadius: '16px',
                      border: `1px solid ${isDark ? '#34334D' : '#d8d0ff'}`,
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="plannedHours"
                    name="Planned (h)"
                    fill={isDark ? '#54527A' : '#d8d0ff'}
                    radius={[8, 8, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="completedHours"
                    name="Completed (h)"
                    fill={isDark ? '#83E2CA' : '#2f9e79'}
                    radius={[8, 8, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Row 3: Strong & Weak Topics + Syllabus Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card tone="mint" className="p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="h-5 w-5 text-mint-600" />
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">Strong Topics (≥ 75%)</h2>
              <p className="text-xs font-semibold text-ink-600">
                Derived from quizzes, answer evaluations & known flashcards
              </p>
            </div>
          </div>

          {(analytics?.strongTopics || []).length === 0 ? (
            <p className="rounded-2xl bg-white/80 dark:bg-[#292943] p-4 text-xs font-semibold text-ink-500">
              No strong topics recorded yet — complete quizzes or mark flashcards known!
            </p>
          ) : (
            <ul className="space-y-2.5">
              {analytics.strongTopics.map((item, idx) => (
                <li
                  key={`${item.topic}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-white/90 dark:bg-[#292943] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-900">{item.topic}</p>
                    <p className="text-[11px] font-semibold text-ink-500">
                      {item.subjectName} · {item.sources.join(', ')}
                    </p>
                  </div>
                  <Badge color="mint">{item.averageScore}%</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card tone="peach" className="p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <TrendingDown className="h-5 w-5 text-peach-500" />
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">
                Topics Needing Attention (&lt; 75%)
              </h2>
              <p className="text-xs font-semibold text-ink-600">
                Focus your next revision sessions on these topics
              </p>
            </div>
          </div>

          {(analytics?.weakTopics || []).length === 0 ? (
            <p className="rounded-2xl bg-white/80 dark:bg-[#292943] p-4 text-xs font-semibold text-ink-500">
              No weak topics flagged right now — great consistency!
            </p>
          ) : (
            <ul className="space-y-2.5">
              {analytics.weakTopics.map((item, idx) => (
                <li
                  key={`${item.topic}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-white/90 dark:bg-[#292943] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-900">{item.topic}</p>
                    <p className="text-[11px] font-semibold text-ink-500">
                      {item.subjectName} · {item.sources.join(', ')}
                    </p>
                  </div>
                  <Badge color="peach">{item.averageScore}%</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Syllabus Completion Breakdown */}
      <Card tone="white" className="p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">
          Syllabus Completion by Subject
        </h2>
        {(analytics?.syllabusBreakdown || []).length === 0 ? (
          <p className="mt-3 text-xs font-semibold text-ink-500">
            No subjects created yet.
          </p>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {analytics.syllabusBreakdown.map((sub) => (
              <div key={sub.subjectId} className="space-y-2">
                <div className="flex justify-between text-sm font-bold">
                  <span className="text-ink-900">{sub.name}</span>
                  <span className="text-ink-500">
                    {sub.completionPercentage}% ({sub.completedTopics}/{sub.totalTopics} topics)
                  </span>
                </div>
                <ProgressBar value={sub.completionPercentage} color="mint" height="lg" />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
