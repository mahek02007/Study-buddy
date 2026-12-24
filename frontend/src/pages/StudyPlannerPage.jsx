import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { TaskFormModal } from '../components/planner/TaskFormModal.jsx';
import { TimetableGeneratorModal } from '../components/planner/TimetableGeneratorModal.jsx';
import { fetchSubjects } from '../services/subjectService.js';
import {
  createStudyPlan,
  deleteStudyPlan,
  fetchStudyPlans,
  reorganizeMissedTasks,
  updateStudyPlan,
} from '../services/plannerService.js';
import { extractApiError } from '../services/axiosClient.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { cn } from '../utils/cn.js';

const toDateStr = (date) => date.toISOString().slice(0, 10);

const getMondayUtc = (dateStr) => {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  const day = date.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + diff);
  return date.toISOString().slice(0, 10);
};

const addDays = (dateStr, offset) => {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

const formatMinutes = (mins = 0) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

const formatShortDay = (dateStr) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${dateStr}T00:00:00.000Z`));

const getLocalTodayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getLocalNowTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

export const StudyPlannerPage = () => {
  const { isDark } = useTheme();
  const todayStr = getLocalTodayStr();
  const [weekStart, setWeekStart] = useState(() => getMondayUtc(todayStr));
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' | 'daily'

  const [plans, setPlans] = useState([]);
  const [summary, setSummary] = useState({
    totalPlannedMinutes: 0,
    totalCompletedMinutes: 0,
    completionPercentage: 0,
    counts: { planned: 0, inProgress: 0, completed: 0, missed: 0, skipped: 0 },
    byDay: [],
  });
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bannerMessage, setBannerMessage] = useState('');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [reorganizing, setReorganizing] = useState(false);

  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart]);

  const loadPlannerData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [{ plans: fetchedPlans, summary: fetchedSummary }, fetchedSubjects] =
        await Promise.all([
          fetchStudyPlans({ fromDate: weekStart, toDate: weekEnd }),
          fetchSubjects(),
        ]);
      setPlans(fetchedPlans);
      setSummary(fetchedSummary);
      setSubjects(fetchedSubjects);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load study planner.').message);
    } finally {
      setLoading(false);
    }
  }, [weekStart, weekEnd]);

  useEffect(() => {
    loadPlannerData();
  }, [loadPlannerData]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const plansByDate = useMemo(() => {
    const map = new Map();
    for (const day of weekDays) map.set(day, []);
    for (const plan of plans) {
      const d = toDateStr(new Date(plan.date));
      if (!map.has(d)) map.set(d, []);
      map.get(d).push(plan);
    }
    return map;
  }, [plans, weekDays]);

  const chartData = useMemo(
    () =>
      weekDays.map((dateStr) => {
        const dayPlans = plansByDate.get(dateStr) || [];
        const planned = dayPlans
          .filter((p) => p.status !== 'SKIPPED')
          .reduce((s, p) => s + p.plannedDuration, 0);
        const completed = dayPlans.reduce(
          (s, p) => s + (p.status === 'COMPLETED' ? p.completedDuration || p.plannedDuration : 0),
          0,
        );
        return {
          day: new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(
            new Date(`${dateStr}T00:00:00.000Z`),
          ),
          plannedHours: Number((planned / 60).toFixed(2)),
          completedHours: Number((completed / 60).toFixed(2)),
        };
      }),
    [weekDays, plansByDate],
  );

  const missedOrOverdueCount = useMemo(() => {
    const nowTime = getLocalNowTime();
    return plans.filter((p) => {
      if (p.status === 'MISSED') return true;
      if (p.status !== 'PLANNED') return false;
      const d = toDateStr(new Date(p.date));
      return d < todayStr || (d === todayStr && p.endTime < nowTime);
    }).length;
  }, [plans, todayStr]);

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateStudyPlan(editingTask.id, payload);
      setBannerMessage('Study session updated.');
    } else {
      await createStudyPlan(payload);
      setBannerMessage('New study session added.');
    }
    await loadPlannerData();
  };

  const handleToggleCompleted = async (plan) => {
    const nextStatus = plan.status === 'COMPLETED' ? 'PLANNED' : 'COMPLETED';
    try {
      await updateStudyPlan(plan.id, { status: nextStatus });
      await loadPlannerData();
    } catch (err) {
      setError(extractApiError(err, 'Could not update task status.').message);
    }
  };

  const handleMarkMissed = async (plan) => {
    try {
      await updateStudyPlan(plan.id, { status: 'MISSED' });
      setBannerMessage(`Marked "${plan.title}" as missed. Click "Reorganize Missed" to reschedule.`);
      await loadPlannerData();
    } catch (err) {
      setError(extractApiError(err, 'Could not mark session as missed.').message);
    }
  };

  const handleDeleteTask = async (planId) => {
    try {
      await deleteStudyPlan(planId);
      setBannerMessage('Study session deleted.');
      await loadPlannerData();
    } catch (err) {
      setError(extractApiError(err, 'Could not delete task.').message);
    }
  };

  const handleReorganize = async () => {
    setReorganizing(true);
    setError('');
    setBannerMessage('');
    try {
      const result = await reorganizeMissedTasks({
        referenceDate: todayStr,
        currentTime: getLocalNowTime(),
        daysAvailable: 7,
        dailyHours: 4,
      });
      setBannerMessage(result.message);
      await loadPlannerData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to reorganize missed sessions.').message);
    } finally {
      setReorganizing(false);
    }
  };

  const selectedDayPlans = plansByDate.get(selectedDate) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Smart Scheduling"
        title="Study Planner & Timetable"
        description="Generate exam-aware daily and weekly study schedules, track planned vs completed hours, and reorganize missed sessions."
        showSampleBadge={false}
        actions={
          <>
            <Button
              variant="peach"
              size="sm"
              onClick={handleReorganize}
              disabled={reorganizing}
            >
              <RefreshCw className={`h-4 w-4 ${reorganizing ? 'animate-spin' : ''}`} />
              Reorganize Missed {missedOrOverdueCount > 0 ? `(${missedOrOverdueCount})` : ''}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
            <Button size="sm" onClick={() => setGeneratorOpen(true)}>
              <Sparkles className="h-4 w-4" />
              Generate Timetable
            </Button>
          </>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-sm font-semibold text-ink-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <span>{error}</span>
        </div>
      )}

      {bannerMessage && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-mint-200 bg-mint-50 px-4 py-3 text-sm font-semibold text-ink-700">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-mint-600" />
            {bannerMessage}
          </span>
          <button
            type="button"
            onClick={() => setBannerMessage('')}
            className="text-xs font-bold text-ink-500 hover:text-ink-900 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Planned vs Completed Study Time Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Clock}
          label="Planned This Week"
          value={formatMinutes(summary.totalPlannedMinutes)}
          sublabel={`${plans.length} scheduled session(s)`}
          tone="lavender"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed Study Time"
          value={formatMinutes(summary.totalCompletedMinutes)}
          sublabel={`${summary.counts.completed} session(s) finished`}
          tone="mint"
        >
          <ProgressBar value={summary.completionPercentage} color="mint" />
        </StatCard>
        <StatCard
          icon={CalendarDays}
          label="Completion Rate"
          value={`${summary.completionPercentage}%`}
          sublabel={`${summary.counts.planned} pending · ${summary.counts.missed} missed`}
          tone="cream"
        />
        <Card tone="white" className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-500">
            Planned vs Completed (hrs)
          </p>
          <div className="mt-2 h-24 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#34334D' : '#e9e4ff'} vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 10, fontWeight: 700 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#AAA7C2' : '#77758B', fontSize: 10, fontWeight: 700 }}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(169, 155, 255, 0.12)' : '#f3f1ff' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#292943' : '#FFFFFF',
                    color: isDark ? '#F4F2FF' : '#25243A',
                    borderRadius: '12px',
                    fontSize: '11px',
                    border: `1px solid ${isDark ? '#34334D' : '#d8d0ff'}`,
                  }}
                />
                <Bar
                  dataKey="plannedHours"
                  name="Planned (h)"
                  fill={isDark ? '#54527A' : '#d8d0ff'}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="completedHours"
                  name="Completed (h)"
                  fill={isDark ? '#83E2CA' : '#2f9e79'}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Calendar Navigation & View Toggle */}
      <Card tone="white" className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWeekStart((w) => addDays(w, -7))}
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setWeekStart(getMondayUtc(todayStr));
                setSelectedDate(todayStr);
              }}
            >
              Today
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWeekStart((w) => addDays(w, 7))}
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <span className="ml-2 font-display text-sm sm:text-base font-extrabold text-ink-900">
              {formatShortDay(weekStart)} – {formatShortDay(weekEnd)}
            </span>
          </div>

          <div className="inline-flex rounded-2xl bg-lavender-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={cn(
                'rounded-xl px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                viewMode === 'weekly'
                  ? 'bg-white text-lavender-600 shadow-soft'
                  : 'text-ink-500 hover:text-ink-900',
              )}
            >
              Weekly Calendar
            </button>
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={cn(
                'rounded-xl px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                viewMode === 'daily'
                  ? 'bg-white text-lavender-600 shadow-soft'
                  : 'text-ink-500 hover:text-ink-900',
              )}
            >
              Daily Timetable
            </button>
          </div>
        </div>
      </Card>

      {/* Weekly Calendar Grid OR Daily Timetable */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-7">
          {weekDays.map((d) => (
            <Card key={d} tone="white" className="h-56 animate-pulse p-4" />
          ))}
        </div>
      ) : viewMode === 'weekly' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
          {weekDays.map((dayStr) => {
            const dayPlans = plansByDate.get(dayStr) || [];
            const isToday = dayStr === todayStr;
            const isSelected = dayStr === selectedDate;
            const dayPlanned = dayPlans.reduce((s, p) => s + p.plannedDuration, 0);

            return (
              <Card
                key={dayStr}
                tone={isToday ? 'lavender' : 'white'}
                className={cn(
                  'flex min-h-[260px] flex-col p-3.5',
                  isSelected && 'ring-2 ring-lavender-400',
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(dayStr);
                    setViewMode('daily');
                  }}
                  className="flex items-center justify-between border-b border-lavender-100 pb-2.5 text-left cursor-pointer"
                >
                  <div>
                    <p className="font-display text-xs font-extrabold text-ink-900">
                      {formatShortDay(dayStr)}
                    </p>
                    <p className="text-[11px] font-semibold text-ink-500">
                      {dayPlanned > 0 ? formatMinutes(dayPlanned) : 'Free day'}
                    </p>
                  </div>
                  {isToday && <Badge color="lavender">Today</Badge>}
                </button>

                <div className="mt-3 flex-1 space-y-2">
                  {dayPlans.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(dayStr);
                        setEditingTask(null);
                        setTaskModalOpen(true);
                      }}
                      className="flex h-full min-h-[120px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-lavender-200/80 text-xs font-semibold text-ink-300 hover:border-lavender-400 hover:text-lavender-600 cursor-pointer"
                    >
                      <Plus className="h-4 w-4 mb-1" />
                      Add slot
                    </button>
                  ) : (
                    dayPlans.map((plan) => {
                      const isDone = plan.status === 'COMPLETED';
                      const isMissed = plan.status === 'MISSED';
                      return (
                        <div
                          key={plan.id}
                          className={cn(
                            'rounded-2xl border p-2.5 text-xs transition-all',
                            isDone
                              ? 'border-mint-200 bg-mint-50'
                              : isMissed
                                ? 'border-peach-200 bg-peach-50'
                                : plan.taskType === 'REVISION'
                                  ? 'border-peach-200/70 bg-cream-100'
                                  : 'border-lavender-100 bg-white',
                          )}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleCompleted(plan)}
                              className="mt-0.5 shrink-0 cursor-pointer"
                              aria-label={isDone ? 'Mark planned' : 'Mark completed'}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-mint-500" />
                              ) : (
                                <Circle className="h-4 w-4 text-ink-300 hover:text-lavender-500" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-bold text-ink-500">
                                {plan.startTime}–{plan.endTime}
                              </p>
                              <p
                                className={cn(
                                  'mt-0.5 font-bold leading-snug text-ink-900',
                                  isDone && 'line-through text-ink-500',
                                )}
                              >
                                {plan.title}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-1">
                            <span className="truncate text-[10px] font-bold text-lavender-600">
                              {plan.subject?.name || plan.taskType}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTask(plan);
                                  setTaskModalOpen(true);
                                }}
                                className="rounded p-0.5 text-ink-500 hover:text-lavender-600 cursor-pointer"
                                aria-label={`Edit ${plan.title}`}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(plan.id)}
                                className="rounded p-0.5 text-ink-500 hover:text-peach-500 cursor-pointer"
                                aria-label={`Delete ${plan.title}`}
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* Daily Timetable View */
        <Card tone="white" className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-100 pb-4">
            <div>
              <h2 className="font-display text-xl font-extrabold text-ink-900">
                {formatShortDay(selectedDate)}
              </h2>
              <p className="text-xs font-semibold text-ink-500">
                {selectedDayPlans.length} session(s) scheduled
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {weekDays.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                    d === selectedDate
                      ? 'bg-lavender-500 text-white shadow-soft'
                      : 'bg-lavender-50 text-ink-700 hover:bg-lavender-100',
                  )}
                >
                  {formatShortDay(d).split(',')[0]}
                </button>
              ))}
            </div>
          </div>

          {selectedDayPlans.length === 0 ? (
            <div className="my-6 rounded-3xl border border-dashed border-lavender-200 bg-cream-50/60 p-10 text-center">
              <p className="font-display text-base font-bold text-ink-700">
                No sessions scheduled for {formatShortDay(selectedDate)}
              </p>
              <div className="mt-4 flex justify-center gap-2.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingTask(null);
                    setTaskModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Add Session
                </Button>
                <Button size="sm" onClick={() => setGeneratorOpen(true)}>
                  <Sparkles className="h-4 w-4" />
                  Generate Timetable
                </Button>
              </div>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {selectedDayPlans.map((plan) => {
                const isDone = plan.status === 'COMPLETED';
                const isMissed = plan.status === 'MISSED';

                return (
                  <li
                    key={plan.id}
                    className={cn(
                      'flex flex-col gap-3 rounded-3xl border p-4 sm:flex-row sm:items-center sm:justify-between',
                      isDone
                        ? 'border-mint-200 bg-mint-50/80'
                        : isMissed
                          ? 'border-peach-200 bg-peach-50/80'
                          : 'border-lavender-100 bg-cream-50/50',
                    )}
                  >
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleCompleted(plan)}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        aria-label={isDone ? 'Mark planned' : 'Mark completed'}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-6 w-6 text-mint-500" />
                        ) : (
                          <Circle className="h-6 w-6 text-ink-300 hover:text-lavender-500" />
                        )}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-xl bg-white px-2.5 py-0.5 text-xs font-extrabold text-ink-900 shadow-soft">
                            {plan.startTime} – {plan.endTime} ({plan.plannedDuration}m)
                          </span>
                          <Badge color={plan.taskType === 'REVISION' ? 'peach' : 'lavender'}>
                            {plan.taskType}
                          </Badge>
                          <Badge color={plan.difficulty === 'HARD' ? 'peach' : plan.difficulty === 'EASY' ? 'mint' : 'cream'}>
                            {plan.difficulty}
                          </Badge>
                          {isMissed && <Badge color="peach">Missed</Badge>}
                        </div>

                        <h3
                          className={cn(
                            'mt-2 font-display text-base font-bold text-ink-900',
                            isDone && 'line-through text-ink-500',
                          )}
                        >
                          {plan.title}
                        </h3>
                        <p className="mt-0.5 text-xs font-semibold text-ink-500">
                          {plan.subject?.name || 'General Study'}
                          {plan.notes ? ` · ${plan.notes}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                      {!isDone && !isMissed && (
                        <Button
                          variant="peach"
                          size="sm"
                          onClick={() => handleMarkMissed(plan)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Missed
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingTask(plan);
                          setTaskModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteTask(plan.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-peach-500" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      <TaskFormModal
        isOpen={taskModalOpen}
        initialData={editingTask}
        defaultDate={selectedDate}
        subjects={subjects}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleSaveTask}
      />

      <TimetableGeneratorModal
        isOpen={generatorOpen}
        subjects={subjects}
        defaultStartDate={todayStr}
        onClose={() => setGeneratorOpen(false)}
        onGenerated={async (result) => {
          setBannerMessage(
            result.partial
              ? `Generated prioritized schedule with ${result.createdTasks.length} session(s). Some lower-priority topics were skipped due to time limits.`
              : `Generated & saved ${result.createdTasks.length} study and revision session(s)!`,
          );
          await loadPlannerData();
        }}
      />
    </div>
  );
};
