import { useCallback, useEffect, useState } from 'react';
import {
  FileCheck2,
  History,
  Send,
  Loader2,
  AlertCircle,
  Trash2,
  Eye,
  Award,
  ArrowLeft,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { EvaluationResultPanel } from '../components/evaluations/EvaluationResultPanel.jsx';
import { fetchSubjectById, fetchSubjects } from '../services/subjectService.js';
import {
  deleteEvaluation,
  fetchEvaluationById,
  fetchEvaluations,
  submitAnswerForEvaluation,
} from '../services/evaluationService.js';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const MAX_MARKS_PRESETS = [5, 10, 15, 20];

const formatDateTime = (value) => {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
};

export const AnswerEvaluationPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Form state
  const [subjectId, setSubjectId] = useState('');
  const [syllabusTopicId, setSyllabusTopicId] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [referenceAnswer, setReferenceAnswer] = useState('');
  const [studentAnswer, setStudentAnswer] = useState('');
  const [maxMarks, setMaxMarks] = useState(10);

  const [activeTab, setActiveTab] = useState('evaluate'); // 'evaluate' | 'history'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeResult, setActiveResult] = useState(null);

  const loadInitial = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const [subs, evals] = await Promise.all([fetchSubjects(), fetchEvaluations()]);
      setSubjects(subs);
      setHistory(evals);
      if (subs.length > 0) {
        setSubjectId((prev) => prev || subs[0].id);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load subjects and evaluation history.').message);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!subjectId) {
      setTopics([]);
      setSyllabusTopicId('');
      return;
    }
    let active = true;
    setSyllabusTopicId('');
    fetchSubjectById(subjectId)
      .then((detail) => {
        if (active) setTopics(detail?.syllabusTopics || []);
      })
      .catch(() => {
        if (active) setTopics([]);
      });
    return () => {
      active = false;
    };
  }, [subjectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!subjectId && !topicTitle.trim()) {
      setError('Please select a subject or enter a topic.');
      return;
    }
    if (questionText.trim().length < 5) {
      setError('Please enter the question (at least 5 characters).');
      return;
    }
    if (studentAnswer.trim().length < 5) {
      setError('Please write your answer before submitting (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitAnswerForEvaluation({
        subjectId: subjectId || null,
        syllabusTopicId: syllabusTopicId || null,
        topicTitle: topicTitle.trim() || null,
        questionText: questionText.trim(),
        referenceAnswer: referenceAnswer.trim() || null,
        studentAnswer: studentAnswer.trim(),
        maxMarks: Number(maxMarks),
      });
      setActiveResult(saved);
      setHistory((prev) => [saved, ...prev]);
    } catch (err) {
      setError(extractApiError(err, 'Could not evaluate your answer. Please try again.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenHistoryItem = async (id) => {
    setError('');
    try {
      const item = await fetchEvaluationById(id);
      setActiveResult(item);
      setActiveTab('evaluate');
    } catch (err) {
      setError(extractApiError(err, 'Could not open evaluation details.').message);
    }
  };

  const handleDeleteHistoryItem = async (id) => {
    try {
      await deleteEvaluation(id);
      setHistory((prev) => prev.filter((h) => h.id !== id));
      if (activeResult?.id === id) setActiveResult(null);
    } catch (err) {
      setError(extractApiError(err, 'Could not delete evaluation.').message);
    }
  };

  const wordCount = studentAnswer.trim() ? studentAnswer.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Diagnostic Feedback"
        title="Descriptive Answer Evaluator"
        description="Submit your written exam answers for instant AI feedback on relevance, factual accuracy, keyword coverage, completeness, and structure."
        showSampleBadge={false}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl bg-lavender-50 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('evaluate')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer',
              activeTab === 'evaluate'
                ? 'bg-white text-lavender-600 shadow-soft'
                : 'text-ink-500 hover:text-ink-900',
            )}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Evaluate Answer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer',
              activeTab === 'history'
                ? 'bg-white text-lavender-600 shadow-soft'
                : 'text-ink-500 hover:text-ink-900',
            )}
          >
            <History className="h-3.5 w-3.5" />
            Evaluation History ({history.length})
          </button>
        </div>

        {activeResult && activeTab === 'evaluate' && (
          <Button variant="secondary" size="sm" onClick={() => setActiveResult(null)}>
            <ArrowLeft className="h-4 w-4" />
            Evaluate Another Answer
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-xs sm:text-sm font-bold text-ink-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'evaluate' ? (
        activeResult ? (
          <EvaluationResultPanel evaluation={activeResult} />
        ) : (
          <Card tone="white" className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Subject, Syllabus Topic, Custom Topic, Max Marks */}
              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-4">
                  <label htmlFor="eval-subject" className="block text-xs font-bold text-ink-700">
                    Subject
                  </label>
                  <select
                    id="eval-subject"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
                  >
                    <option value="">General / Custom Topic</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label htmlFor="eval-topic-select" className="block text-xs font-bold text-ink-700">
                    Syllabus Topic <span className="text-ink-300">(optional)</span>
                  </label>
                  <select
                    id="eval-topic-select"
                    value={syllabusTopicId}
                    onChange={(e) => setSyllabusTopicId(e.target.value)}
                    disabled={!subjectId || topics.length === 0}
                    className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none disabled:opacity-60"
                  >
                    <option value="">
                      {topics.length > 0 ? 'Select a syllabus topic...' : 'No saved topics'}
                    </option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.chapter ? `${t.chapter} — ${t.title}` : t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label htmlFor="eval-topic-text" className="block text-xs font-bold text-ink-700">
                    Topic Title <span className="text-ink-300">(or custom)</span>
                  </label>
                  <input
                    id="eval-topic-text"
                    type="text"
                    value={topicTitle}
                    onChange={(e) => setTopicTitle(e.target.value)}
                    placeholder="e.g., Oxidative Phosphorylation"
                    className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Question + Max Marks */}
              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-9">
                  <label htmlFor="eval-question" className="block text-xs font-bold text-ink-700">
                    Question <span className="text-peach-500">*</span>
                  </label>
                  <textarea
                    id="eval-question"
                    rows={2}
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Enter the descriptive exam question..."
                    required
                    className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="md:col-span-3">
                  <label htmlFor="eval-max-marks" className="block text-xs font-bold text-ink-700">
                    Maximum Marks
                  </label>
                  <input
                    id="eval-max-marks"
                    type="number"
                    min="1"
                    max="100"
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-bold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
                  />
                  <div className="mt-1.5 flex gap-1.5">
                    {MAX_MARKS_PRESETS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMaxMarks(m)}
                        className={cn(
                          'rounded-lg px-2 py-0.5 text-[11px] font-bold cursor-pointer',
                          Number(maxMarks) === m
                            ? 'bg-lavender-500 text-white'
                            : 'bg-lavender-50 text-ink-500 hover:bg-lavender-100',
                        )}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Optional Reference Answer / Marking Scheme */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="eval-reference" className="block text-xs font-bold text-ink-700">
                    Reference Answer or Marking Scheme{' '}
                    <span className="text-ink-300">(optional)</span>
                  </label>
                  <span className="text-[11px] font-semibold text-lavender-600">
                    When provided, AI uses this as the primary grading rubric
                  </span>
                </div>
                <textarea
                  id="eval-reference"
                  rows={3}
                  value={referenceAnswer}
                  onChange={(e) => setReferenceAnswer(e.target.value)}
                  placeholder="Paste the textbook key points or marking scheme (e.g., 2 marks for definition, 3 marks for mechanism, 5 marks for diagram/example)..."
                  className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-lavender-50/30 px-4 py-2.5 text-sm font-medium text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Student's Answer */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="eval-student-answer" className="block text-xs font-bold text-ink-700">
                    Your Written Answer <span className="text-peach-500">*</span>
                  </label>
                  <span className="text-[11px] font-bold text-ink-500">{wordCount} words</span>
                </div>
                <textarea
                  id="eval-student-answer"
                  rows={7}
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  placeholder="Write your full descriptive answer here..."
                  required
                  className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 p-4 text-sm font-medium leading-relaxed text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-lavender-100">
                <p className="text-xs font-semibold text-ink-500">
                  Evaluations are saved to your PostgreSQL history for review.
                </p>
                <Button type="submit" size="lg" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Evaluating Answer...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Evaluate Answer
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
        )
      ) : loadingHistory ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <Card key={n} tone="white" className="h-28 animate-pulse p-5" />
          ))}
        </div>
      ) : history.length === 0 ? (
        <Card tone="cream" className="p-8 text-center">
          <History className="mx-auto h-8 w-8 text-ink-500" />
          <p className="mt-3 font-display text-base font-bold text-ink-900">
            No descriptive evaluations saved yet
          </p>
          <p className="mt-1 text-xs font-medium text-ink-500">
            Submit an answer in the Evaluate Answer tab to get diagnostic marks and save history.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <Card
              key={item.id}
              tone="white"
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
                    item.percentage >= 70
                      ? 'bg-mint-100 text-mint-600'
                      : 'bg-peach-100 text-peach-500',
                  )}
                >
                  <Award className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-1 font-display text-base font-bold text-ink-900">
                    {item.questionText}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-500">
                    <span>{item.subject?.name || item.topicTitle}</span>
                    {item.usedMarkingScheme && (
                      <>
                        <span>•</span>
                        <span className="text-lavender-600">Marking scheme used</span>
                      </>
                    )}
                    <span>•</span>
                    <span>{formatDateTime(item.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-end sm:self-center shrink-0">
                <Badge color={item.percentage >= 70 ? 'mint' : 'peach'}>
                  Est. {item.estimatedMarks}/{item.maxMarks} ({item.percentage}%)
                </Badge>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenHistoryItem(item.id)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Report
                </Button>
                <button
                  type="button"
                  onClick={() => handleDeleteHistoryItem(item.id)}
                  className="rounded-xl p-2 text-ink-500 hover:bg-peach-50 hover:text-peach-500 cursor-pointer"
                  aria-label="Delete evaluation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
