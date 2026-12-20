import { useEffect, useState } from 'react';
import { X, BookMarked, Calendar, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button.jsx';
import { extractApiError } from '../../services/axiosClient.js';

const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

export const SubjectFormModal = ({ isOpen, initialData = null, onClose, onSubmit }) => {
  const isEditing = Boolean(initialData?.id);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [examDate, setExamDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(initialData?.name || '');
    setDescription(initialData?.description || '');
    setExamDate(toDateInputValue(initialData?.examDate));
    setError('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Subject name is required.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
        examDate: examDate ? new Date(`${examDate}T00:00:00.000Z`).toISOString() : null,
      });
      onClose();
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to save subject.');
      setError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
    >
      <div
        className="absolute inset-0 bg-ink-900/30 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-lg rounded-3xl border border-lavender-100 bg-white p-6 sm:p-7 shadow-float">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lavender-100 text-lavender-600">
              <BookMarked className="h-5 w-5" />
            </div>
            <div>
              <h2 id="subject-modal-title" className="font-display text-xl font-extrabold text-ink-900">
                {isEditing ? 'Edit Subject' : 'Add New Subject'}
              </h2>
              <p className="text-xs font-semibold text-ink-500">
                Organize your syllabus and study materials by subject
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-ink-500 hover:bg-lavender-50 hover:text-ink-900 cursor-pointer"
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
            <label htmlFor="subject-name" className="block text-xs font-bold text-ink-700">
              Subject Name <span className="text-peach-500">*</span>
            </label>
            <input
              id="subject-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Organic Chemistry, Linear Algebra"
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
            />
          </div>

          <div>
            <label htmlFor="subject-desc" className="block text-xs font-bold text-ink-700">
              Description <span className="text-ink-300">(optional)</span>
            </label>
            <textarea
              id="subject-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Course code, textbook, or key goals for this subject..."
              className="mt-1.5 w-full resize-none rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-medium text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
            />
          </div>

          <div>
            <label
              htmlFor="subject-exam-date"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-700"
            >
              <Calendar className="h-3.5 w-3.5 text-peach-500" />
              Exam Date <span className="text-ink-300">(optional)</span>
            </label>
            <input
              id="subject-exam-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
