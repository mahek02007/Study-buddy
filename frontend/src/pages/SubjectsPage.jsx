import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  BookMarked,
  Calendar,
  Pencil,
  Trash2,
  ArrowRight,
  FileText,
  ListChecks,
  AlertCircle,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { SubjectFormModal } from '../components/subjects/SubjectFormModal.jsx';
import {
  createSubject,
  deleteSubject,
  fetchSubjects,
  updateSubject,
} from '../services/subjectService.js';
import { extractApiError } from '../services/axiosClient.js';

const CARD_TONES = ['lavender', 'peach', 'mint', 'cream'];

const formatExamBadge = (examDate) => {
  if (!examDate) return null;
  const date = new Date(examDate);
  if (Number.isNaN(date.getTime())) return null;
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return `Exam: ${formatted}`;
};

export const SubjectsPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchSubjects();
      setSubjects(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load your subjects.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const handleOpenCreate = () => {
    setEditingSubject(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (subject) => {
    setEditingSubject(subject);
    setModalOpen(true);
  };

  const handleSaveSubject = async (payload) => {
    if (editingSubject) {
      const updated = await updateSubject(editingSubject.id, payload);
      setSubjects((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } else {
      const created = await createSubject(payload);
      setSubjects((prev) => [created, ...prev]);
    }
  };

  const handleDelete = async (subject) => {
    setDeletingId(subject.id);
    setError('');
    try {
      await deleteSubject(subject.id);
      setSubjects((prev) => prev.filter((s) => s.id !== subject.id));
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete subject.').message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Curriculum & Materials"
        title="Subjects & Syllabus"
        description="Manage your subjects, track chapter & topic completion, and upload PDF study materials."
        showSampleBadge={false}
        actions={
          <Button onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            Add Subject
          </Button>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-sm font-semibold text-ink-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <Card key={n} tone="white" className="h-56 animate-pulse p-6">
              <div className="h-10 w-10 rounded-2xl bg-lavender-100" />
              <div className="mt-4 h-5 w-2/3 rounded-lg bg-lavender-100" />
              <div className="mt-2 h-4 w-full rounded-lg bg-cream-100" />
              <div className="mt-8 h-3 w-full rounded-full bg-lavender-50" />
            </Card>
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <Card tone="lavender" className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
            <BookMarked className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-extrabold text-ink-900">
            No subjects added yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm font-medium text-ink-700">
            Create your first subject to start adding syllabus chapters, tracking progress, and
            uploading PDF study notes.
          </p>
          <div className="mt-6">
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              Create Your First Subject
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject, idx) => {
            const tone = CARD_TONES[idx % CARD_TONES.length];
            const stats = subject.syllabusStats || {
              totalTopics: 0,
              completedTopics: 0,
              completionPercentage: 0,
            };
            const examLabel = formatExamBadge(subject.examDate);

            return (
              <Card key={subject.id} tone={tone} hover className="flex flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
                    <BookMarked className="h-5 w-5" />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(subject)}
                      className="rounded-xl bg-white/80 p-2 text-ink-700 shadow-soft transition-colors hover:bg-white hover:text-lavender-600 cursor-pointer"
                      aria-label={`Edit ${subject.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(subject)}
                      disabled={deletingId === subject.id}
                      className="rounded-xl bg-white/80 p-2 text-ink-700 shadow-soft transition-colors hover:bg-white hover:text-peach-500 cursor-pointer disabled:opacity-50"
                      aria-label={`Delete ${subject.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <Link to={`/subjects/${subject.id}`} className="group mt-4 block">
                  <h2 className="font-display text-xl font-extrabold text-ink-900 group-hover:text-lavender-600 transition-colors">
                    {subject.name}
                  </h2>
                </Link>

                <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs sm:text-sm font-medium text-ink-700">
                  {subject.description || 'No description added yet.'}
                </p>

                {examLabel && (
                  <div className="mt-3">
                    <Badge color="peach">
                      <Calendar className="h-3 w-3" />
                      {examLabel}
                    </Badge>
                  </div>
                )}

                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-ink-500">Syllabus completion</span>
                    <span className="text-ink-900">{stats.completionPercentage}%</span>
                  </div>
                  <ProgressBar
                    value={stats.completionPercentage}
                    color={tone === 'peach' ? 'peach' : tone === 'mint' ? 'mint' : 'lavender'}
                  />
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/70 pt-4">
                  <div className="flex items-center gap-3 text-xs font-bold text-ink-700">
                    <span className="inline-flex items-center gap-1">
                      <ListChecks className="h-3.5 w-3.5 text-lavender-600" />
                      {stats.completedTopics}/{stats.totalTopics} topics
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5 text-mint-600" />
                      {subject._count?.studyMaterials ?? 0} PDFs
                    </span>
                  </div>

                  <Link
                    to={`/subjects/${subject.id}`}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-lavender-600 hover:underline"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <SubjectFormModal
        isOpen={modalOpen}
        initialData={editingSubject}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveSubject}
      />
    </div>
  );
};
