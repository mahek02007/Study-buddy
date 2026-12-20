import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Play,
  Trash2,
  History,
  Sparkles,
  FileText,
  Award,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { QuizGeneratorForm } from '../components/quizzes/QuizGeneratorForm.jsx';
import { AttemptReviewView, QuizRunner } from '../components/quizzes/QuizRunner.jsx';
import { fetchSubjects } from '../services/subjectService.js';
import {
  deleteQuiz,
  fetchQuizAttemptById,
  fetchQuizAttempts,
  fetchQuizById,
  fetchQuizzes,
} from '../services/quizService.js';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const formatDateTime = (value) => {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
};

export const QuizzesPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [activeTab, setActiveTab] = useState('quizzes'); // 'quizzes' | 'history'

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [reviewAttempt, setReviewAttempt] = useState(null);
  const [loadingQuizId, setLoadingQuizId] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subList, quizList, attemptList] = await Promise.all([
        fetchSubjects(),
        fetchQuizzes(),
        fetchQuizAttempts(),
      ]);
      setSubjects(subList);
      setQuizzes(quizList);
      setAttempts(attemptList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load quizzes and history.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStartQuiz = async (quizId) => {
    setLoadingQuizId(quizId);
    setError('');
    try {
      const fullQuiz = await fetchQuizById(quizId);
      setActiveQuiz(fullQuiz);
      setReviewAttempt(null);
    } catch (err) {
      setError(extractApiError(err, 'Could not load quiz questions.').message);
    } finally {
      setLoadingQuizId(null);
    }
  };

  const handleOpenAttemptReview = async (attemptId) => {
    setError('');
    try {
      const fullAttempt = await fetchQuizAttemptById(attemptId);
      setReviewAttempt(fullAttempt);
      setActiveQuiz(null);
    } catch (err) {
      setError(extractApiError(err, 'Could not load attempt review.').message);
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    try {
      await deleteQuiz(quizId);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
      setAttempts((prev) => prev.filter((a) => a.quizId !== quizId));
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete quiz.').message);
    }
  };

  if (activeQuiz) {
    return (
      <div className="space-y-6">
        <QuizRunner
          quiz={activeQuiz}
          onExit={async () => {
            setActiveQuiz(null);
            await loadAll();
          }}
          onAttemptSaved={(attempt) => {
            setAttempts((prev) => [attempt, ...prev]);
          }}
        />
      </div>
    );
  }

  if (reviewAttempt) {
    return (
      <div className="space-y-6">
        <AttemptReviewView
          attempt={reviewAttempt}
          onClose={() => setReviewAttempt(null)}
          onRetake={
            reviewAttempt.quiz?.id
              ? () => handleStartQuiz(reviewAttempt.quiz.id)
              : undefined
          }
        />
      </div>
    );
  }

  const filteredQuizzes = quizzes.filter(
    (q) => subjectFilter === 'ALL' || q.subjectId === subjectFilter,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Assessment & Active Recall"
        title="Practice & Quizzes"
        description="Generate subject-grounded MCQ or descriptive quizzes, get instant AI evaluation and explanations, and track your attempt history."
        showSampleBadge={false}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-sm font-semibold text-ink-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <span>{error}</span>
        </div>
      )}

      {/* AI Quiz Generator */}
      <QuizGeneratorForm
        subjects={subjects}
        onQuizGenerated={(newQuiz) => {
          setQuizzes((prev) => [newQuiz, ...prev]);
          setActiveQuiz(newQuiz);
        }}
      />

      {/* Tabs + Subject Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl bg-lavender-50 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('quizzes')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer',
              activeTab === 'quizzes'
                ? 'bg-white text-lavender-600 shadow-soft'
                : 'text-ink-500 hover:text-ink-900',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Saved Quizzes ({quizzes.length})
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
            Attempt History ({attempts.length})
          </button>
        </div>

        {activeTab === 'quizzes' && subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubjectFilter('ALL')}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer',
                subjectFilter === 'ALL'
                  ? 'border-lavender-500 bg-lavender-500 text-white'
                  : 'border-lavender-100 bg-white text-ink-700',
              )}
            >
              All Subjects
            </button>
            {subjects.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubjectFilter(s.id)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer',
                  subjectFilter === s.id
                    ? 'border-lavender-500 bg-lavender-500 text-white'
                    : 'border-lavender-100 bg-white text-ink-700',
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <Card key={n} tone="white" className="h-44 animate-pulse p-6" />
          ))}
        </div>
      ) : activeTab === 'quizzes' ? (
        filteredQuizzes.length === 0 ? (
          <Card tone="cream" className="p-8 text-center">
            <ClipboardCheck className="mx-auto h-8 w-8 text-ink-500" />
            <p className="mt-3 font-display text-base font-bold text-ink-900">
              No quizzes saved yet
            </p>
            <p className="mt-1 text-xs font-medium text-ink-500">
              Use the AI Quiz Generator above to create your first quiz from a subject or PDF.
            </p>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredQuizzes.map((quiz) => {
              const latestAttempt = quiz.attempts?.[0];
              const qCount = quiz._count?.questions ?? 0;

              return (
                <Card key={quiz.id} tone="white" hover className="flex flex-col p-6">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge color="lavender">{quiz.subject?.name || 'Subject'}</Badge>
                      <Badge
                        color={
                          quiz.difficulty === 'HARD'
                            ? 'peach'
                            : quiz.difficulty === 'EASY'
                              ? 'mint'
                              : 'cream'
                        }
                      >
                        {quiz.difficulty}
                      </Badge>
                      <Badge color="cream">
                        {quiz.questionType === 'SHORT_ANSWER' ? 'Descriptive' : 'MCQ'}
                      </Badge>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteQuiz(quiz.id)}
                      className="rounded-xl p-1.5 text-ink-500 hover:bg-peach-50 hover:text-peach-500 cursor-pointer"
                      aria-label={`Delete ${quiz.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-extrabold text-ink-900">
                    {quiz.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-ink-500">
                    {qCount} question(s) · {quiz._count?.attempts ?? 0} attempt(s)
                  </p>

                  {quiz.material?.fileName && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-mint-600">
                      <FileText className="h-3.5 w-3.5" />
                      Source: {quiz.material.fileName}
                    </p>
                  )}

                  {latestAttempt && (
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-ink-500">Latest attempt</span>
                        <span className="text-ink-900">
                          {latestAttempt.percentage}% ({latestAttempt.score}/
                          {latestAttempt.totalQuestions})
                        </span>
                      </div>
                      <ProgressBar
                        value={latestAttempt.percentage}
                        color={latestAttempt.percentage >= 70 ? 'mint' : 'peach'}
                      />
                    </div>
                  )}

                  <div className="mt-5 flex justify-end pt-2 border-t border-lavender-100">
                    <Button
                      size="sm"
                      onClick={() => handleStartQuiz(quiz.id)}
                      disabled={loadingQuizId === quiz.id}
                    >
                      <Play className="h-3.5 w-3.5" />
                      {loadingQuizId === quiz.id
                        ? 'Loading...'
                        : latestAttempt
                          ? 'Retake Quiz'
                          : 'Start Quiz'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : attempts.length === 0 ? (
        <Card tone="cream" className="p-8 text-center">
          <History className="mx-auto h-8 w-8 text-ink-500" />
          <p className="mt-3 font-display text-base font-bold text-ink-900">
            No quiz attempts recorded yet
          </p>
          <p className="mt-1 text-xs font-medium text-ink-500">
            Complete a quiz to save your score, explanations, and review history.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {attempts.map((attempt) => (
            <Card
              key={attempt.id}
              tone="white"
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
                    attempt.percentage >= 70
                      ? 'bg-mint-100 text-mint-600'
                      : 'bg-peach-100 text-peach-500',
                  )}
                >
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-ink-900">
                    {attempt.quiz?.title || 'Quiz Attempt'}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-500">
                    <span>{attempt.quiz?.subject?.name}</span>
                    <span>•</span>
                    <span>{attempt.quiz?.difficulty}</span>
                    <span>•</span>
                    <span>{formatDateTime(attempt.completedAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 self-end sm:self-center">
                <Badge color={attempt.percentage >= 70 ? 'mint' : 'peach'}>
                  {attempt.percentage}% ({attempt.score}/{attempt.totalQuestions})
                </Badge>
                {Array.isArray(attempt.results) && attempt.results.length > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleOpenAttemptReview(attempt.id)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Review Answers
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
