import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCopy,
  Check,
  Lightbulb,
  ListChecks,
  Sparkles,
  Tag,
  XCircle,
} from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { ProgressBar } from '../common/ProgressBar.jsx';

const CRITERIA_CONFIG = [
  { key: 'relevance', label: 'Relevance to Question', color: 'lavender' },
  { key: 'factualAccuracy', label: 'Factual Accuracy', color: 'mint' },
  { key: 'keywordCoverage', label: 'Important Keywords', color: 'peach' },
  { key: 'completeness', label: 'Completeness', color: 'lavender' },
  { key: 'clarityAndStructure', label: 'Clarity & Structure', color: 'mint' },
];

export const EvaluationResultPanel = ({ evaluation }) => {
  const [copied, setCopied] = useState(false);

  if (!evaluation) return null;

  const criteria = evaluation.criteriaScores || {};
  const keywords = evaluation.keywordAnalysis || { covered: [], missing: [] };
  const strengths = Array.isArray(evaluation.strengths) ? evaluation.strengths : [];
  const missingPoints = Array.isArray(evaluation.missingPoints) ? evaluation.missingPoints : [];
  const suggestions = Array.isArray(evaluation.suggestions) ? evaluation.suggestions : [];

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(evaluation.improvedSampleAnswer || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard permission may be unavailable in some contexts
    }
  };

  return (
    <div className="space-y-5">
      {/* Mandatory Disclaimer Banner */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-3xl border border-peach-200 bg-peach-50 px-5 py-4 text-xs sm:text-sm font-semibold text-ink-700"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-peach-500" />
        <div>
          <p className="font-display font-extrabold text-ink-900">
            AI-Generated Estimate Notice
          </p>
          <p className="mt-0.5">
            {evaluation.disclaimer ||
              'This result is an AI-generated estimate for study feedback only, not guaranteed official examination marks.'}
          </p>
        </div>
      </div>

      {/* Marks Summary Header */}
      <Card
        tone={evaluation.percentage >= 70 ? 'mint' : 'lavender'}
        className="p-6 sm:p-7"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge color={evaluation.percentage >= 70 ? 'mint' : 'peach'}>
                AI Estimate: {evaluation.percentage}%
              </Badge>
              <Badge color={evaluation.usedMarkingScheme ? 'lavender' : 'cream'}>
                {evaluation.usedMarkingScheme
                  ? 'Evaluated against Marking Scheme'
                  : 'Evaluated from Subject Standards'}
              </Badge>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink-900">
              Estimated Marks: {evaluation.estimatedMarks} / {evaluation.maxMarks}
            </h2>
            <p className="max-w-2xl text-sm font-medium leading-relaxed text-ink-700">
              {evaluation.overallFeedback}
            </p>
          </div>

          <div className="flex shrink-0 items-center justify-center rounded-3xl border border-white bg-white/90 px-6 py-4 shadow-soft">
            <div className="text-center">
              <Award className="mx-auto h-7 w-7 text-lavender-600" />
              <p className="mt-1 font-display text-3xl font-extrabold text-ink-900">
                {evaluation.estimatedMarks}
                <span className="text-base font-bold text-ink-500">/{evaluation.maxMarks}</span>
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wide text-ink-500">
                Est. Score
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Diagnostic Rubric Scores & Keyword Coverage */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card tone="white" className="p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <ListChecks className="h-5 w-5 text-lavender-600" />
            <h3 className="font-display text-lg font-bold text-ink-900">
              Dimension Breakdown
            </h3>
          </div>

          <div className="space-y-3.5">
            {CRITERIA_CONFIG.map(({ key, label, color }) => {
              const score = criteria[key] ?? 0;
              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-ink-700">{label}</span>
                    <span className="text-ink-900">{score}%</span>
                  </div>
                  <ProgressBar value={score} color={color} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card tone="white" className="p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <Tag className="h-5 w-5 text-mint-600" />
            <h3 className="font-display text-lg font-bold text-ink-900">
              Keyword Analysis
            </h3>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-mint-600">
              Keywords Included ({keywords.covered?.length || 0})
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(keywords.covered || []).length > 0 ? (
                keywords.covered.map((kw, i) => (
                  <Badge key={`${kw}-${i}`} color="mint">
                    {kw}
                  </Badge>
                ))
              ) : (
                <span className="text-xs font-medium text-ink-500">None detected</span>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-lavender-100">
            <p className="text-xs font-bold uppercase tracking-wide text-peach-500">
              Missing Keywords ({keywords.missing?.length || 0})
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(keywords.missing || []).length > 0 ? (
                keywords.missing.map((kw, i) => (
                  <Badge key={`${kw}-${i}`} color="peach">
                    {kw}
                  </Badge>
                ))
              ) : (
                <span className="text-xs font-medium text-mint-600">
                  Great coverage — no critical keywords missed!
                </span>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Strengths, Missing Points, Suggestions */}
      <div className="grid gap-5 md:grid-cols-3">
        <Card tone="mint" className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-mint-600" />
            <h3 className="font-display text-base font-extrabold text-ink-900">Strengths</h3>
          </div>
          {strengths.length > 0 ? (
            <ul className="space-y-2 text-xs sm:text-sm font-medium text-ink-700 list-disc pl-4">
              {strengths.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs font-medium text-ink-500">No strengths recorded.</p>
          )}
        </Card>

        <Card tone="peach" className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-peach-500" />
            <h3 className="font-display text-base font-extrabold text-ink-900">Missing Points</h3>
          </div>
          {missingPoints.length > 0 ? (
            <ul className="space-y-2 text-xs sm:text-sm font-medium text-ink-700 list-disc pl-4">
              {missingPoints.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs font-medium text-mint-600">
              All expected concepts were addressed!
            </p>
          )}
        </Card>

        <Card tone="lavender" className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-lavender-600" />
            <h3 className="font-display text-base font-extrabold text-ink-900">
              Suggestions to Improve
            </h3>
          </div>
          {suggestions.length > 0 ? (
            <ul className="space-y-2 text-xs sm:text-sm font-medium text-ink-700 list-disc pl-4">
              {suggestions.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs font-medium text-ink-500">Keep up the structured writing!</p>
          )}
        </Card>
      </div>

      {/* Improved Sample Answer */}
      <Card tone="white" className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender-100 text-lavender-600">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-ink-900">
                Improved Sample Answer
              </h3>
              <p className="text-xs font-semibold text-ink-500">
                Structured model answer incorporating all key concepts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-lavender-200 bg-lavender-50 px-3 py-1.5 text-xs font-bold text-lavender-600 hover:bg-lavender-100 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Sample'}
          </button>
        </div>

        <div className="whitespace-pre-wrap rounded-2xl border border-cream-200 bg-cream-50/70 p-4 text-sm font-medium leading-relaxed text-ink-900">
          {evaluation.improvedSampleAnswer}
        </div>

        <details className="rounded-2xl border border-lavender-100 bg-lavender-50/40 p-4">
          <summary className="cursor-pointer text-xs font-extrabold text-lavender-600">
            View Submitted Question & Your Original Answer
          </summary>
          <div className="mt-3 space-y-3 text-xs sm:text-sm">
            <div>
              <p className="font-bold text-ink-900">Question:</p>
              <p className="mt-0.5 text-ink-700">{evaluation.questionText}</p>
            </div>
            {evaluation.referenceAnswer && (
              <div>
                <p className="font-bold text-ink-900">Marking Scheme / Reference Answer:</p>
                <p className="mt-0.5 whitespace-pre-wrap text-ink-700">
                  {evaluation.referenceAnswer}
                </p>
              </div>
            )}
            <div>
              <p className="font-bold text-ink-900">Your Answer:</p>
              <p className="mt-0.5 whitespace-pre-wrap text-ink-700">{evaluation.studentAnswer}</p>
            </div>
          </div>
        </details>
      </Card>
    </div>
  );
};
