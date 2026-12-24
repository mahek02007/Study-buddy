import { Sparkles, Quote } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { StudyMascot } from '../illustrations/StudyMascot.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const MOTIVATIONAL_QUOTE = 'Small daily focus sessions build unstoppable momentum.';

const getStoredDailyGoal = () => {
  const raw = Number(localStorage.getItem('sb_daily_goal_hours'));
  return Number.isFinite(raw) && raw >= 1 && raw <= 10 ? raw : 4;
};

export const WelcomeBanner = ({ todayHours = 0 }) => {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || '';
  const dailyGoalHours = getStoredDailyGoal();
  const goalPct = Math.min(100, Math.round((todayHours / dailyGoalHours) * 100));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (goalPct / 100) * circumference;

  return (
    <Card tone="lavender" className="relative overflow-hidden border-lavender-200/80 bg-gradient-to-br from-lavender-100/90 via-white dark:via-[#202038] to-peach-50/90 p-6 sm:p-7">
      <div className="grid items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="lavender">
              <Sparkles className="h-3.5 w-3.5" />
              {firstName ? `${firstName}’s Workspace` : 'Study Buddy Dashboard'}
            </Badge>
            <Badge color="mint">Live PostgreSQL Workspace</Badge>
          </div>
          <h1 className="mt-4 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-ink-900">
            Hey, ready to learn today?
          </h1>
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white dark:border-[#34334D] bg-white/80 dark:bg-[#292943] p-3.5 shadow-soft backdrop-blur-sm max-w-xl">
            <Quote className="mt-0.5 h-4 w-4 shrink-0 text-lavender-500" />
            <p className="text-xs sm:text-sm font-semibold leading-relaxed text-ink-700">
              {MOTIVATIONAL_QUOTE}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 rounded-2xl border border-mint-200 bg-mint-50/90 px-4 py-2.5">
              <svg className="h-14 w-14 -rotate-90" viewBox="0 0 92 92" aria-hidden="true">
                <circle cx="46" cy="46" r={radius} fill="none" stroke="var(--color-mint-100)" strokeWidth="9" />
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  stroke="var(--color-mint-500)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-mint-600">Today’s Focus · {goalPct}%</p>
                <p className="font-display text-lg font-extrabold text-ink-900">
                  {todayHours} / {dailyGoalHours} hrs
                </p>
                <p className="text-[11px] font-semibold text-ink-500">
                  {Math.max(0, dailyGoalHours - todayHours).toFixed(1)} hrs left today
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="hidden lg:flex lg:col-span-4 justify-end">
          <StudyMascot className="max-w-[230px]" />
        </div>
      </div>
    </Card>
  );
};
