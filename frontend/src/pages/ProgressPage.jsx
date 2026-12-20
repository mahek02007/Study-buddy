import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Clock, Flame, Trophy, TrendingUp } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { SAMPLE_STUDENT, SAMPLE_WEEKLY_HOURS, SAMPLE_QUIZ_PERFORMANCE, SAMPLE_SUBJECT_PROGRESS } from '../data/sampleData.js';

export const ProgressPage = () => {
  const avgQuiz = Math.round(SAMPLE_QUIZ_PERFORMANCE.reduce((acc, q) => acc + q.score, 0) / SAMPLE_QUIZ_PERFORMANCE.length);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Analytics" title="My Progress" description="Weekly study hours, quiz growth, and subject mastery powered by Recharts." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Clock} label="Total Hours" value={`${SAMPLE_STUDENT.totalStudyHours}h`} sublabel="All-time sample total" tone="lavender" />
        <StatCard icon={TrendingUp} label="This Week" value={`${SAMPLE_STUDENT.weeklyStudyHours}h`} sublabel="Goal: 28 hrs / week" tone="mint" />
        <StatCard icon={Flame} label="Current Streak" value={`${SAMPLE_STUDENT.currentStreakDays} days`} sublabel={`Best: ${SAMPLE_STUDENT.bestStreakDays} days`} tone="peach" />
        <StatCard icon={Trophy} label="Quiz Average" value={`${avgQuiz}%`} sublabel="+6% vs previous week" tone="cream" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card tone="white" className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Weekly Study Hours</h2>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SAMPLE_WEEKLY_HOURS} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#ece7ff" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#766f91', fontSize: 12, fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#766f91', fontSize: 12, fontWeight: 600 }} tickFormatter={(v) => `${v}h`} />
                <Tooltip cursor={{ fill: '#f6f4ff' }} contentStyle={{ borderRadius: '16px', border: '1px solid #dbd1ff', fontSize: '12px' }} />
                <Bar dataKey="hours" fill="#a089ff" radius={[12, 12, 4, 4]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card tone="white" className="p-6">
          <h2 className="font-display text-lg font-bold text-ink-900">Quiz Score Trend</h2>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={SAMPLE_QUIZ_PERFORMANCE} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#dcf5ec" vertical={false} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#766f91', fontSize: 12, fontWeight: 600 }} />
                <YAxis domain={[50, 100]} axisLine={false} tickLine={false} tick={{ fill: '#766f91', fontSize: 12, fontWeight: 600 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: '1px solid #b9ebd9', fontSize: '12px' }} />
                <Line type="monotone" dataKey="score" stroke="#2f9e79" strokeWidth={3.5} dot={{ r: 5, fill: '#2f9e79', stroke: '#ffffff', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <Card tone="white" className="p-6">
        <h2 className="font-display text-lg font-bold text-ink-900">Subject Mastery Breakdown</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {SAMPLE_SUBJECT_PROGRESS.map((s) => (
            <div key={s.id} className="space-y-2">
              <div className="flex justify-between text-sm font-bold"><span className="text-ink-900">{s.name}</span><span className="text-ink-500">{s.progress}% · {s.hours} hrs</span></div>
              <ProgressBar value={s.progress} color={s.barColor} height="lg" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
