import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Bell,
  Target,
  LogOut,
  GraduationCap,
  Mail,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { SystemStatusSection } from '../components/home/SystemStatusSection.jsx';
import { useHealthCheck } from '../hooks/useHealthCheck.js';
import { useAiAction } from '../hooks/useAiAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchAiStatus, testAiConnectionRequest } from '../services/aiService.js';

const getStoredBool = (key, fallback) => {
  const val = localStorage.getItem(key);
  return val === null ? fallback : val === 'true';
};

const getStoredDailyGoal = () => {
  const raw = Number(localStorage.getItem('sb_daily_goal_hours'));
  return Number.isFinite(raw) && raw >= 1 && raw <= 10 ? raw : 4;
};

const LEVEL_LABELS = {
  SCHOOL: 'School Student',
  COLLEGE: 'College Learner',
  COMPETITIVE: 'Competitive Exam',
};

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const SettingsPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data: health, loading, error, refresh } = useHealthCheck();

  const [dailyGoal, setDailyGoal] = useState(getStoredDailyGoal);
  const [reminders, setReminders] = useState(() => getStoredBool('sb_pref_reminders', true));
  const [streakAlerts, setStreakAlerts] = useState(() => getStoredBool('sb_pref_streak_alerts', true));
  const [loggingOut, setLoggingOut] = useState(false);

  const [aiStatus, setAiStatus] = useState(null);
  const {
    data: aiTestResult,
    loading: aiTesting,
    error: aiTestError,
    isRateLimited: aiRateLimited,
    execute: runAiConnectionTest,
  } = useAiAction(testAiConnectionRequest);

  useEffect(() => {
    fetchAiStatus()
      .then(setAiStatus)
      .catch(() => {});
  }, []);

  const memberSince = user?.createdAt
    ? new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(user.createdAt))
    : '—';

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account & Preferences"
        title="Profile & Settings"
        description="View your authenticated LearnSphere account, test backend AI connectivity, and inspect live API status."
        showSampleBadge={false}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card tone="white" className="p-6 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender-100 font-display text-lg font-extrabold text-lavender-600 shadow-soft">
                {getInitials(user?.name)}
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold text-ink-900">
                  {user?.name || 'Student'}
                </h2>
                <Badge color="mint" className="mt-1">
                  Authenticated Account
                </Badge>
              </div>
            </div>

            <Button variant="peach" size="sm" onClick={handleLogout} disabled={loggingOut}>
              <LogOut className="h-4 w-4" />
              {loggingOut ? 'Signing out...' : 'Sign Out'}
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-lavender-100 bg-cream-50/70 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-500">
                <Mail className="h-3.5 w-3.5 text-lavender-600" />
                Email Address
              </p>
              <p className="mt-1 text-sm font-bold text-ink-900 break-all">{user?.email}</p>
            </div>

            <div className="rounded-2xl border border-lavender-100 bg-cream-50/70 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-500">
                <GraduationCap className="h-3.5 w-3.5 text-mint-600" />
                Education Level
              </p>
              <p className="mt-1 text-sm font-bold text-ink-900">
                {LEVEL_LABELS[user?.educationLevel] || user?.educationLevel}
              </p>
            </div>

            <div className="rounded-2xl border border-lavender-100 bg-cream-50/70 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-500">
                <Calendar className="h-3.5 w-3.5 text-peach-500" />
                Member Since
              </p>
              <p className="mt-1 text-sm font-bold text-ink-900">{memberSince}</p>
            </div>

            <div className="rounded-2xl border border-lavender-100 bg-cream-50/70 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-500">
                <User className="h-3.5 w-3.5 text-ink-500" />
                User ID
              </p>
              <p className="mt-1 truncate font-mono text-xs font-semibold text-ink-700">
                {user?.id}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-lavender-100">
            <div className="flex items-center justify-between">
              <label
                htmlFor="daily-goal-slider"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-700"
              >
                <Target className="h-4 w-4 text-mint-600" />
                Daily Study Goal (local preview)
              </label>
              <span className="font-display text-sm font-extrabold text-lavender-600">
                {dailyGoal} hours / day
              </span>
            </div>
            <input
              id="daily-goal-slider"
              type="range"
              min="1"
              max="10"
              step="0.5"
              value={dailyGoal}
              onChange={(e) => {
                const val = Number(e.target.value);
                setDailyGoal(val);
                localStorage.setItem('sb_daily_goal_hours', String(val));
              }}
              className="mt-3 w-full accent-lavender-500"
            />
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          {/* Backend AI Connection Test Card */}
          <Card tone="lavender" className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-ink-900">AI Integration</h2>
                  <p className="text-xs font-semibold text-ink-500">
                    Keys stay strictly on backend/.env
                  </p>
                </div>
              </div>
              <Badge color={aiStatus?.configured ? 'mint' : 'peach'}>
                {aiStatus?.configured ? 'Configured' : 'Incomplete .env'}
              </Badge>
            </div>

            {aiStatus && (
              <div className="rounded-2xl bg-white/85 p-3.5 text-xs font-semibold text-ink-700 space-y-1">
                <p>Mode: {aiStatus.resolvedMode}</p>
                <p>
                  API Key: {aiStatus.apiKeyConfigured ? 'Set' : 'Missing'} · Model:{' '}
                  {aiStatus.modelConfigured ? 'Set' : 'Missing'}
                </p>
              </div>
            )}

            <Button
              onClick={() => runAiConnectionTest().catch(() => {})}
              disabled={aiTesting}
              className="w-full"
            >
              {aiTesting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Testing LLM Connection...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Test AI Connection
                </>
              )}
            </Button>

            {aiTestResult && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-mint-200 bg-mint-50 p-3.5 text-xs font-bold text-mint-600">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p>
                    Connected to {aiTestResult.provider} ({aiTestResult.model}) in{' '}
                    {aiTestResult.latencyMs} ms
                  </p>
                </div>
              </div>
            )}

            {aiTestError && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 p-3.5 text-xs font-bold text-ink-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
                <span>
                  {aiRateLimited ? 'Rate limit reached: ' : ''}
                  {aiTestError}
                </span>
              </div>
            )}
          </Card>

          <Card tone="peach" className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-peach-500 shadow-soft">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-ink-900">Notifications</h2>
                <p className="text-xs font-semibold text-ink-500">Local alert preferences</p>
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-2xl bg-white/90 p-4 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-ink-900">Study Reminders</p>
                <p className="text-xs font-medium text-ink-500">Upcoming quizzes & focus blocks</p>
              </div>
              <input
                type="checkbox"
                checked={reminders}
                onChange={(e) => {
                  setReminders(e.target.checked);
                  localStorage.setItem('sb_pref_reminders', String(e.target.checked));
                }}
                className="h-5 w-5 accent-lavender-500"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-2xl bg-white/90 p-4 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-ink-900">Streak Milestones</p>
                <p className="text-xs font-medium text-ink-500">Celebrate daily study streaks</p>
              </div>
              <input
                type="checkbox"
                checked={streakAlerts}
                onChange={(e) => {
                  setStreakAlerts(e.target.checked);
                  localStorage.setItem('sb_pref_streak_alerts', String(e.target.checked));
                }}
                className="h-5 w-5 accent-mint-500"
              />
            </label>
          </Card>
        </div>
      </div>

      <SystemStatusSection health={health} loading={loading} error={error} onRefresh={refresh} />
    </div>
  );
};
