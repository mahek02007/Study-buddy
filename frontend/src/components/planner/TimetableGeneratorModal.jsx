import { useEffect, useState } from 'react';
import {
  Sparkles,
  X,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
} from 'lucide-react';
import { Button } from '../common/Button.jsx';
import { Badge } from '../common/Badge.jsx';
import { fetchSubjectById } from '../../services/subjectService.js';
import { generateTimetable } from '../../services/plannerService.js';
import { extractApiError } from '../../services/axiosClient.js';
import { cn } from '../../utils/cn.js';

const PREFERRED_TIMES = [
  { value: 'MORNING', label: 'Morning (08:30)' },
  { value: 'AFTERNOON', label: 'Afternoon (14:00)' },
  { value: 'EVENING', label: 'Evening (17:30)' },
  { value: 'NIGHT', label: 'Night (20:30)' },
  { value: 'CUSTOM', label: 'Custom Time' },
];

const DIFFICULTY_MINUTES = { EASY: 45, MEDIUM: 60, HARD: 90 };

export const TimetableGeneratorModal = ({
  isOpen,
  subjects = [],
  defaultStartDate,
  onClose,
  onGenerated,
}) => {
  const [startDate, setStartDate] = useState(
    defaultStartDate || new Date().toISOString().slice(0, 10),
  );
  const [daysAvailable, setDaysAvailable] = useState(7);
  const [dailyHours, setDailyHours] = useState(3);
  const [preferredTime, setPreferredTime] = useState('MORNING');
  const [customStartTime, setCustomStartTime] = useState('09:00');
  const [includeRevisions, setIncludeRevisions] = useState(true);
  const [replaceExistingPlanned, setReplaceExistingPlanned] = useState(false);

  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [items, setItems] = useState([]);

  // Custom inline topic inputs
  const [customSubjectName, setCustomSubjectName] = useState('');
  const [customTopicTitle, setCustomTopicTitle] = useState('');
  const [customExamDate, setCustomExamDate] = useState('');
  const [customDifficulty, setCustomDifficulty] = useState('MEDIUM');
  const [customPriority, setCustomPriority] = useState(2);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [insufficientInfo, setInsufficientInfo] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setStartDate(defaultStartDate || new Date().toISOString().slice(0, 10));
    setError('');
    setInsufficientInfo(null);
  }, [isOpen, defaultStartDate]);

  if (!isOpen) return null;

  const handleLoadSubjectTopics = async (subjectId) => {
    setSelectedSubjectId(subjectId);
    if (!subjectId) return;
    setLoadingTopics(true);
    setError('');
    try {
      const subjectDetail = await fetchSubjectById(subjectId);
      const pendingTopics = (subjectDetail.syllabusTopics || []).filter(
        (t) => t.completionStatus !== 'COMPLETED',
      );
      const examDateStr = subjectDetail.examDate
        ? new Date(subjectDetail.examDate).toISOString().slice(0, 10)
        : '';

      if (pendingTopics.length === 0) {
        setItems((prev) => {
          if (prev.some((i) => i.subjectId === subjectDetail.id && !i.syllabusTopicId)) return prev;
          return [
            ...prev,
            {
              key: `sub-${subjectDetail.id}`,
              subjectId: subjectDetail.id,
              subjectName: subjectDetail.name,
              syllabusTopicId: null,
              title: `${subjectDetail.name} Core Practice`,
              examDate: examDateStr,
              difficulty: 'MEDIUM',
              priority: 2,
              estimatedMinutes: 60,
            },
          ];
        });
      } else {
        setItems((prev) => {
          const existingTopicIds = new Set(prev.map((i) => i.syllabusTopicId).filter(Boolean));
          const additions = pendingTopics
            .filter((t) => !existingTopicIds.has(t.id))
            .map((t) => ({
              key: `topic-${t.id}`,
              subjectId: subjectDetail.id,
              subjectName: subjectDetail.name,
              syllabusTopicId: t.id,
              title: t.title,
              examDate: examDateStr,
              difficulty: t.difficulty || 'MEDIUM',
              priority: 2,
              estimatedMinutes: DIFFICULTY_MINUTES[t.difficulty || 'MEDIUM'] || 60,
            }));
          return [...prev, ...additions];
        });
      }
      setInsufficientInfo(null);
    } catch (err) {
      setError(extractApiError(err, 'Could not load topics for that subject.').message);
    } finally {
      setLoadingTopics(false);
    }
  };

  const handleAddCustomItem = () => {
    if (!customTopicTitle.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        key: `custom-${Date.now()}`,
        subjectId: null,
        subjectName: customSubjectName.trim() || 'General',
        syllabusTopicId: null,
        title: customTopicTitle.trim(),
        examDate: customExamDate || '',
        difficulty: customDifficulty,
        priority: Number(customPriority),
        estimatedMinutes: DIFFICULTY_MINUTES[customDifficulty] || 60,
      },
    ]);
    setCustomTopicTitle('');
    setInsufficientInfo(null);
  };

  const updateItem = (key, patch) => {
    setItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
    setInsufficientInfo(null);
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
    setInsufficientInfo(null);
  };

  const runGenerator = async (allowPartial = false) => {
    setError('');
    if (items.length === 0) {
      setError('Select a subject with topics or add at least one topic to schedule.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        startDate,
        daysAvailable: Number(daysAvailable),
        dailyHours: Number(dailyHours),
        preferredTime,
        ...(preferredTime === 'CUSTOM' ? { preferredStartTime: customStartTime } : {}),
        includeRevisions,
        replaceExistingPlanned,
        allowPartial,
        items: items.map((item) => ({
          subjectId: item.subjectId || null,
          subjectName: item.subjectName || undefined,
          examDate: item.examDate || null,
          syllabusTopicId: item.syllabusTopicId || null,
          title: item.title,
          difficulty: item.difficulty,
          priority: Number(item.priority),
          estimatedMinutes: Number(item.estimatedMinutes),
        })),
      };

      const result = await generateTimetable(payload);
      if (!result.generated) {
        setInsufficientInfo(result.capacityAnalysis);
        return;
      }

      onGenerated(result);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to generate timetable.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const totalEstHours = (
    items.reduce((sum, i) => sum + Number(i.estimatedMinutes || 60), 0) / 60
  ).toFixed(1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-ink-900/35 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-lavender-100 bg-white shadow-float">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-lavender-100 bg-lavender-50/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink-900">
                Smart Timetable Generator
              </h2>
              <p className="text-xs font-semibold text-ink-500">
                Prioritizes difficult topics & approaching exams with revision blocks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-ink-500 hover:bg-white cursor-pointer"
            aria-label="Close generator"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-xs sm:text-sm font-bold text-ink-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Insufficient time alert */}
          {insufficientInfo && (
            <div className="rounded-3xl border-2 border-peach-200 bg-peach-50 p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-peach-500 shadow-soft">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold text-ink-900">
                    Available Time Is Insufficient for Full Syllabus
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-ink-700">
                    {insufficientInfo.message}
                  </p>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-2xl bg-white/90 p-3">
                  <p className="text-[11px] font-bold uppercase text-ink-500">Required Time</p>
                  <p className="font-display text-lg font-extrabold text-ink-900">
                    {(insufficientInfo.requiredMinutes / 60).toFixed(1)} hrs
                  </p>
                </div>
                <div className="rounded-2xl bg-white/90 p-3">
                  <p className="text-[11px] font-bold uppercase text-ink-500">Available Time</p>
                  <p className="font-display text-lg font-extrabold text-ink-900">
                    {(insufficientInfo.availableMinutes / 60).toFixed(1)} hrs
                  </p>
                </div>
                <div className="rounded-2xl bg-white/90 p-3">
                  <p className="text-[11px] font-bold uppercase text-peach-500">Shortfall</p>
                  <p className="font-display text-lg font-extrabold text-peach-500">
                    {(insufficientInfo.deficitMinutes / 60).toFixed(1)} hrs
                  </p>
                </div>
              </div>

              {insufficientInfo.recommendations?.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-xs font-semibold text-ink-700">
                  {insufficientInfo.recommendations.map((rec) => (
                    <li key={rec}>{rec}</li>
                  ))}
                </ul>
              )}

              {insufficientInfo.unscheduledTopics?.length > 0 && (
                <div className="rounded-2xl bg-white/80 p-3 text-xs">
                  <p className="font-bold text-ink-900">
                    Topics that wouldn’t fit ({insufficientInfo.unscheduledTopics.length}):
                  </p>
                  <p className="mt-1 font-medium text-ink-700">
                    {insufficientInfo.unscheduledTopics.map((t) => t.title).join(', ')}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setDailyHours(insufficientInfo.recommendedDailyHours);
                    setInsufficientInfo(null);
                  }}
                >
                  Adjust to {insufficientInfo.recommendedDailyHours} hrs/day
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setDaysAvailable(Math.min(60, insufficientInfo.recommendedDays));
                    setInsufficientInfo(null);
                  }}
                >
                  Extend to {Math.min(60, insufficientInfo.recommendedDays)} days
                </Button>
                <Button
                  size="sm"
                  variant="peach"
                  onClick={() => runGenerator(true)}
                  disabled={submitting}
                >
                  Schedule Top-Priority Topics Only
                </Button>
              </div>
            </div>
          )}

          {/* Step 1: Time & Preferences */}
          <div className="rounded-3xl border border-lavender-100 bg-cream-50/60 p-5 space-y-4">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-lavender-600">
              1. Schedule Availability & Preferences
            </h3>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="gen-start" className="block text-xs font-bold text-ink-700">
                  Start Date
                </label>
                <input
                  id="gen-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setInsufficientInfo(null);
                  }}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-sm font-semibold text-ink-900"
                />
              </div>

              <div>
                <label htmlFor="gen-days" className="block text-xs font-bold text-ink-700">
                  Days Available
                </label>
                <input
                  id="gen-days"
                  type="number"
                  min="1"
                  max="60"
                  value={daysAvailable}
                  onChange={(e) => {
                    setDaysAvailable(e.target.value);
                    setInsufficientInfo(null);
                  }}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-sm font-semibold text-ink-900"
                />
              </div>

              <div>
                <label htmlFor="gen-hours" className="block text-xs font-bold text-ink-700">
                  Daily Study Hours
                </label>
                <input
                  id="gen-hours"
                  type="number"
                  min="0.5"
                  max="16"
                  step="0.5"
                  value={dailyHours}
                  onChange={(e) => {
                    setDailyHours(e.target.value);
                    setInsufficientInfo(null);
                  }}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-sm font-semibold text-ink-900"
                />
              </div>

              <div>
                <label htmlFor="gen-pref" className="block text-xs font-bold text-ink-700">
                  Preferred Study Time
                </label>
                <select
                  id="gen-pref"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-sm font-semibold text-ink-900"
                >
                  {PREFERRED_TIMES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              {preferredTime === 'CUSTOM' && (
                <div className="flex items-center gap-2">
                  <label htmlFor="gen-custom-time" className="text-xs font-bold text-ink-700">
                    Start at:
                  </label>
                  <input
                    id="gen-custom-time"
                    type="time"
                    value={customStartTime}
                    onChange={(e) => setCustomStartTime(e.target.value)}
                    className="rounded-xl border border-lavender-200 bg-white px-2.5 py-1 text-xs font-bold"
                  />
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRevisions}
                  onChange={(e) => {
                    setIncludeRevisions(e.target.checked);
                    setInsufficientInfo(null);
                  }}
                  className="h-4 w-4 accent-lavender-500"
                />
                Include spaced revision sessions
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceExistingPlanned}
                  onChange={(e) => {
                    setReplaceExistingPlanned(e.target.checked);
                    setInsufficientInfo(null);
                  }}
                  className="h-4 w-4 accent-peach-500"
                />
                Replace existing planned slots in this range
              </label>
            </div>
          </div>

          {/* Step 2: Select Subjects / Topics */}
          <div className="rounded-3xl border border-lavender-100 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-mint-600">
                  2. Subjects & Syllabus Topics ({items.length})
                </h3>
                <p className="text-xs font-medium text-ink-500">
                  Import pending topics from your Subjects or add custom topics below
                </p>
              </div>
              <Badge color="lavender">
                <Clock className="h-3.5 w-3.5" />
                Study estimate: {totalEstHours}h (+ revisions)
              </Badge>
            </div>

            {/* Import from saved subjects */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedSubjectId}
                onChange={(e) => handleLoadSubjectTopics(e.target.value)}
                disabled={loadingTopics}
                aria-label="Import topics from a subject"
                className="flex-1 min-w-[220px] rounded-2xl border border-lavender-200 bg-lavender-50/40 px-3.5 py-2.5 text-sm font-semibold text-ink-900"
              >
                <option value="">
                  {loadingTopics ? 'Loading topics...' : '+ Import pending topics from a Subject...'}
                </option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.syllabusStats?.pendingTopics ?? 0} pending topics)
                  </option>
                ))}
              </select>
            </div>

            {/* Add custom topic row */}
            <div className="grid gap-2 rounded-2xl border border-lavender-100 bg-cream-50/60 p-3 sm:grid-cols-12">
              <input
                type="text"
                value={customSubjectName}
                onChange={(e) => setCustomSubjectName(e.target.value)}
                placeholder="Subject (e.g., Physics)"
                className="sm:col-span-3 rounded-xl border border-lavender-200 bg-white px-3 py-2 text-xs font-semibold"
              />
              <input
                type="text"
                value={customTopicTitle}
                onChange={(e) => setCustomTopicTitle(e.target.value)}
                placeholder="Custom topic title..."
                className="sm:col-span-4 rounded-xl border border-lavender-200 bg-white px-3 py-2 text-xs font-semibold"
              />
              <input
                type="date"
                value={customExamDate}
                onChange={(e) => setCustomExamDate(e.target.value)}
                title="Optional exam date"
                className="sm:col-span-2 rounded-xl border border-lavender-200 bg-white px-2 py-2 text-xs font-semibold"
              />
              <select
                value={customDifficulty}
                onChange={(e) => setCustomDifficulty(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-lavender-200 bg-white px-2 py-2 text-xs font-bold"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
              <Button
                type="button"
                size="sm"
                onClick={handleAddCustomItem}
                className="sm:col-span-1"
                aria-label="Add custom topic"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {/* Selected topics table/list */}
            {items.length > 0 && (
              <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li
                    key={item.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lavender-100 bg-cream-50/40 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs sm:text-sm font-bold text-ink-900">
                        {item.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-ink-500">
                        <span>{item.subjectName || 'General'}</span>
                        {item.examDate && (
                          <span className="inline-flex items-center gap-1 text-peach-500">
                            <Calendar className="h-3 w-3" />
                            Exam: {item.examDate}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={item.difficulty}
                        onChange={(e) =>
                          updateItem(item.key, {
                            difficulty: e.target.value,
                            estimatedMinutes: DIFFICULTY_MINUTES[e.target.value] || 60,
                          })
                        }
                        aria-label={`Difficulty for ${item.title}`}
                        className={cn(
                          'rounded-xl border px-2 py-1 text-[11px] font-bold',
                          item.difficulty === 'HARD'
                            ? 'border-peach-200 bg-peach-50 text-peach-500'
                            : item.difficulty === 'EASY'
                              ? 'border-mint-200 bg-mint-50 text-mint-600'
                              : 'border-lavender-200 bg-lavender-50 text-lavender-600',
                        )}
                      >
                        <option value="EASY">Easy</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HARD">Hard</option>
                      </select>

                      <select
                        value={item.priority}
                        onChange={(e) => updateItem(item.key, { priority: Number(e.target.value) })}
                        aria-label={`Priority for ${item.title}`}
                        className="rounded-xl border border-lavender-200 bg-white px-2 py-1 text-[11px] font-bold text-ink-700"
                      >
                        <option value={3}>High Prio</option>
                        <option value={2}>Med Prio</option>
                        <option value={1}>Low Prio</option>
                      </select>

                      <input
                        type="number"
                        min="15"
                        max="360"
                        step="15"
                        value={item.estimatedMinutes}
                        onChange={(e) =>
                          updateItem(item.key, { estimatedMinutes: Number(e.target.value) })
                        }
                        aria-label={`Minutes for ${item.title}`}
                        className="w-16 rounded-xl border border-lavender-200 bg-white px-2 py-1 text-center text-[11px] font-bold"
                      />
                      <span className="text-[11px] font-semibold text-ink-500">m</span>

                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="rounded-lg p-1 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-lavender-100 bg-cream-50/70 px-6 py-4">
          <p className="text-xs font-semibold text-ink-500">
            Total window capacity:{' '}
            <strong className="text-ink-900">
              {(Number(daysAvailable) * Number(dailyHours)).toFixed(1)} hrs
            </strong>
          </p>
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={() => runGenerator(false)} disabled={submitting}>
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Generating...' : 'Generate Timetable'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
