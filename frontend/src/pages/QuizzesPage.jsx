import { useState } from 'react';
import { ClipboardCheck, Clock, Play, CheckCircle2, RotateCcw } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { SAMPLE_QUIZZES_LIST, SAMPLE_QUIZ_QUESTIONS } from '../data/sampleData.js';
import { cn } from '../utils/cn.js';

const SUBJECT_FILTERS = ['All', 'Mathematics', 'Physics', 'Biology', 'Computer Science'];

export const QuizzesPage = () => {
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [activeQuiz, setActiveQuiz] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const filteredQuizzes = SAMPLE_QUIZZES_LIST.filter((q) => subjectFilter === 'All' || q.subject === subjectFilter);
  const currentQuestion = SAMPLE_QUIZ_QUESTIONS[questionIndex];

  const startSampleQuiz = () => { setActiveQuiz(true); setQuestionIndex(0); setSelectedOption(null); setScore(0); setFinished(false); };
  const handleSelectOption = (idx) => { if (selectedOption !== null) return; setSelectedOption(idx); if (idx === currentQuestion.answerIndex) setScore((s) => s + 1); };
  const handleNext = () => { if (questionIndex + 1 < SAMPLE_QUIZ_QUESTIONS.length) { setQuestionIndex((i) => i + 1); setSelectedOption(null); } else setFinished(true); };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Active Recall" title="Practice & Quizzes" description="Test your understanding with topic quizzes and instant explanations." actions={<Button onClick={startSampleQuiz}><Play className="h-4 w-4" />Try Sample Quick Quiz</Button>} />
      {activeQuiz && (
        <Card tone="lavender" className="p-6">
          {!finished ? (
            <>
              <div className="flex items-center justify-between"><Badge color="lavender">Question {questionIndex + 1} / {SAMPLE_QUIZ_QUESTIONS.length}</Badge><button type="button" onClick={() => setActiveQuiz(false)} className="text-xs font-bold text-ink-500 cursor-pointer">Close</button></div>
              <ProgressBar value={((questionIndex + 1) / SAMPLE_QUIZ_QUESTIONS.length) * 100} className="mt-4" />
              <h2 className="mt-5 font-display text-lg font-bold text-ink-900">{currentQuestion.question}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((opt, idx) => {
                  const isCorrect = idx === currentQuestion.answerIndex;
                  const isSelected = idx === selectedOption;
                  let style = 'border-lavender-200 bg-white hover:bg-lavender-50';
                  if (selectedOption !== null) {
                    if (isCorrect) style = 'border-mint-500 bg-mint-50 text-mint-600';
                    else if (isSelected) style = 'border-peach-500 bg-peach-50 text-peach-500';
                    else style = 'border-lavender-100 bg-white/70 opacity-70';
                  }
                  return <button key={opt} type="button" onClick={() => handleSelectOption(idx)} className={cn('rounded-2xl border px-4 py-3.5 text-left text-sm font-bold cursor-pointer', style)}>{opt}</button>;
                })}
              </div>
              {selectedOption !== null && (
                <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-white/90 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs sm:text-sm font-medium text-ink-700"><strong className="text-lavender-600">Explanation:</strong> {currentQuestion.explanation}</p>
                  <Button size="sm" onClick={handleNext}>{questionIndex + 1 < SAMPLE_QUIZ_QUESTIONS.length ? 'Next' : 'See Result'}</Button>
                </div>
              )}
            </>
          ) : (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-100 text-mint-600"><CheckCircle2 className="h-8 w-8" /></div>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-ink-900">Sample Score: {score} / {SAMPLE_QUIZ_QUESTIONS.length}</h2>
              <div className="mt-5 flex justify-center gap-3"><Button variant="secondary" onClick={startSampleQuiz}><RotateCcw className="h-4 w-4" />Retry</Button><Button onClick={() => setActiveQuiz(false)}>Done</Button></div>
            </div>
          )}
        </Card>
      )}
      <div className="flex flex-wrap gap-2">{SUBJECT_FILTERS.map((s) => (<button key={s} type="button" onClick={() => setSubjectFilter(s)} className={cn('rounded-full border px-4 py-1.5 text-xs font-bold cursor-pointer', subjectFilter === s ? 'border-lavender-500 bg-lavender-500 text-white' : 'border-lavender-100 bg-white text-ink-700')}>{s}</button>))}</div>
      <div className="grid gap-5 md:grid-cols-2">
        {filteredQuizzes.map((quiz) => (
          <Card key={quiz.id} tone={quiz.tone} hover className="flex flex-col p-6">
            <div className="flex items-start justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-ink-700 shadow-soft"><ClipboardCheck className="h-5 w-5" /></div><Badge color={quiz.tone}>{quiz.difficulty}</Badge></div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink-900">{quiz.title}</h3>
            <p className="mt-1 text-xs font-semibold text-ink-500">{quiz.subject} · {quiz.questions} questions · <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {quiz.duration}</span></p>
            <div className="mt-5"><div className="mb-1.5 flex justify-between text-xs font-bold"><span className="text-ink-500">Best sample score</span><span className="text-ink-900">{quiz.bestScore}%</span></div><ProgressBar value={quiz.bestScore} color={quiz.tone === 'peach' ? 'peach' : quiz.tone === 'mint' ? 'mint' : 'lavender'} /></div>
            <div className="mt-5 flex justify-end"><Button variant="secondary" size="sm" onClick={startSampleQuiz}><Play className="h-3.5 w-3.5" />Practice Preview</Button></div>
          </Card>
        ))}
      </div>
    </div>
  );
};
