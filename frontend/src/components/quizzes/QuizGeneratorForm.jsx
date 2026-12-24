import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  BookMarked,
  FileText,
  Layers,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Button } from '../common/Button.jsx';
import { fetchSubjectById } from '../../services/subjectService.js';
import { generateAndSaveQuiz } from '../../services/quizService.js';
import { extractApiError } from '../../services/axiosClient.js';
import { cn } from '../../utils/cn.js';

const DIFFICULTIES = [
  { value: 'EASY', label: 'Easy', activeClass: 'border-mint-500 bg-mint-100 text-mint-600' },
  { value: 'MEDIUM', label: 'Medium', activeClass: 'border-lavender-500 bg-lavender-100 text-lavender-600' },
  { value: 'HARD', label: 'Hard', activeClass: 'border-peach-500 bg-peach-100 text-peach-500' },
];

const QUESTION_TYPES = [
  { value: 'MULTIPLE_CHOICE', label: 'Multiple Choice (MCQ)' },
  { value: 'SHORT_ANSWER', label: 'Descriptive (Short Answer)' },
];

export const QuizGeneratorForm = ({ subjects = [], onQuizGenerated }) => {
  const [subjectId, setSubjectId] = useState('');
  const [subjectDetail, setSubjectDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [syllabusTopicId, setSyllabusTopicId] = useState('');
  const [materialId, setMaterialId] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [questionCount, setQuestionCount] = useState(5);
  const [questionType, setQuestionType] = useState('MULTIPLE_CHOICE');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!subjectId && subjects.length > 0) {
      setSubjectId(subjects[0].id);
    }
  }, [subjects, subjectId]);

  useEffect(() => {
    if (!subjectId) {
      setSubjectDetail(null);
      return;
    }
    let active = true;
    setLoadingDetail(true);
    setSyllabusTopicId('');
    setMaterialId('');

    fetchSubjectById(subjectId)
      .then((detail) => {
        if (active) setSubjectDetail(detail);
      })
      .catch(() => {
        if (active) setSubjectDetail(null);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [subjectId]);

  const topics = subjectDetail?.syllabusTopics || [];
  const materials = (subjectDetail?.studyMaterials || []).filter((m) =>
    Boolean(m.extractedText && m.extractedText.trim()),
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!subjectId) {
      setError('Please create and select a subject first.');
      return;
    }

    setGenerating(true);
    try {
      const quiz = await generateAndSaveQuiz({
        subjectId,
        ...(syllabusTopicId ? { syllabusTopicId } : {}),
        ...(materialId ? { materialId } : {}),
        ...(topicTitle.trim() ? { topicTitle: topicTitle.trim() } : {}),
        difficulty,
        questionCount: Number(questionCount),
        questionType,
      });
      onQuizGenerated(quiz);
    } catch (err) {
      setError(extractApiError(err, 'Failed to generate AI quiz. Please try again.').message);
    } finally {
      setGenerating(false);
    }
  };

  if (subjects.length === 0) {
    return (
      <Card tone="lavender" className="p-6 text-center">
        <BookMarked className="mx-auto h-8 w-8 text-lavender-600" />
        <h2 className="mt-3 font-display text-lg font-extrabold text-ink-900">
          Add a Subject to Generate Grounded Quizzes
        </h2>
        <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm font-medium text-ink-700">
          LearnSphere generates questions directly from your subjects, syllabus chapters, and
          uploaded PDF materials.
        </p>
        <Link to="/subjects" className="mt-4 inline-block">
          <Button size="sm">Go to Subjects & Syllabus</Button>
        </Link>
      </Card>
    );
  }

  return (
    <Card tone="white" className="p-6">
      <div className="flex items-center gap-3 border-b border-lavender-100 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lavender-100 text-lavender-600">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-extrabold text-ink-900">
            Generate AI Practice Quiz
          </h2>
          <p className="text-xs font-semibold text-ink-500">
            Grounded strictly in your chosen subject, syllabus topic, or uploaded PDF
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-xs sm:text-sm font-bold text-ink-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          {/* Subject */}
          <div>
            <label
              htmlFor="quiz-subject"
              className="flex items-center gap-1.5 text-xs font-bold text-ink-700"
            >
              <BookMarked className="h-3.5 w-3.5 text-lavender-600" />
              Subject *
            </label>
            <select
              id="quiz-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Syllabus Chapter / Topic */}
          <div>
            <label
              htmlFor="quiz-syllabus-topic"
              className="flex items-center gap-1.5 text-xs font-bold text-ink-700"
            >
              <Layers className="h-3.5 w-3.5 text-mint-600" />
              Chapter / Syllabus Topic
            </label>
            <select
              id="quiz-syllabus-topic"
              value={syllabusTopicId}
              onChange={(e) => setSyllabusTopicId(e.target.value)}
              disabled={loadingDetail}
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            >
              <option value="">
                {loadingDetail
                  ? 'Loading topics...'
                  : topics.length > 0
                    ? 'All topics / Use custom focus'
                    : 'No saved topics yet'}
              </option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.chapter ? `${t.chapter} — ${t.title}` : t.title}
                </option>
              ))}
            </select>
          </div>

          {/* Uploaded Study Material PDF */}
          <div>
            <label
              htmlFor="quiz-material"
              className="flex items-center gap-1.5 text-xs font-bold text-ink-700"
            >
              <FileText className="h-3.5 w-3.5 text-peach-500" />
              Uploaded PDF Material
            </label>
            <select
              id="quiz-material"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              disabled={loadingDetail}
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            >
              <option value="">
                {materials.length > 0
                  ? 'Auto (combine subject materials)'
                  : 'No PDFs with text uploaded'}
              </option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fileName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-12">
          {/* Custom topic/chapter focus */}
          <div className="md:col-span-5">
            <label htmlFor="quiz-custom-topic" className="block text-xs font-bold text-ink-700">
              Topic or Focus Area{' '}
              <span className="text-ink-300">(optional if topic/PDF selected)</span>
            </label>
            <input
              id="quiz-custom-topic"
              type="text"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="e.g., Newton’s Second Law, Chapter 3..."
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Question Type */}
          <div className="md:col-span-4">
            <label htmlFor="quiz-type" className="block text-xs font-bold text-ink-700">
              Question Type
            </label>
            <select
              id="quiz-type"
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-3.5 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            >
              {QUESTION_TYPES.map((qt) => (
                <option key={qt.value} value={qt.value}>
                  {qt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Question Count */}
          <div className="md:col-span-3">
            <label htmlFor="quiz-count" className="block text-xs font-bold text-ink-700">
              Questions (1–15)
            </label>
            <input
              id="quiz-count"
              type="number"
              min="1"
              max="15"
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-lavender-200 bg-cream-50/50 px-4 py-2.5 text-sm font-semibold text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          {/* Difficulty selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-ink-700 mr-1">Difficulty:</span>
            {DIFFICULTIES.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => setDifficulty(d.value)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-xs font-bold transition-all cursor-pointer',
                  difficulty === d.value
                    ? d.activeClass
                    : 'border-lavender-100 bg-white text-ink-500 hover:bg-cream-100',
                )}
              >
                {d.label}
              </button>
            ))}
          </div>

          <Button type="submit" size="lg" disabled={generating}>
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Quiz...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate & Start Quiz
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
};
