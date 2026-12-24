import { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Brain,
  Clock,
  BookMarked,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { useFocusTimer } from '../context/FocusTimerContext.jsx';
import { fetchSubjects } from '../services/subjectService.js';
import { deleteStudySession } from '../services/productivityService.js';
import { cn } from '../utils/cn.js';

const PRESETS = [
  { label: 'Classic 25 / 5', study: 25, brk: 5 },
  { label: 'Deep Work 50 / 10', study: 50, brk: 10 },
  { label: 'Quick Sprint 15 / 3', study: 15, brk: 3 },
];

const formatTime = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const formatDateShort = (val) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(val));

export const FocusTimerPage = () => {
  const {
    mode,
    studyMinutes,
    breakMinutes,
    subjectId,
    setSubjectId,
    running,
    secondsLeft,
    totalSeconds,
    sessions,
    savingSession,
    lastCompletedNotice,
    sessionError,
    clearNotice,
    start,
    pause,
    reset,
    switchMode,
    updateDurations,
    refreshSessions,
  } = useFocusTimer();

  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    fetchSubjects()
      .then((list) => {
        setSubjects(list);
        if (!subjectId && list.length > 0) {
          setSubjectId(list[0].id);
        }
      })
      .catch(() => {});
  }, [subjectId, setSubjectId]);

  const handleDeleteSession = async (id) => {
    try {
      await deleteStudySession(id);
      await refreshSessions();
    } catch {
      // ignore
    }
  };

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const progressPct = Math.max(
    0,
    Math.min(100, ((totalSeconds - secondsLeft) / Math.max(1, totalSeconds)) * 100),
  );
  const dashOffset = circumference - (progressPct / 100) * circumference;

  const isFocus = mode === 'FOCUS';
  const strokeColor = isFocus ? 'var(--color-lavender-500)' : 'var(--color-mint-500)';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Deep Work & Flow"
        title="Focus Timer"
        description="Customize your Pomodoro study and break durations, link a subject, and save completed sessions to PostgreSQL. Your timer keeps running even if you switch pages."
        showSampleBadge={false}
      />

      {lastCompletedNotice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-mint-200 bg-mint-50 px-4 py-3 text-sm font-semibold text-mint-600">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {lastCompletedNotice}
          </span>
          <button
            type="button"
            onClick={clearNotice}
            className="text-xs font-bold text-ink-500 hover:text-ink-900 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {sessionError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-sm font-bold text-ink-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <span>{sessionError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Timer Circle & Controls */}
        <Card
          tone={isFocus ? 'lavender' : 'mint'}
          className="p-6 sm:p-8 text-center lg:col-span-7"
        >
          {/* Mode Tabs */}
          <div className="inline-flex gap-1.5 rounded-2xl bg-white/85 dark:bg-[#292943] p-1.5 shadow-soft">
            <button
              type="button"
              onClick={() => switchMode('FOCUS')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer',
                isFocus ? 'bg-lavender-500 text-white dark:text-[#12121F] shadow-soft' : 'text-ink-700 hover:bg-lavender-50',
              )}
            >
              <Brain className="h-3.5 w-3.5" />
              Study ({studyMinutes}m)
            </button>
            <button
              type="button"
              onClick={() => switchMode('BREAK')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer',
                !isFocus ? 'bg-mint-500 text-white dark:text-[#12121F] shadow-soft' : 'text-ink-700 hover:bg-mint-50',
              )}
            >
              <Coffee className="h-3.5 w-3.5" />
              Break ({breakMinutes}m)
            </button>
          </div>

          {/* Circular Countdown */}
          <div className="relative mx-auto mt-7 flex h-60 w-60 items-center justify-center">
            <svg className="h-60 w-60 -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="var(--surface-card)"
                stroke="var(--surface-border)"
                strokeWidth="12"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {isFocus ? (
                <Brain className="h-6 w-6 text-lavender-600" />
              ) : (
                <Coffee className="h-6 w-6 text-mint-600" />
              )}
              <p className="mt-2 font-display text-5xl font-extrabold text-ink-900">
                {formatTime(secondsLeft)}
              </p>
              <Badge color={isFocus ? 'lavender' : 'mint'} className="mt-3">
                {savingSession
                  ? 'Saving session...'
                  : running
                    ? isFocus
                      ? 'Focusing'
                      : 'On Break'
                    : secondsLeft === 0
                      ? 'Complete!'
                      : 'Paused'}
              </Badge>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              onClick={running ? pause : start}
              disabled={savingSession}
            >
              {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              {running ? 'Pause' : 'Start Timer'}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => reset()}
              disabled={savingSession}
            >
              <RotateCcw className="h-5 w-5" />
              Reset
            </Button>
          </div>
        </Card>

        {/* Right: Settings & Subject Link */}
        <div className="space-y-5 lg:col-span-5">
          <Card tone="white" className="p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-ink-900">Session Settings</h2>

            <div>
              <label
                htmlFor="timer-subject"
                className="flex items-center gap-1.5 text-xs font-bold text-ink-700"
              >
                <BookMarked className="h-3.5 w-3.5 text-lavender-600" />
                Associate with Subject
              </label>
              <select
                id="timer-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900"
              >
                <option value="">No subject selected (won’t log to analytics)</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-bold text-ink-700">Quick Presets</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    disabled={running}
                    onClick={() => updateDurations(p.study, p.brk)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50',
                      studyMinutes === p.study && breakMinutes === p.brk
                        ? 'border-lavender-500 bg-lavender-100 text-lavender-600'
                        : 'border-lavender-100 bg-white text-ink-700 hover:bg-cream-100',
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="custom-study-mins" className="block text-xs font-bold text-ink-700">
                  Study Duration (min)
                </label>
                <input
                  id="custom-study-mins"
                  type="number"
                  min="1"
                  max="180"
                  disabled={running}
                  value={studyMinutes}
                  onChange={(e) => updateDurations(e.target.value, breakMinutes)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2 text-sm font-bold text-ink-900 disabled:opacity-60"
                />
              </div>

              <div>
                <label htmlFor="custom-break-mins" className="block text-xs font-bold text-ink-700">
                  Break Duration (min)
                </label>
                <input
                  id="custom-break-mins"
                  type="number"
                  min="1"
                  max="60"
                  disabled={running}
                  value={breakMinutes}
                  onChange={(e) => updateDurations(studyMinutes, e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2 text-sm font-bold text-ink-900 disabled:opacity-60"
                />
              </div>
            </div>
          </Card>

          {/* Completed Sessions History */}
          <Card tone="white" className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4.5 w-4.5 text-mint-600" />
                <h2 className="font-display text-base font-bold text-ink-900">
                  Recent Saved Sessions ({sessions.length})
                </h2>
              </div>
            </div>

            {sessions.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-lavender-200 bg-cream-50/50 p-5 text-center text-xs font-semibold text-ink-500">
                Complete a focus timer with a subject selected to log your first study session.
              </p>
            ) : (
              <ul className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {sessions.slice(0, 10).map((sess) => (
                  <li
                    key={sess.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-lavender-100 bg-cream-50/50 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink-900">
                        {sess.subject?.name || 'Study Session'}
                      </p>
                      <p className="text-[11px] font-semibold text-ink-500">
                        {formatDateShort(sess.startTime)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge color="mint">{sess.duration} min</Badge>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(sess.id)}
                        className="rounded-lg p-1 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                        aria-label="Delete study session"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
