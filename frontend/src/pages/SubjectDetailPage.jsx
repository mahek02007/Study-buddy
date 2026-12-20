import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Check,
  X,
} from 'lucide-react';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { SubjectFormModal } from '../components/subjects/SubjectFormModal.jsx';
import {
  createSyllabusTopic,
  deleteStudyMaterial,
  deleteSubject,
  deleteSyllabusTopic,
  fetchSubjectById,
  getMaterialDownloadUrl,
  updateSubject,
  updateSyllabusTopic,
  uploadStudyMaterialPdf,
} from '../services/subjectService.js';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const STATUS_META = {
  NOT_STARTED: { label: 'Pending', badge: 'cream' },
  IN_PROGRESS: { label: 'In Progress', badge: 'lavender' },
  COMPLETED: { label: 'Completed', badge: 'mint' },
};

const formatFileSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatExamDate = (examDate) => {
  if (!examDate) return null;
  const date = new Date(examDate);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

export const SubjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Subject modal
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Add syllabus topic form
  const [chapterInput, setChapterInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [topicDescInput, setTopicDescInput] = useState('');
  const [addingTopic, setAddingTopic] = useState(false);

  // Inline topic edit state
  const [editingTopicId, setEditingTopicId] = useState(null);
  const [editTopicDraft, setEditTopicDraft] = useState({
    chapter: '',
    title: '',
    description: '',
    completionStatus: 'NOT_STARTED',
  });

  // PDF upload state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [expandedMaterialId, setExpandedMaterialId] = useState(null);

  const loadSubject = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchSubjectById(id);
      setSubject(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load subject details.').message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSubject();
  }, [loadSubject]);

  const topics = subject?.syllabusTopics || [];
  const materials = subject?.studyMaterials || [];

  const stats = useMemo(() => {
    const total = topics.length;
    const completed = topics.filter((t) => t.completionStatus === 'COMPLETED').length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, pending: total - completed, percentage };
  }, [topics]);

  const groupedChapters = useMemo(() => {
    const map = new Map();
    for (const topic of topics) {
      const key = topic.chapter?.trim() || 'General Topics';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(topic);
    }
    return Array.from(map.entries());
  }, [topics]);

  const handleUpdateSubject = async (payload) => {
    const updated = await updateSubject(subject.id, payload);
    setSubject((prev) => ({ ...prev, ...updated }));
  };

  const handleDeleteSubject = async () => {
    try {
      await deleteSubject(subject.id);
      navigate('/subjects', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete subject.').message);
    }
  };

  const handleAddTopic = async (e) => {
    e.preventDefault();
    if (!titleInput.trim()) return;
    setAddingTopic(true);
    setError('');
    try {
      const created = await createSyllabusTopic({
        subjectId: subject.id,
        chapter: chapterInput.trim() || null,
        title: titleInput.trim(),
        description: topicDescInput.trim() || null,
        completionStatus: 'NOT_STARTED',
        orderIndex: topics.length,
      });
      setSubject((prev) => ({
        ...prev,
        syllabusTopics: [...(prev.syllabusTopics || []), created],
      }));
      setTitleInput('');
      setTopicDescInput('');
    } catch (err) {
      setError(extractApiError(err, 'Failed to add syllabus topic.').message);
    } finally {
      setAddingTopic(false);
    }
  };

  const handleToggleCompleted = async (topic) => {
    const nextStatus = topic.completionStatus === 'COMPLETED' ? 'NOT_STARTED' : 'COMPLETED';
    try {
      const updated = await updateSyllabusTopic(topic.id, { completionStatus: nextStatus });
      setSubject((prev) => ({
        ...prev,
        syllabusTopics: prev.syllabusTopics.map((t) => (t.id === updated.id ? updated : t)),
      }));
    } catch (err) {
      setError(extractApiError(err, 'Failed to update topic status.').message);
    }
  };

  const handleStatusChange = async (topic, nextStatus) => {
    try {
      const updated = await updateSyllabusTopic(topic.id, { completionStatus: nextStatus });
      setSubject((prev) => ({
        ...prev,
        syllabusTopics: prev.syllabusTopics.map((t) => (t.id === updated.id ? updated : t)),
      }));
    } catch (err) {
      setError(extractApiError(err, 'Failed to update topic status.').message);
    }
  };

  const startEditTopic = (topic) => {
    setEditingTopicId(topic.id);
    setEditTopicDraft({
      chapter: topic.chapter || '',
      title: topic.title,
      description: topic.description || '',
      completionStatus: topic.completionStatus,
    });
  };

  const saveEditTopic = async (topicId) => {
    if (!editTopicDraft.title.trim()) return;
    try {
      const updated = await updateSyllabusTopic(topicId, {
        chapter: editTopicDraft.chapter.trim() || null,
        title: editTopicDraft.title.trim(),
        description: editTopicDraft.description.trim() || null,
        completionStatus: editTopicDraft.completionStatus,
      });
      setSubject((prev) => ({
        ...prev,
        syllabusTopics: prev.syllabusTopics.map((t) => (t.id === updated.id ? updated : t)),
      }));
      setEditingTopicId(null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update syllabus topic.').message);
    }
  };

  const handleDeleteTopic = async (topicId) => {
    try {
      await deleteSyllabusTopic(topicId);
      setSubject((prev) => ({
        ...prev,
        syllabusTopics: prev.syllabusTopics.filter((t) => t.id !== topicId),
      }));
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete topic.').message);
    }
  };

  const handleFileSelected = async (file) => {
    if (!file) return;
    setUploadError('');

    if (!file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf')) {
      setUploadError('Only PDF files (.pdf) are allowed.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('PDF file must be 10 MB or smaller.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadStudyMaterialPdf(subject.id, file, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      });
      setSubject((prev) => ({
        ...prev,
        studyMaterials: [uploaded, ...(prev.studyMaterials || [])],
      }));
      setExpandedMaterialId(uploaded.id);
    } catch (err) {
      setUploadError(extractApiError(err, 'PDF upload failed.').message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    try {
      await deleteStudyMaterial(materialId);
      setSubject((prev) => ({
        ...prev,
        studyMaterials: prev.studyMaterials.filter((m) => m.id !== materialId),
      }));
    } catch (err) {
      setUploadError(extractApiError(err, 'Failed to delete study material.').message);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-40 animate-pulse rounded-xl bg-lavender-100" />
        <Card tone="white" className="h-44 animate-pulse p-6" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Card tone="white" className="h-80 animate-pulse p-6 lg:col-span-7" />
          <Card tone="white" className="h-80 animate-pulse p-6 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!subject) {
    return (
      <Card tone="peach" className="p-8 text-center">
        <p className="font-display text-lg font-bold text-ink-900">
          {error || 'Subject could not be found.'}
        </p>
        <Link to="/subjects" className="mt-4 inline-block">
          <Button variant="secondary">Back to Subjects</Button>
        </Link>
      </Card>
    );
  }

  const examDateFormatted = formatExamDate(subject.examDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/subjects"
          className="inline-flex items-center gap-2 rounded-2xl border border-lavender-100 bg-white px-4 py-2 text-xs font-bold text-ink-700 shadow-soft transition-colors hover:bg-lavender-50"
        >
          <ArrowLeft className="h-4 w-4" />
          All Subjects
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditModalOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit Subject
          </Button>
          <Button variant="peach" size="sm" onClick={handleDeleteSubject}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-sm font-semibold text-ink-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Subject Overview Banner */}
      <Card
        tone="lavender"
        className="border-lavender-200/80 bg-gradient-to-br from-lavender-100/85 via-white to-mint-50/80 p-6 sm:p-7"
      >
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge color="lavender">Subject Workspace</Badge>
              {examDateFormatted && (
                <Badge color="peach">
                  <Calendar className="h-3.5 w-3.5" />
                  Exam: {examDateFormatted}
                </Badge>
              )}
            </div>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-ink-900">
              {subject.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm font-medium text-ink-700">
              {subject.description || 'Add chapters, syllabus topics, and PDF notes below.'}
            </p>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-3xl border border-white bg-white/90 p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-ink-500">
                  Syllabus Progress
                </span>
                <span className="font-display text-2xl font-extrabold text-mint-600">
                  {stats.percentage}%
                </span>
              </div>
              <ProgressBar value={stats.percentage} color="mint" height="lg" className="mt-3" />
              <p className="mt-2.5 text-xs font-semibold text-ink-500">
                {stats.completed} completed · {stats.pending} pending ({stats.total} total topics)
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Syllabus Chapters & Topics */}
        <div className="space-y-5 lg:col-span-7">
          <Card tone="white" className="p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">
              Add Chapter / Syllabus Topic
            </h2>
            <form onSubmit={handleAddTopic} className="mt-4 grid gap-3 sm:grid-cols-12">
              <input
                type="text"
                value={chapterInput}
                onChange={(e) => setChapterInput(e.target.value)}
                placeholder="Chapter (e.g., Chapter 1: Limits)"
                className="sm:col-span-5 rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Topic title *"
                required
                className="sm:col-span-7 rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={topicDescInput}
                onChange={(e) => setTopicDescInput(e.target.value)}
                placeholder="Optional subtopics or notes..."
                className="sm:col-span-9 rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-medium text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none"
              />
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" className="w-full" disabled={addingTopic}>
                  <Plus className="h-4 w-4" />
                  {addingTopic ? 'Adding...' : 'Add Topic'}
                </Button>
              </div>
            </form>
          </Card>

          <Card tone="white" className="p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink-900">
                Syllabus Breakdown ({topics.length})
              </h2>
              <Badge color="mint">{stats.percentage}% Complete</Badge>
            </div>

            {topics.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-lavender-200 bg-lavender-50/40 p-8 text-center">
                <p className="text-sm font-bold text-ink-700">No syllabus topics yet</p>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  Add chapters and topics above to track your study progress.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                {groupedChapters.map(([chapterName, chapterTopics]) => {
                  const doneInChapter = chapterTopics.filter(
                    (t) => t.completionStatus === 'COMPLETED',
                  ).length;
                  return (
                    <div key={chapterName} className="space-y-2.5">
                      <div className="flex items-center justify-between border-b border-lavender-100 pb-2">
                        <h3 className="font-display text-sm font-extrabold text-lavender-600">
                          {chapterName}
                        </h3>
                        <span className="text-xs font-bold text-ink-500">
                          {doneInChapter} / {chapterTopics.length} done
                        </span>
                      </div>

                      <ul className="space-y-2.5">
                        {chapterTopics.map((topic) => {
                          const isCompleted = topic.completionStatus === 'COMPLETED';
                          const isEditing = editingTopicId === topic.id;
                          const statusMeta =
                            STATUS_META[topic.completionStatus] || STATUS_META.NOT_STARTED;

                          if (isEditing) {
                            return (
                              <li
                                key={topic.id}
                                className="rounded-2xl border border-lavender-300 bg-lavender-50/60 p-4 space-y-3"
                              >
                                <div className="grid gap-2 sm:grid-cols-2">
                                  <input
                                    type="text"
                                    value={editTopicDraft.chapter}
                                    onChange={(e) =>
                                      setEditTopicDraft((d) => ({ ...d, chapter: e.target.value }))
                                    }
                                    placeholder="Chapter name"
                                    className="rounded-xl border border-lavender-200 bg-white px-3 py-2 text-xs font-semibold text-ink-900"
                                  />
                                  <input
                                    type="text"
                                    value={editTopicDraft.title}
                                    onChange={(e) =>
                                      setEditTopicDraft((d) => ({ ...d, title: e.target.value }))
                                    }
                                    placeholder="Topic title"
                                    className="rounded-xl border border-lavender-200 bg-white px-3 py-2 text-xs font-semibold text-ink-900"
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={editTopicDraft.description}
                                  onChange={(e) =>
                                    setEditTopicDraft((d) => ({
                                      ...d,
                                      description: e.target.value,
                                    }))
                                  }
                                  placeholder="Description (optional)"
                                  className="w-full rounded-xl border border-lavender-200 bg-white px-3 py-2 text-xs font-medium text-ink-900"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <select
                                    value={editTopicDraft.completionStatus}
                                    onChange={(e) =>
                                      setEditTopicDraft((d) => ({
                                        ...d,
                                        completionStatus: e.target.value,
                                      }))
                                    }
                                    className="rounded-xl border border-lavender-200 bg-white px-3 py-1.5 text-xs font-bold text-ink-700"
                                  >
                                    <option value="NOT_STARTED">Pending</option>
                                    <option value="IN_PROGRESS">In Progress</option>
                                    <option value="COMPLETED">Completed</option>
                                  </select>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => setEditingTopicId(null)}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                      Cancel
                                    </Button>
                                    <Button size="sm" onClick={() => saveEditTopic(topic.id)}>
                                      <Check className="h-3.5 w-3.5" />
                                      Save
                                    </Button>
                                  </div>
                                </div>
                              </li>
                            );
                          }

                          return (
                            <li
                              key={topic.id}
                              className={cn(
                                'flex flex-col gap-3 rounded-2xl border p-3.5 transition-all sm:flex-row sm:items-center sm:justify-between',
                                isCompleted
                                  ? 'border-mint-200 bg-mint-50/70'
                                  : 'border-lavender-100 bg-cream-50/50',
                              )}
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => handleToggleCompleted(topic)}
                                  className="mt-0.5 shrink-0 cursor-pointer"
                                  aria-label={
                                    isCompleted ? 'Mark topic pending' : 'Mark topic completed'
                                  }
                                >
                                  {isCompleted ? (
                                    <CheckCircle2 className="h-5 w-5 text-mint-500" />
                                  ) : topic.completionStatus === 'IN_PROGRESS' ? (
                                    <Clock className="h-5 w-5 text-lavender-500" />
                                  ) : (
                                    <Circle className="h-5 w-5 text-ink-300 hover:text-lavender-500" />
                                  )}
                                </button>

                                <div className="min-w-0">
                                  <p
                                    className={cn(
                                      'text-sm font-bold text-ink-900',
                                      isCompleted && 'line-through text-ink-500',
                                    )}
                                  >
                                    {topic.title}
                                  </p>
                                  {topic.description && (
                                    <p className="mt-0.5 text-xs font-medium text-ink-500">
                                      {topic.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                <select
                                  value={topic.completionStatus}
                                  onChange={(e) => handleStatusChange(topic, e.target.value)}
                                  aria-label={`Status for ${topic.title}`}
                                  className={cn(
                                    'rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer focus:outline-none',
                                    statusMeta.badge === 'mint'
                                      ? 'border-mint-200 bg-mint-100 text-mint-600'
                                      : statusMeta.badge === 'lavender'
                                        ? 'border-lavender-200 bg-lavender-100 text-lavender-600'
                                        : 'border-cream-200 bg-white text-ink-700',
                                  )}
                                >
                                  <option value="NOT_STARTED">Pending</option>
                                  <option value="IN_PROGRESS">In Progress</option>
                                  <option value="COMPLETED">Completed</option>
                                </select>

                                <button
                                  type="button"
                                  onClick={() => startEditTopic(topic)}
                                  className="rounded-lg p-1.5 text-ink-500 hover:bg-white hover:text-lavender-600 cursor-pointer"
                                  aria-label={`Edit ${topic.title}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTopic(topic.id)}
                                  className="rounded-lg p-1.5 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                                  aria-label={`Delete ${topic.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right: PDF Study Materials */}
        <div className="space-y-5 lg:col-span-5">
          <Card tone="peach" className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-peach-500 shadow-soft">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-ink-900">
                  Upload Study Material
                </h2>
                <p className="text-xs font-semibold text-ink-500">
                  PDF only · max 10 MB · text extracted automatically
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
              className="hidden"
              id="pdf-upload-input"
            />

            <label
              htmlFor="pdf-upload-input"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-peach-200 bg-white/85 px-4 py-7 text-center transition-colors hover:border-peach-400 hover:bg-white"
            >
              <FileText className="h-8 w-8 text-peach-500" />
              <p className="mt-2 font-display text-sm font-bold text-ink-900">
                {uploading ? `Uploading & parsing PDF (${uploadProgress}%)...` : 'Drop a PDF here or click to browse'}
              </p>
              <p className="mt-1 text-xs font-medium text-ink-500">
                Stored safely on the backend and indexed for AI tutoring
              </p>
            </label>

            {uploading && <ProgressBar value={uploadProgress || 35} color="peach" className="mt-3" />}

            {uploadError && (
              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-peach-200 bg-white px-3.5 py-2.5 text-xs font-bold text-peach-500">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </Card>

          <Card tone="white" className="p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">
              Uploaded PDFs ({materials.length})
            </h2>

            {materials.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-lavender-200 bg-cream-50/70 p-6 text-center text-xs font-semibold text-ink-500">
                No PDF materials uploaded for this subject yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {materials.map((mat) => {
                  const isExpanded = expandedMaterialId === mat.id;
                  const charCount = mat.extractedText?.length || 0;

                  return (
                    <li
                      key={mat.id}
                      className="rounded-2xl border border-lavender-100 bg-cream-50/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lavender-100 text-lavender-600">
                            <FileText className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink-900">{mat.fileName}</p>
                            <p className="mt-0.5 text-[11px] font-semibold text-ink-500">
                              {formatFileSize(mat.fileSize)} ·{' '}
                              {charCount > 0
                                ? `${charCount.toLocaleString()} chars extracted`
                                : 'No text layer detected'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <a
                            href={getMaterialDownloadUrl(mat.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg p-1.5 text-ink-500 hover:bg-white hover:text-lavender-600"
                            aria-label={`Open ${mat.fileName}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteMaterial(mat.id)}
                            className="rounded-lg p-1.5 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                            aria-label={`Delete ${mat.fileName}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {charCount > 0 && (
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMaterialId(isExpanded ? null : mat.id)
                            }
                            className="inline-flex items-center gap-1 text-xs font-bold text-lavender-600 hover:underline cursor-pointer"
                          >
                            {isExpanded ? (
                              <>
                                Hide extracted text <ChevronUp className="h-3.5 w-3.5" />
                              </>
                            ) : (
                              <>
                                View extracted text <ChevronDown className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>

                          {isExpanded && (
                            <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-lavender-100 bg-white p-3 font-sans text-xs font-medium leading-relaxed text-ink-700">
                              {mat.extractedText.slice(0, 3000)}
                              {mat.extractedText.length > 3000 ? '\n\n... (truncated preview)' : ''}
                            </pre>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <SubjectFormModal
        isOpen={editModalOpen}
        initialData={subject}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleUpdateSubject}
      />
    </div>
  );
};
