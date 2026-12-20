import { useEffect, useState } from 'react';
import { X, CalendarDays, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button.jsx';
import { extractApiError } from '../../services/axiosClient.js';

const toDateStr = (val) => {
  if (!val) return new Date().toISOString().slice(0, 10);
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  return new Date(val).toISOString().slice(0, 10);
};

export const TaskFormModal = ({
  isOpen,
  initialData = null,
  defaultDate,
  subjects = [],
  onClose,
  onSubmit,
}) => {
  const isEditing = Boolean(initialData?.id);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [plannedDuration, setPlannedDuration] = useState(60);
  const [taskType, setTaskType] = useState('STUDY');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [priority, setPriority] = useState(2);
  const [status, setStatus] = useState('PLANNED');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialData?.title || '');
    setSubjectId(initialData?.subjectId || '');
    setDate(toDateStr(initialData?.date || defaultDate));
    setStartTime(initialData?.startTime || '09:00');
    setPlannedDuration(initialData?.plannedDuration || 60);
    setTaskType(initialData?.taskType || 'STUDY');
    setDifficulty(initialData?.difficulty || 'MEDIUM');
    setPriority(initialData?.priority || 2);
    setStatus(initialData?.status || 'PLANNED');
    setNotes(initialData?.notes || '');
    setError('');
  }, [isOpen, initialData, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Please enter a study task title.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        subjectId: subjectId || null,
        date,
        startTime,
        plannedDuration: Number(plannedDuration),
        taskType,
        difficulty,
        priority: Number(priority),
        status,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save study session.').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-ink-900/30 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-lavender-100 bg-white p-6 shadow-float">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lavender-100 text-lavender-600">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink-900">
                {isEditing ? 'Edit Study Session' : 'Add Study Session'}
              </h2>
              <p className="text-xs font-semibold text-ink-500">
                Overlapping time slots are automatically prevented
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-ink-500 hover:bg-lavender-50 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-peach-200 bg-peach-50 px-3.5 py-2.5 text-xs font-bold text-ink-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-bold text-ink-700">
              Session Title *
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Practice Calculus Integrals"
              className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="task-subject" className="block text-xs font-bold text-ink-700">
                Subject
              </label>
              <select
                id="task-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
              >
                <option value="">General / Unassigned</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-type" className="block text-xs font-bold text-ink-700">
                Session Type
              </label>
              <select
                id="task-type"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
              >
                <option value="STUDY">Study</option>
                <option value="REVISION">Revision</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="task-date" className="block text-xs font-bold text-ink-700">
                Date
              </label>
              <input
                id="task-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="task-start" className="block text-xs font-bold text-ink-700">
                Start Time
              </label>
              <input
                id="task-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="task-duration" className="block text-xs font-bold text-ink-700">
                Duration (min)
              </label>
              <input
                id="task-duration"
                type="number"
                min="10"
                max="360"
                step="5"
                value={plannedDuration}
                onChange={(e) => setPlannedDuration(e.target.value)}
                required
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="task-diff" className="block text-xs font-bold text-ink-700">
                Difficulty
              </label>
              <select
                id="task-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-bold text-ink-700">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900"
              >
                <option value={3}>High</option>
                <option value={2}>Medium</option>
                <option value={1}>Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-status" className="block text-xs font-bold text-ink-700">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3 py-2.5 text-sm font-semibold text-ink-900"
              >
                <option value="PLANNED">Planned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="MISSED">Missed</option>
                <option value="SKIPPED">Skipped</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="task-notes" className="block text-xs font-bold text-ink-700">
              Notes (optional)
            </label>
            <textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pages to cover or practice goals..."
              className="mt-1 w-full resize-none rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2 text-sm font-medium text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Session'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
