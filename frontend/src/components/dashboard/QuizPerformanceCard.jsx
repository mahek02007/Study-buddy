import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { Award } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { SAMPLE_QUIZ_PERFORMANCE } from '../../data/sampleData.js';

const BAR_PALETTE = ['#a089ff', '#ff9f7d', '#58c49e', '#7c62e8', '#a089ff', '#2f9e79'];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 shadow-card">
      <p className="font-display text-xs font-bold text-ink-900">{item.fullName}</p>
      <p className="mt-0.5 text-xs font-semibold text-ink-500">{item.date} · Score: <span className="text-lavender-600 font-bold">{item.score}%</span></p>
    </div>
  );
};

export const QuizPerformanceCard = () => {
  const avgScore = Math.round(SAMPLE_QUIZ_PERFORMANCE.reduce((acc, q) => acc + q.score, 0) / SAMPLE_QUIZ_PERFORMANCE.length);
  return (
    <Card tone="white" className="p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-mint-100 text-mint-600"><Award className="h-5 w-5" /></div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">Recent Quiz Performance</h2>
            <p className="text-xs font-semibold text-ink-500">Latest 6 sample quizzes across subjects</p>
          </div>
        </div>
        <Badge color="mint">Average: {avgScore}%</Badge>
      </div>
      <div className="mt-6 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={SAMPLE_QUIZ_PERFORMANCE} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#ece7ff" vertical={false} />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#766f91', fontSize: 12, fontWeight: 600 }} />
            <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#766f91', fontSize: 12, fontWeight: 600 }} tickFormatter={(v) => `${v}%`} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f6f4ff', radius: 12 }} />
            <Bar dataKey="score" radius={[12, 12, 6, 6]} maxBarSize={44}>
              {SAMPLE_QUIZ_PERFORMANCE.map((entry, idx) => (
                <Cell key={entry.id} fill={BAR_PALETTE[idx % BAR_PALETTE.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
