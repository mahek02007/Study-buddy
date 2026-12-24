import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Award, ArrowRight, Sparkles } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { Button } from '../common/Button.jsx';
import { fetchQuizAttempts } from '../../services/quizService.js';
import { useTheme } from '../../context/ThemeContext.jsx';

const BAR_PALETTE = ['#a089ff', '#ff9f7d', '#58c49e', '#7c62e8', '#a089ff', '#2f9e79'];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-2xl border border-lavender-200 bg-white dark:bg-[#292943] px-3.5 py-2.5 shadow-card">
      <p className="font-display text-xs font-bold text-ink-900">{item.fullName}</p>
      <p className="mt-0.5 text-xs font-semibold text-ink-500">
        {item.date} · Score: <span className="text-lavender-600 font-bold">{item.score}%</span>
      </p>
    </div>
  );
};

export const QuizPerformanceCard = () => {
  const { isDark } = useTheme();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchQuizAttempts()
      .then((list) => {
        if (active) setAttempts(list);
      })
      .catch(() => {
        if (active) setAttempts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const chartItems = [...attempts]
    .slice(0, 6)
    .reverse()
    .map((a) => ({
      id: a.id,
      label: (a.quiz?.subject?.name || a.quiz?.title || 'Quiz').slice(0, 10),
      fullName: a.quiz?.title || 'Quiz',
      score: a.percentage ?? 0,
      date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
        new Date(a.completedAt),
      ),
    }));

  const avgScore =
    chartItems.length > 0
      ? Math.round(chartItems.reduce((acc, q) => acc + q.score, 0) / chartItems.length)
      : 0;

  return (
    <Card tone="white" className="p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-mint-100 text-mint-600">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">Recent Quiz Performance</h2>
            <p className="text-xs font-semibold text-ink-500">
              {chartItems.length > 0
                ? `Latest ${chartItems.length} quiz attempt(s) saved in PostgreSQL`
                : 'Take an AI quiz to see your real performance trend'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {chartItems.length > 0 && <Badge color="mint">Average: {avgScore}%</Badge>}
          <Link
            to="/quizzes"
            className="inline-flex items-center gap-1 text-xs font-bold text-lavender-600 hover:underline"
          >
            Quizzes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-lavender-50" />
      ) : chartItems.length === 0 ? (
        <div className="mt-6 flex h-56 flex-col items-center justify-center rounded-3xl border border-dashed border-mint-200 bg-mint-50/40 p-6 text-center">
          <p className="font-display text-base font-bold text-ink-900">
            No quiz attempts recorded yet
          </p>
          <p className="mt-1 max-w-md text-xs font-medium text-ink-500">
            Generate a practice quiz from your subjects or PDF notes to track your real score
            history here.
          </p>
          <Link to="/quizzes" className="mt-4">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              Generate AI Quiz
            </Button>
          </Link>
        </div>
      ) : (
        <div className="mt-6 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartItems} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={isDark ? '#34334D' : '#e9e4ff'} vertical={false} />
              <XAxis
                dataKey="label"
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
                content={<CustomTooltip />}
                cursor={{ fill: isDark ? 'rgba(169, 155, 255, 0.12)' : '#f3f1ff', radius: 12 }}
              />
              <Bar dataKey="score" radius={[12, 12, 6, 6]} maxBarSize={44}>
                {chartItems.map((entry, idx) => (
                  <Cell key={entry.id} fill={BAR_PALETTE[idx % BAR_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
};
