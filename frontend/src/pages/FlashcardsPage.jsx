import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Check,
  RefreshCcw,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  Layers,
  Lightbulb,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { fetchSubjectById, fetchSubjects } from '../services/subjectService.js';
import {
  createFlashcard,
  deleteFlashcard,
  fetchFlashcards,
  generateAndSaveFlashcards,
  updateFlashcard,
} from '../services/flashcardService.js';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All Cards' },
  { value: 'NEEDS_REVISION', label: 'Needs Revision' },
  { value: 'KNOWN', label: 'Known' },
  { value: 'NEW', label: 'New' },
];

export const FlashcardsPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Deck filters & active card
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // AI Generator panel
  const [genOpen, setGenOpen] = useState(false);
  const [genSubjectId, setGenSubjectId] = useState('');
  const [genSubjectDetail, setGenSubjectDetail] = useState(null);
  const [genTopicId, setGenTopicId] = useState('');
  const [genMaterialId, setGenMaterialId] = useState('');
  const [genTopicTitle, setGenTopicTitle] = useState('');
  const [genCount, setGenCount] = useState(6);
  const [generating, setGenerating] = useState(false);

  // Manual create panel
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSubjectId, setManualSubjectId] = useState('');
  const [manualQuestion, setManualQuestion] = useState('');
  const [manualAnswer, setManualAnswer] = useState('');
  const [manualHint, setManualHint] = useState('');
  const [creatingManual, setCreatingManual] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subList, cardList] = await Promise.all([fetchSubjects(), fetchFlashcards()]);
      setSubjects(subList);
      setCards(cardList);
      if (subList.length > 0) {
        setGenSubjectId((p) => p || subList[0].id);
        setManualSubjectId((p) => p || subList[0].id);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load flashcards.').message);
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

  const filteredCards = cards.filter((c) => {
    const matchesSub = !subjectFilter || c.subjectId === subjectFilter;
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSub && matchesStatus;
  });

  useEffect(() => {
    if (index >= filteredCards.length && filteredCards.length > 0) {
      setIndex(0);
      setFlipped(false);
    }
  }, [filteredCards.length, index]);

  const activeCard = filteredCards[index] || null;

  const knownCount = cards.filter((c) => c.status === 'KNOWN').length;
  const revisionCount = cards.filter((c) => c.status === 'NEEDS_REVISION').length;
  const masteryPct = cards.length === 0 ? 0 : Math.round((knownCount / cards.length) * 100);

  const goTo = (nextIdx) => {
    if (filteredCards.length === 0) return;
    setFlipped(false);
    setIndex((nextIdx + filteredCards.length) % filteredCards.length);
  };

  const handleSetStatus = async (status) => {
    if (!activeCard) return;
    setError('');
    try {
      const updated = await updateFlashcard(activeCard.id, { status });
      setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err) {
      setError(extractApiError(err, 'Could not update flashcard status.').message);
    }
  };

  const handleDeleteCard = async (id) => {
    setError('');
    try {
      await deleteFlashcard(id);
      setCards((prev) => prev.filter((c) => c.id !== id));
      setFlipped(false);
    } catch (err) {
      setError(extractApiError(err, 'Could not delete flashcard.').message);
    }
  };

  const handleGenerateAiCards = async (e) => {
    e.preventDefault();
    setError('');
    if (!genSubjectId) {
      setError('Please select a subject first.');
      return;
    }
    setGenerating(true);
    try {
      const created = await generateAndSaveFlashcards({
        subjectId: genSubjectId,
        syllabusTopicId: genTopicId || null,
        materialId: genMaterialId || null,
        topicTitle: genTopicTitle.trim() || null,
        cardCount: Number(genCount),
      });
      setCards((prev) => [...created, ...prev]);
      setSubjectFilter(genSubjectId);
      setStatusFilter('ALL');
      setIndex(0);
      setFlipped(false);
      setGenOpen(false);
      setGenTopicTitle('');
    } catch (err) {
      setError(extractApiError(err, 'Failed to generate AI flashcards.').message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    setError('');
    if (!manualSubjectId || !manualQuestion.trim() || !manualAnswer.trim()) {
      setError('Subject, question, and answer are required.');
      return;
    }
    setCreatingManual(true);
    try {
      const created = await createFlashcard({
        subjectId: manualSubjectId,
        question: manualQuestion.trim(),
        answer: manualAnswer.trim(),
        hint: manualHint.trim() || null,
      });
      setCards((prev) => [created, ...prev]);
      setManualQuestion('');
      setManualAnswer('');
      setManualHint('');
      setManualOpen(false);
      setIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(extractApiError(err, 'Failed to save flashcard.').message);
    } finally {
      setCreatingManual(false);
    }
  };

  const genTopics = genSubjectDetail?.syllabusTopics || [];
  const genMaterials = (genSubjectDetail?.studyMaterials || []).filter((m) =>
    Boolean(m.extractedText && m.extractedText.trim()),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Spaced Repetition"
        title="AI Flashcards"
        description="Generate Q&A flashcards from topics or uploaded PDFs, flip to practice active recall, and mark cards as known or needing revision."
        showSampleBadge={false}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setManualOpen((o) => !o);
                setGenOpen(false);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Card
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setGenOpen((o) => !o);
                setManualOpen(false);
              }}
            >
              <Sparkles className="h-4 w-4" />
              {genOpen ? 'Close AI Generator' : 'Generate AI Flashcards'}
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

      {/* AI Flashcard Generator */}
      {genOpen && (
        <Card tone="lavender" className="p-6">
          <div className="flex items-center gap-3 border-b border-lavender-200/70 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-ink-900">
                Generate AI Flashcard Deck
              </h2>
              <p className="text-xs font-semibold text-ink-500">
                Saved in PostgreSQL and linked to your chosen subject
              </p>
            </div>
          </div>

          {subjects.length === 0 ? (
            <div className="mt-4 text-center">
              <p className="text-sm font-semibold text-ink-700">
                Create a subject first to save generated flashcards.
              </p>
              <Link to="/subjects" className="mt-3 inline-block">
                <Button size="sm">Go to Subjects & Syllabus</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleGenerateAiCards} className="mt-4 grid gap-4 md:grid-cols-12">
              <div className="md:col-span-4">
                <label htmlFor="fc-gen-sub" className="block text-xs font-bold text-ink-700">
                  Subject *
                </label>
                <select
                  id="fc-gen-sub"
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
                <label htmlFor="fc-gen-topic" className="block text-xs font-bold text-ink-700">
                  Syllabus Topic
                </label>
                <select
                  id="fc-gen-topic"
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
                <label htmlFor="fc-gen-pdf" className="block text-xs font-bold text-ink-700">
                  Uploaded PDF Material
                </label>
                <select
                  id="fc-gen-pdf"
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
                <label htmlFor="fc-gen-custom" className="block text-xs font-bold text-ink-700">
                  Topic Focus <span className="text-ink-300">(optional)</span>
                </label>
                <input
                  id="fc-gen-custom"
                  type="text"
                  value={genTopicTitle}
                  onChange={(e) => setGenTopicTitle(e.target.value)}
                  placeholder="e.g., Cell Organelles, Calculus Identities..."
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-900"
                />
              </div>

              <div className="md:col-span-3">
                <label htmlFor="fc-gen-count" className="block text-xs font-bold text-ink-700">
                  Cards (1–20)
                </label>
                <input
                  id="fc-gen-count"
                  type="number"
                  min="1"
                  max="20"
                  value={genCount}
                  onChange={(e) => setGenCount(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-900"
                />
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
                      Generate Cards
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Manual Card Form */}
      {manualOpen && (
        <Card tone="mint" className="p-6">
          <h2 className="font-display text-lg font-extrabold text-ink-900">
            Create Manual Flashcard
          </h2>
          <form onSubmit={handleCreateManual} className="mt-4 grid gap-3 sm:grid-cols-12">
            <select
              value={manualSubjectId}
              onChange={(e) => setManualSubjectId(e.target.value)}
              aria-label="Subject"
              className="sm:col-span-4 rounded-2xl border border-mint-200 bg-white px-3.5 py-2.5 text-sm font-semibold"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={manualHint}
              onChange={(e) => setManualHint(e.target.value)}
              placeholder="Optional hint..."
              className="sm:col-span-8 rounded-2xl border border-mint-200 bg-white px-4 py-2.5 text-sm font-medium"
            />
            <textarea
              rows={2}
              value={manualQuestion}
              onChange={(e) => setManualQuestion(e.target.value)}
              placeholder="Front (Question) *"
              required
              className="sm:col-span-6 rounded-2xl border border-mint-200 bg-white p-3 text-sm font-semibold"
            />
            <textarea
              rows={2}
              value={manualAnswer}
              onChange={(e) => setManualAnswer(e.target.value)}
              placeholder="Back (Answer) *"
              required
              className="sm:col-span-6 rounded-2xl border border-mint-200 bg-white p-3 text-sm font-semibold"
            />
            <div className="sm:col-span-12 flex justify-end">
              <Button type="submit" disabled={creatingManual}>
                {creatingManual ? 'Saving...' : 'Save Flashcard'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Deck Filters & Progress */}
      <div className="mx-auto max-w-3xl space-y-5">
        <Card tone="white" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setIndex(0);
                setFlipped(false);
              }}
              aria-label="Filter flashcards by subject"
              className="rounded-2xl border border-lavender-200 bg-cream-50/60 px-3.5 py-2 text-xs font-bold text-ink-900"
            >
              <option value="">All Subjects ({cards.length})</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1.5">
              {STATUS_FILTERS.map((sf) => (
                <button
                  key={sf.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(sf.value);
                    setIndex(0);
                    setFlipped(false);
                  }}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-bold cursor-pointer',
                    statusFilter === sf.value
                      ? 'border-lavender-500 bg-lavender-500 text-white'
                      : 'border-lavender-100 bg-white text-ink-600 hover:bg-lavender-50',
                  )}
                >
                  {sf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-ink-500">
                {filteredCards.length > 0
                  ? `Card ${index + 1} of ${filteredCards.length}`
                  : '0 cards in this view'}
              </span>
              <span className="text-mint-600">
                Known: {knownCount} · Needs Revision: {revisionCount} ({masteryPct}% mastered)
              </span>
            </div>
            <ProgressBar value={masteryPct} color="mint" />
          </div>
        </Card>

        {/* Interactive 3D Flip Card */}
        {loading ? (
          <Card tone="white" className="h-72 animate-pulse p-8" />
        ) : !activeCard ? (
          <Card tone="lavender" className="p-10 text-center">
            <Layers className="mx-auto h-9 w-9 text-lavender-500" />
            <h2 className="mt-3 font-display text-lg font-extrabold text-ink-900">
              No flashcards in this deck yet
            </h2>
            <p className="mt-1 text-xs sm:text-sm font-medium text-ink-700">
              Generate AI flashcards from your topics or PDFs, or add one manually above.
            </p>
          </Card>
        ) : (
          <>
            <div
              className="perspective-1000 cursor-pointer"
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              aria-label="Flip flashcard"
            >
              <div
                className={cn(
                  'relative min-h-[300px] w-full transition-transform duration-500 transform-style-3d',
                  flipped && 'rotate-y-180',
                )}
              >
                {/* Front */}
                <Card
                  tone="lavender"
                  className="absolute inset-0 flex flex-col justify-between p-7 sm:p-9 backface-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge color="lavender">{activeCard.subject?.name || 'Subject'}</Badge>
                      <Badge
                        color={
                          activeCard.status === 'KNOWN'
                            ? 'mint'
                            : activeCard.status === 'NEEDS_REVISION'
                              ? 'peach'
                              : 'cream'
                        }
                      >
                        {activeCard.status === 'KNOWN'
                          ? 'Known'
                          : activeCard.status === 'NEEDS_REVISION'
                            ? 'Needs Revision'
                            : 'New'}
                      </Badge>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500">
                      <RotateCw className="h-3.5 w-3.5" />
                      Tap to reveal answer
                    </span>
                  </div>

                  <div className="my-6 text-center">
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-500">
                      Question
                    </p>
                    <h2 className="mt-3 font-display text-xl sm:text-2xl font-extrabold leading-snug text-ink-900">
                      {activeCard.question}
                    </h2>
                    {activeCard.hint && (
                      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-ink-600">
                        <Lightbulb className="h-3.5 w-3.5 text-peach-500" />
                        Hint: {activeCard.hint}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold text-ink-500">
                    <span>{activeCard.topicTitle || 'Active Recall'}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCard(activeCard.id);
                      }}
                      className="rounded-lg p-1.5 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                      aria-label="Delete flashcard"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>

                {/* Back */}
                <Card
                  tone="white"
                  className="absolute inset-0 flex flex-col justify-between border-mint-200 bg-mint-50/95 p-7 sm:p-9 backface-hidden rotate-y-180"
                >
                  <div className="flex items-center justify-between">
                    <Badge color="mint">Answer</Badge>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500">
                      <RotateCw className="h-3.5 w-3.5" />
                      Tap to flip back
                    </span>
                  </div>

                  <div className="my-6 text-center">
                    <p className="text-base sm:text-lg font-bold leading-relaxed text-ink-900">
                      {activeCard.answer}
                    </p>
                  </div>

                  <div className="text-center text-xs font-semibold text-mint-600">
                    Mark below whether you know this card or need more revision!
                  </div>
                </Card>
              </div>
            </div>

            {/* Navigation & Mastery Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="secondary" onClick={() => goTo(index - 1)}>
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={activeCard.status === 'NEEDS_REVISION' ? 'peach' : 'secondary'}
                  onClick={() => handleSetStatus('NEEDS_REVISION')}
                >
                  <RefreshCcw className="h-4 w-4" />
                  Needs Revision
                </Button>
                <Button
                  variant={activeCard.status === 'KNOWN' ? 'mint' : 'secondary'}
                  onClick={() => handleSetStatus('KNOWN')}
                >
                  <Check className="h-4 w-4" />
                  Mark Known
                </Button>
              </div>

              <Button variant="secondary" onClick={() => goTo(index + 1)}>
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
