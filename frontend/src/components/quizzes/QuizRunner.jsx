import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Loader2,
  Award,
  RotateCcw,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { Button } from '../common/Button.jsx';
import { ProgressBar } from '../common/ProgressBar.jsx';
import { submitQuizAttempt } from '../../services/quizService.js';
import { extractApiError } from '../../services/axiosClient.js';
import { cn } from '../../utils/cn.js';

export const AttemptReviewView = ({ attempt, onClose, onRetake }) => {
  const results = Array.isArray(attempt?.results) ? attempt.results : [];
  const pct = attempt?.percentage ?? 0;

  return (
    <div className="space-y-5">
      <Card
        tone={pct >= 70 ? 'mint' : 'peach'}
        className="p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-mint-600 shadow-soft">
              <Award className="h-7 w-7" />
            </div>
            <div>
              <Badge color={pct >= 70 ? 'mint' : 'peach'}>Quiz Submitted & Saved</Badge>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-ink-900">
                Score: {pct}% ({attempt.score} / {attempt.totalQuestions} correct)
              </h2>
              <p className="text-xs font-semibold text-ink-700">
                {attempt.quiz?.title} · {attempt.quiz?.subject?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {onRetake && (
              <Button variant="secondary" size="sm" onClick={onRetake}>
                <RotateCcw className="h-4 w-4" />
                Retake Quiz
              </Button>
            )}
            <Button size="sm" onClick={onClose}>
              Back to Quizzes
            </Button>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {results.map((item, idx) => (
          <Card
            key={item.questionId || idx}
            tone="white"
            className={cn(
              'p-5 border-2',
              item.isCorrect ? 'border-mint-200' : 'border-peach-200',
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                {item.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-mint-500" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-peach-500" />
                )}
                <h3 className="font-display text-base font-bold text-ink-900">
                  Q{idx + 1}. {item.questionText}
                </h3>
              </div>

              <Badge color={item.isCorrect ? 'mint' : 'peach'}>
                {item.score}%
              </Badge>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-lavender-100 bg-cream-50/70 p-3.5">
                <p className="text-[11px] font-bold uppercase text-ink-500">Your Answer</p>
                <p className="mt-1 text-sm font-semibold text-ink-900">
                  {item.studentAnswer || <span className="italic text-ink-300">No answer</span>}
                </p>
              </div>

              <div className="rounded-2xl border border-mint-200 bg-mint-50/70 p-3.5">
                <p className="text-[11px] font-bold uppercase text-mint-600">Correct Answer</p>
                <p className="mt-1 text-sm font-bold text-ink-900">{item.correctAnswer}</p>
              </div>
            </div>

            {item.feedback && (
              <div className="mt-3 rounded-2xl bg-lavender-50/70 p-3.5 text-xs sm:text-sm font-medium text-ink-700">
                <strong className="text-lavender-600">Evaluation:</strong> {item.feedback}
              </div>
            )}

            {item.explanation && (
              <div className="mt-2.5 rounded-2xl bg-cream-100/80 p-3.5 text-xs sm:text-sm font-medium text-ink-700">
                <strong className="text-ink-900">Explanation:</strong> {item.explanation}
              </div>
            )}

            {Array.isArray(item.keyMissingPoints) && item.keyMissingPoints.length > 0 && (
              <div className="mt-2.5 rounded-2xl bg-peach-50 p-3.5 text-xs font-semibold text-ink-700">
                <p className="font-bold text-peach-500">Key points to include:</p>
                <ul className="mt-1 list-disc pl-4 space-y-0.5">
                  {item.keyMissingPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};

export const QuizRunner = ({ quiz, onExit, onAttemptSaved }) => {
  const questions = quiz?.questions || [];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedAttempt, setSubmittedAttempt] = useState(null);

  if (submittedAttempt) {
    return (
      <AttemptReviewView
        attempt={submittedAttempt}
        onClose={onExit}
        onRetake={() => {
          setSubmittedAttempt(null);
          setAnswersMap({});
          setCurrentIdx(0);
          setError('');
        }}
      />
    );
  }

  const question = questions[currentIdx];
  const answeredCount = questions.filter((q) => String(answersMap[q.id] || '').trim().length > 0).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const setAnswer = (questionId, value) => {
    setAnswersMap((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitQuiz = async () => {
    setError('');
    setSubmitting(true);
    try {
      const payload = questions.map((q) => ({
        questionId: q.id,
        studentAnswer: answersMap[q.id] || '',
      }));
      const attempt = await submitQuizAttempt(quiz.id, payload);
      setSubmittedAttempt(attempt);
      onAttemptSaved?.(attempt);
    } catch (err) {
      setError(extractApiError(err, 'Unable to evaluate and submit your quiz.').message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!question) {
    return (
      <Card tone="peach" className="p-6 text-center">
        <p className="font-bold text-ink-900">This quiz has no questions.</p>
        <Button variant="secondary" className="mt-4" onClick={onExit}>
          Back
        </Button>
      </Card>
    );
  }

  const isDescriptive = question.questionType === 'SHORT_ANSWER' || !Array.isArray(question.options);

  return (
    <Card tone="white" className="p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="lavender">{quiz.subject?.name || 'Subject'}</Badge>
            <Badge color={quiz.difficulty === 'HARD' ? 'peach' : quiz.difficulty === 'EASY' ? 'mint' : 'cream'}>
              {quiz.difficulty}
            </Badge>
          </div>
          <h2 className="mt-2 font-display text-xl font-extrabold text-ink-900">{quiz.title}</h2>
        </div>

        <Button variant="secondary" size="sm" onClick={onExit} disabled={submitting}>
          <ArrowLeft className="h-4 w-4" />
          Exit Quiz
        </Button>
      </div>

      {/* Progress & question pills */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-ink-500">
            Question {currentIdx + 1} of {questions.length}
          </span>
          <span className="text-mint-600">
            {answeredCount} / {questions.length} answered
          </span>
        </div>
        <ProgressBar value={progressPct} color="mint" />

        <div className="flex flex-wrap gap-1.5 pt-1">
          {questions.map((q, idx) => {
            const hasAns = String(answersMap[q.id] || '').trim().length > 0;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={cn(
                  'h-8 min-w-8 rounded-xl px-2.5 text-xs font-extrabold transition-colors cursor-pointer',
                  idx === currentIdx
                    ? 'bg-lavender-500 text-white shadow-soft'
                    : hasAns
                      ? 'bg-mint-100 text-mint-600'
                      : 'bg-cream-100 text-ink-500 hover:bg-lavender-50',
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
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

      {/* Question Card */}
      <div className="rounded-3xl border border-lavender-100 bg-cream-50/50 p-5 sm:p-6">
        <Badge color={isDescriptive ? 'peach' : 'lavender'} className="mb-3">
          {isDescriptive ? 'Descriptive Answer' : 'Multiple Choice'}
        </Badge>
        <h3 className="font-display text-lg sm:text-xl font-bold leading-snug text-ink-900">
          {question.questionText}
        </h3>

        {isDescriptive ? (
          <div className="mt-5">
            <label htmlFor="descriptive-answer" className="block text-xs font-bold text-ink-700">
              Write your answer below (evaluated by Study Buddy AI on submission):
            </label>
            <textarea
              id="descriptive-answer"
              rows={5}
              value={answersMap[question.id] || ''}
              onChange={(e) => setAnswer(question.id, e.target.value)}
              placeholder="Explain your answer clearly with key terms..."
              className="mt-2 w-full rounded-2xl border border-lavender-200 bg-white p-4 text-sm font-medium text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:outline-none focus:ring-2 focus:ring-lavender-100"
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {question.options.map((opt, i) => {
              const selected = answersMap[question.id] === opt;
              return (
                <button
                  key={`${question.id}-${i}`}
                  type="button"
                  onClick={() => setAnswer(question.id, opt)}
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-4 text-left text-sm font-bold transition-all cursor-pointer',
                    selected
                      ? 'border-lavender-500 bg-lavender-100 text-lavender-600 shadow-soft'
                      : 'border-lavender-200 bg-white text-ink-900 hover:bg-lavender-50/70',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold',
                      selected ? 'bg-lavender-500 text-white' : 'bg-cream-100 text-ink-500',
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Navigation & Submit */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button
          variant="secondary"
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          disabled={currentIdx === 0 || submitting}
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="flex items-center gap-2.5">
          {currentIdx + 1 < questions.length ? (
            <Button
              variant="secondary"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              disabled={submitting}
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : null}

          <Button onClick={handleSubmitQuiz} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Evaluating & Saving...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Submit Quiz
              </>
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
};
