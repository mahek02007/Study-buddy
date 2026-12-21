import { useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Trash2,
  AlertCircle,
  CalendarClock,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { useReminders } from '../context/ReminderContext.jsx';
import { fetchSubjects } from '../services/subjectService.js';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const REMINDER_TYPES = [
  { value: 'STUDY', label: 'Study', color: 'lavender' },
  { value: 'REVISION', label: 'Revision', color: 'mint' },
  { value: 'EXAM', label: 'Exam', color: 'peach' },
  { value: 'CUSTOM', label: 'Custom', color: 'cream' },
];

const toLocalDatetimeInput = (dateVal) => {
  const d = dateVal ? new Date(dateVal) : new Date(Date.now() + 60 * 60 * 1000);
  const offsetMs = d.getTimezoneOffset() * 60 * 1000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
};

const formatDateTime = (val) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(val));

export const RemindersPage = () => {
  const {
    reminders,
    loading,
    permissionState,
    requestNotificationPermission,
    addReminder,
    editReminder,
    removeReminder,
  } = useReminders();

  const [subjects, setSubjects] = useState([]);
  const [filter, setFilter] = useState('upcoming'); // 'upcoming' | 'completed' | 'all'

  // Form state (create or edit)
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderType, setReminderType] = useState('STUDY');
  const [subjectId, setSubjectId] = useState('');
  const [reminderTime, setReminderTime] = useState(() => toLocalDatetimeInput());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSubjects()
      .then(setSubjects)
      .catch(() => {});
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setReminderType('STUDY');
    setSubjectId('');
    setReminderTime(toLocalDatetimeInput());
  };

  const startEdit = (rem) => {
    setEditingId(rem.id);
    setTitle(rem.title);
    setDescription(rem.description || '');
    setReminderType(rem.reminderType || 'CUSTOM');
    setSubjectId(rem.subjectId || '');
    setReminderTime(toLocalDatetimeInput(rem.reminderTime));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Please enter a reminder title.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        reminderType,
        subjectId: subjectId || null,
        reminderTime: new Date(reminderTime).toISOString(),
        ...(editingId ? { notified: false } : {}),
      };

      if (editingId) {
        await editReminder(editingId, payload);
      } else {
        await addReminder(payload);
      }
      resetForm();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save reminder.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleComplete = async (rem) => {
    try {
      await editReminder(rem.id, { completed: !rem.completed });
    } catch (err) {
      setError(extractApiError(err, 'Could not update reminder.').message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await removeReminder(id);
      if (editingId === id) resetForm();
    } catch (err) {
      setError(extractApiError(err, 'Could not delete reminder.').message);
    }
  };

  const filteredReminders = reminders.filter((r) => {
    if (filter === 'upcoming') return !r.completed;
    if (filter === 'completed') return r.completed;
    return true;
  });

  const typeMeta = (type) =>
    REMINDER_TYPES.find((t) => t.value === type) || REMINDER_TYPES[3];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Alerts & Deadlines"
        title="Reminders"
        description="Schedule study, revision, exam, and custom reminders with optional browser notifications that trigger across any page."
        showSampleBadge={false}
        actions={
          permissionState !== 'unsupported' && (
            <Button
              variant={permissionState === 'granted' ? 'mint' : 'peach'}
              size="sm"
              onClick={requestNotificationPermission}
              disabled={permissionState === 'granted'}
            >
              <BellRing className="h-4 w-4" />
              {permissionState === 'granted'
                ? 'Browser Notifications On'
                : permissionState === 'denied'
                  ? 'Notifications Blocked in Browser'
                  : 'Enable Browser Notifications'}
            </Button>
          )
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Create / Edit Form */}
        <Card tone="lavender" className="p-6 lg:col-span-5 h-fit">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-ink-900">
              {editingId ? 'Edit Reminder' : 'Create Reminder'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs font-bold text-ink-500 hover:text-ink-900 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="rem-title" className="block text-xs font-bold text-ink-700">
                Title *
              </label>
              <input
                id="rem-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Physics Midterm Exam, Revise Chapter 4"
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-900"
              />
            </div>

            <div>
              <p className="text-xs font-bold text-ink-700">Reminder Type</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {REMINDER_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setReminderType(t.value)}
                    className={cn(
                      'rounded-xl border px-2 py-2 text-xs font-bold transition-all cursor-pointer',
                      reminderType === t.value
                        ? 'border-lavender-500 bg-lavender-500 text-white shadow-soft'
                        : 'border-lavender-200 bg-white text-ink-700 hover:bg-cream-100',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="rem-time" className="block text-xs font-bold text-ink-700">
                Date & Time *
              </label>
              <input
                id="rem-time"
                type="datetime-local"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                required
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-900"
              />
            </div>

            <div>
              <label htmlFor="rem-subject" className="block text-xs font-bold text-ink-700">
                Subject <span className="text-ink-300">(optional)</span>
              </label>
              <select
                id="rem-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-900"
              >
                <option value="">General (no subject)</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rem-desc" className="block text-xs font-bold text-ink-700">
                Notes <span className="text-ink-300">(optional)</span>
              </label>
              <textarea
                id="rem-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Room number, chapters to bring, or focus cue..."
                className="mt-1 w-full resize-none rounded-2xl border border-lavender-200 bg-white px-3.5 py-2 text-sm font-medium text-ink-900"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Add Reminder'}
            </Button>
          </form>
        </Card>

        {/* Right: Upcoming & Completed Reminders List */}
        <Card tone="white" className="p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-peach-100 text-peach-500">
                <Bell className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-ink-900">
                  Your Reminders ({filteredReminders.length})
                </h2>
                <p className="text-xs font-semibold text-ink-500">
                  Saved in PostgreSQL
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-2xl bg-lavender-50 p-1">
              {[
                { key: 'upcoming', label: 'Upcoming' },
                { key: 'completed', label: 'Completed' },
                { key: 'all', label: 'All' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer',
                    filter === tab.key
                      ? 'bg-white text-lavender-600 shadow-soft'
                      : 'text-ink-500',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 animate-pulse rounded-2xl bg-lavender-50" />
              ))}
            </div>
          ) : filteredReminders.length === 0 ? (
            <div className="my-8 rounded-3xl border border-dashed border-lavender-200 bg-cream-50/50 p-8 text-center">
              <CalendarClock className="mx-auto h-8 w-8 text-ink-300" />
              <p className="mt-3 font-display text-base font-bold text-ink-900">
                No {filter !== 'all' ? filter : ''} reminders
              </p>
              <p className="mt-1 text-xs font-medium text-ink-500">
                Add a study, revision, or exam reminder on the left to stay on track.
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {filteredReminders.map((rem) => {
                const meta = typeMeta(rem.reminderType);
                const isOverdue =
                  !rem.completed && new Date(rem.reminderTime).getTime() < Date.now();

                return (
                  <li
                    key={rem.id}
                    className={cn(
                      'flex flex-col gap-3 rounded-3xl border p-4 sm:flex-row sm:items-center sm:justify-between',
                      rem.completed
                        ? 'border-mint-200 bg-mint-50/60'
                        : isOverdue
                          ? 'border-peach-200 bg-peach-50/60'
                          : 'border-lavender-100 bg-cream-50/40',
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleComplete(rem)}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        aria-label={rem.completed ? 'Mark upcoming' : 'Mark completed'}
                      >
                        {rem.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-mint-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-ink-300 hover:text-lavender-500" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge color={meta.color}>{meta.label}</Badge>
                          {rem.subject?.name && <Badge color="cream">{rem.subject.name}</Badge>}
                          {isOverdue && <Badge color="peach">Due / Overdue</Badge>}
                        </div>
                        <p
                          className={cn(
                            'mt-1.5 font-display text-sm sm:text-base font-bold text-ink-900',
                            rem.completed && 'line-through text-ink-500',
                          )}
                        >
                          {rem.title}
                        </p>
                        {rem.description && (
                          <p className="mt-0.5 text-xs font-medium text-ink-600">
                            {rem.description}
                          </p>
                        )}
                        <p className="mt-1 text-xs font-bold text-ink-500">
                          {formatDateTime(rem.reminderTime)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(rem)}
                        className="rounded-xl p-2 text-ink-500 hover:bg-white hover:text-lavender-600 cursor-pointer"
                        aria-label={`Edit ${rem.title}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rem.id)}
                        className="rounded-xl p-2 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                        aria-label={`Delete ${rem.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};
