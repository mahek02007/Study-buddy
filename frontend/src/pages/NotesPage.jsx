import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  NotebookPen,
  Sparkles,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
  BookOpen,
  Lightbulb,
  FlaskConical,
  BookmarkCheck,
  FileText,
  Pencil,
  Eye,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { fetchSubjectById, fetchSubjects } from '../services/subjectService.js';
import {
  createNote,
  deleteNote,
  fetchNotes,
  generateAndSaveNote,
  updateNote,
} from '../services/noteService.js';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const NOTE_STYLES = [
  { value: 'CONCISE', label: 'Short & Concise' },
  { value: 'DETAILED', label: 'Detailed Study Guide' },
  { value: 'EXAM_CHEATSHEET', label: 'Exam Cheat Sheet' },
];

const formatDateShort = (val) => {
  if (!val) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(val));
};

export const NotesPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // List filters
  const [subjectFilter, setSubjectFilter] = useState('');
  const [query, setQuery] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [viewMode, setViewMode] = useState('structured'); // 'structured' | 'edit'

  // AI Generator state
  const [genOpen, setGenOpen] = useState(false);
  const [genSubjectId, setGenSubjectId] = useState('');
  const [genSubjectDetail, setGenSubjectDetail] = useState(null);
  const [genTopicId, setGenTopicId] = useState('');
  const [genMaterialId, setGenMaterialId] = useState('');
  const [genTopicTitle, setGenTopicTitle] = useState('');
  const [genStyle, setGenStyle] = useState('CONCISE');
  const [generating, setGenerating] = useState(false);

  // Active note editor draft
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubjectId, setDraftSubjectId] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subList, noteList] = await Promise.all([fetchSubjects(), fetchNotes()]);
      setSubjects(subList);
      setNotes(noteList);
      if (subList.length > 0) {
        setGenSubjectId((prev) => prev || subList[0].id);
      }
      if (noteList.length > 0) {
        setSelectedNoteId((prev) => prev || noteList[0].id);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load your notes.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!genSubjectId) {
      setGenSubjectDetail(null);
      return;
    }
    let active = true;
    setGenTopicId('');
    setGenMaterialId('');
    fetchSubjectById(genSubjectId)
      .then((detail) => {
        if (active) setGenSubjectDetail(detail);
      })
      .catch(() => {
        if (active) setGenSubjectDetail(null);
      });
    return () => {
      active = false;
    };
  }, [genSubjectId]);

  const activeNote = notes.find((n) => n.id === selectedNoteId) || null;

  useEffect(() => {
    if (!activeNote) return;
    setDraftTitle(activeNote.title || '');
    setDraftSubjectId(activeNote.subjectId || '');
    setDraftContent(activeNote.content || '');
    setSavedNotice(false);
    if (!activeNote.isAiGenerated) {
      setViewMode('edit');
    }
  }, [activeNote]);

  const filteredNotes = notes.filter((n) => {
    const matchesSubject = !subjectFilter || n.subjectId === subjectFilter;
    const q = query.toLowerCase();
    const matchesSearch =
      !q ||
      n.title.toLowerCase().includes(q) ||
      (n.topicTitle || '').toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q);
    return matchesSubject && matchesSearch;
  });

  const handleCreateBlankNote = async () => {
    setError('');
    const targetSubjectId = subjectFilter || subjects[0]?.id;
    if (!targetSubjectId) {
      setError('Please create a subject first in Subjects & Syllabus.');
      return;
    }
    try {
      const created = await createNote({
        subjectId: targetSubjectId,
        title: 'Untitled Study Note',
        content: 'Write your definitions, key concepts, and examples here...',
        isAiGenerated: false,
      });
      setNotes((prev) => [created, ...prev]);
      setSelectedNoteId(created.id);
      setViewMode('edit');
    } catch (err) {
      setError(extractApiError(err, 'Could not create note.').message);
    }
  };

  const handleGenerateAiNote = async (e) => {
    e.preventDefault();
    setError('');
    if (!genSubjectId) {
      setError('Please select a subject to generate notes.');
      return;
    }
    setGenerating(true);
    try {
      const created = await generateAndSaveNote({
        subjectId: genSubjectId,
        syllabusTopicId: genTopicId || null,
        materialId: genMaterialId || null,
        topicTitle: genTopicTitle.trim() || null,
        style: genStyle,
      });
      setNotes((prev) => [created, ...prev]);
      setSelectedNoteId(created.id);
      setViewMode('structured');
      setGenOpen(false);
      setGenTopicTitle('');
    } catch (err) {
      setError(extractApiError(err, 'Failed to generate AI notes.').message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveNote = async () => {
    if (!activeNote) return;
    setError('');
    setSaving(true);
    try {
      const updated = await updateNote(activeNote.id, {
        title: draftTitle.trim() || activeNote.title,
        subjectId: draftSubjectId || activeNote.subjectId,
        content: draftContent,
      });
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setError(extractApiError(err, 'Failed to save note changes.').message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (id) => {
    setError('');
    try {
      await deleteNote(id);
      const remaining = notes.filter((n) => n.id !== id);
      setNotes(remaining);
      if (selectedNoteId === id) {
        setSelectedNoteId(remaining[0]?.id || null);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete note.').message);
    }
  };

  const genTopics = genSubjectDetail?.syllabusTopics || [];
  const genMaterials = (genSubjectDetail?.studyMaterials || []).filter((m) =>
    Boolean(m.extractedText && m.extractedText.trim()),
  );

  const hasStructuredSections =
    activeNote &&
    ((Array.isArray(activeNote.keyConcepts) && activeNote.keyConcepts.length > 0) ||
      (Array.isArray(activeNote.definitions) && activeNote.definitions.length > 0) ||
      (Array.isArray(activeNote.examples) && activeNote.examples.length > 0) ||
      (Array.isArray(activeNote.formulas) && activeNote.formulas.length > 0));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Knowledge Vault"
        title="AI Notes & Summaries"
        description="Generate structured revision notes from topics or uploaded PDFs with highlighted concepts, definitions, examples, and formulas."
        showSampleBadge={false}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={handleCreateBlankNote}>
              <Plus className="h-4 w-4" />
              New Manual Note
            </Button>
            <Button size="sm" onClick={() => setGenOpen((o) => !o)}>
              <Sparkles className="h-4 w-4" />
              {genOpen ? 'Close AI Generator' : 'Generate AI Notes'}
            </Button>
          </>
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

      {/* Collapsible AI Notes Generator */}
      {genOpen && (
        <Card tone="lavender" className="p-6">
          <div className="flex items-center gap-3 border-b border-lavender-200/70 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink-900">
                Generate AI Revision Notes
              </h2>
              <p className="text-xs font-semibold text-ink-500">
                Saved directly to PostgreSQL under your selected subject
              </p>
            </div>
          </div>

          {subjects.length === 0 ? (
            <div className="mt-4 text-center">
              <p className="text-sm font-semibold text-ink-700">
                Create a subject first to link and save your generated notes.
              </p>
              <Link to="/subjects" className="mt-3 inline-block">
                <Button size="sm">Go to Subjects & Syllabus</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleGenerateAiNote} className="mt-4 grid gap-4 md:grid-cols-12">
              <div className="md:col-span-4">
                <label htmlFor="note-gen-subject" className="block text-xs font-bold text-ink-700">
                  Subject *
                </label>
                <select
                  id="note-gen-subject"
                  value={genSubjectId}
                  onChange={(e) => setGenSubjectId(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-900"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label htmlFor="note-gen-topic" className="block text-xs font-bold text-ink-700">
                  Syllabus Topic
                </label>
                <select
                  id="note-gen-topic"
                  value={genTopicId}
                  onChange={(e) => setGenTopicId(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-900"
                >
                  <option value="">
                    {genTopics.length > 0 ? 'Optional: choose topic...' : 'No saved topics'}
                  </option>
                  {genTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.chapter ? `${t.chapter} — ${t.title}` : t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label htmlFor="note-gen-pdf" className="block text-xs font-bold text-ink-700">
                  Uploaded PDF Material
                </label>
                <select
                  id="note-gen-pdf"
                  value={genMaterialId}
                  onChange={(e) => setGenMaterialId(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-900"
                >
                  <option value="">
                    {genMaterials.length > 0 ? 'Auto / All subject PDFs' : 'No PDFs uploaded'}
                  </option>
                  {genMaterials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fileName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-6">
                <label htmlFor="note-gen-custom" className="block text-xs font-bold text-ink-700">
                  Topic Focus <span className="text-ink-300">(optional if topic/PDF selected)</span>
                </label>
                <input
                  id="note-gen-custom"
                  type="text"
                  value={genTopicTitle}
                  onChange={(e) => setGenTopicTitle(e.target.value)}
                  placeholder="e.g., Thermodynamics Laws, Neural Networks..."
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-900"
                />
              </div>

              <div className="md:col-span-3">
                <label htmlFor="note-gen-style" className="block text-xs font-bold text-ink-700">
                  Note Style
                </label>
                <select
                  id="note-gen-style"
                  value={genStyle}
                  onChange={(e) => setGenStyle(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-900"
                >
                  {NOTE_STYLES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 flex items-end">
                <Button type="submit" className="w-full" disabled={generating}>
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate & Save
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Main Split View: Saved Notes List + Reader/Editor */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left List */}
        <div className="space-y-4 lg:col-span-4">
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved notes..."
                className="w-full rounded-2xl border border-lavender-200 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-ink-900 focus:border-lavender-500 focus:outline-none"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter notes by subject"
              className="w-full rounded-2xl border border-lavender-200 bg-white px-3.5 py-2 text-xs font-bold text-ink-700"
            >
              <option value="">All Subjects ({notes.length})</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <Card key={n} tone="white" className="h-24 animate-pulse p-4" />
              ))}
            </div>
          ) : filteredNotes.length === 0 ? (
            <Card tone="cream" className="p-6 text-center text-xs font-semibold text-ink-500">
              No saved notes found. Generate AI notes or create a manual note above!
            </Card>
          ) : (
            <div className="max-h-[600px] space-y-3 overflow-y-auto pr-1">
              {filteredNotes.map((note) => {
                const isActive = activeNote?.id === note.id;
                return (
                  <div
                    key={note.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedNoteId(note.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNoteId(note.id);
                      }
                    }}
                    className={cn(
                      'rounded-3xl border p-4 text-left transition-all cursor-pointer',
                      isActive
                        ? 'border-lavender-400 bg-lavender-50 shadow-card'
                        : 'border-lavender-100 bg-white hover:border-lavender-200',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge color="lavender">{note.subject?.name || 'Subject'}</Badge>
                        {note.isAiGenerated && <Badge color="mint">AI</Badge>}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNote(note.id);
                        }}
                        className="rounded-lg p-1 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                        aria-label={`Delete ${note.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-bold text-ink-900 line-clamp-1">
                      {note.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs font-medium text-ink-500">
                      {note.summary || note.content}
                    </p>
                    <p className="mt-2 text-[10px] font-bold text-ink-300">
                      {formatDateShort(note.updatedAt)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Reader / Editor */}
        <Card tone="white" className="flex flex-col p-6 lg:col-span-8 min-h-[520px]">
          {activeNote ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-100 text-mint-600">
                    <NotebookPen className="h-4.5 w-4.5" />
                  </div>
                  <select
                    value={draftSubjectId}
                    onChange={(e) => setDraftSubjectId(e.target.value)}
                    aria-label="Note subject"
                    className="rounded-xl border border-lavender-200 bg-lavender-50/50 px-3 py-1.5 text-xs font-bold text-ink-700"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {activeNote.material?.fileName && (
                    <Badge color="peach">
                      <FileText className="h-3 w-3" />
                      {activeNote.material.fileName}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasStructuredSections && (
                    <div className="inline-flex rounded-xl bg-lavender-50 p-1">
                      <button
                        type="button"
                        onClick={() => setViewMode('structured')}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer',
                          viewMode === 'structured'
                            ? 'bg-white text-lavender-600 shadow-soft'
                            : 'text-ink-500',
                        )}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Highlights
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('edit')}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer',
                          viewMode === 'edit'
                            ? 'bg-white text-lavender-600 shadow-soft'
                            : 'text-ink-500',
                        )}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit Text
                      </button>
                    </div>
                  )}

                  <Button size="sm" onClick={handleSaveNote} disabled={saving}>
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : savedNotice ? 'Saved!' : 'Save'}
                  </Button>
                </div>
              </div>

              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                aria-label="Note title"
                className="mt-4 w-full border-none bg-transparent font-display text-2xl font-extrabold text-ink-900 focus:outline-none"
              />

              {viewMode === 'structured' && hasStructuredSections ? (
                <div className="mt-4 space-y-5 overflow-y-auto pr-1">
                  {activeNote.summary && (
                    <div className="rounded-2xl border border-lavender-100 bg-lavender-50/60 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-lavender-600">
                        Summary
                      </p>
                      <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-900">
                        {activeNote.summary}
                      </p>
                    </div>
                  )}

                  {Array.isArray(activeNote.keyConcepts) && activeNote.keyConcepts.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-ink-900">
                        <Lightbulb className="h-4 w-4 text-peach-500" />
                        Important Concepts
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {activeNote.keyConcepts.map((kc, idx) => (
                          <div
                            key={idx}
                            className="rounded-2xl border border-peach-200/70 bg-peach-50/60 p-4"
                          >
                            <p className="font-display text-sm font-bold text-ink-900">
                              {kc.heading}
                            </p>
                            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs font-medium text-ink-700">
                              {kc.points.map((pt, pIdx) => (
                                <li key={pIdx}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {Array.isArray(activeNote.definitions) && activeNote.definitions.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-ink-900">
                        <BookOpen className="h-4 w-4 text-mint-600" />
                        Key Definitions
                      </h3>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {activeNote.definitions.map((def, idx) => (
                          <div
                            key={idx}
                            className="rounded-2xl border border-mint-200 bg-mint-50/70 p-3.5"
                          >
                            <p className="text-xs font-extrabold text-mint-600">{def.term}</p>
                            <p className="mt-1 text-xs font-medium text-ink-700">
                              {def.definition}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {Array.isArray(activeNote.examples) && activeNote.examples.length > 0 && (
                    <div className="rounded-2xl border border-cream-200 bg-cream-100/80 p-4">
                      <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-ink-900">
                        <BookmarkCheck className="h-4 w-4 text-lavender-600" />
                        Examples
                      </h3>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs sm:text-sm font-medium text-ink-700">
                        {activeNote.examples.map((ex, idx) => (
                          <li key={idx}>{ex}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {Array.isArray(activeNote.formulas) && activeNote.formulas.length > 0 && (
                    <div className="rounded-2xl border border-lavender-200 bg-lavender-50 p-4">
                      <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-lavender-600">
                        <FlaskConical className="h-4 w-4" />
                        Formulas & Rules
                      </h3>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs sm:text-sm font-bold text-ink-900">
                        {activeNote.formulas.map((f, idx) => (
                          <li key={idx}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <textarea
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  aria-label="Note content"
                  className="mt-3 flex-1 min-h-[340px] w-full resize-none rounded-2xl border border-lavender-100 bg-cream-50/60 p-4 text-sm font-medium leading-relaxed text-ink-700 focus:border-lavender-300 focus:bg-white focus:outline-none"
                />
              )}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center p-8">
              <NotebookPen className="h-9 w-9 text-lavender-400" />
              <p className="mt-3 font-display text-base font-bold text-ink-900">
                Select a note or generate one with AI
              </p>
              <p className="mt-1 text-xs font-medium text-ink-500">
                Your notes are saved in PostgreSQL and linked to your subjects.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
