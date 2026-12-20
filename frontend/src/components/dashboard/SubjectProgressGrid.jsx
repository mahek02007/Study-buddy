import { BookMarked } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { ProgressBar } from '../common/ProgressBar.jsx';
import { SAMPLE_SUBJECT_PROGRESS } from '../../data/sampleData.js';

export const SubjectProgressGrid = () => (
  <section aria-label="Subject-wise progress">
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="font-display text-lg font-bold text-ink-900">Subject Progress</h2>
      <span className="text-xs font-semibold text-ink-500">Temporary sample metrics</span>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {SAMPLE_SUBJECT_PROGRESS.map((subject) => (
        <Card key={subject.id} tone={subject.tone} hover className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-ink-700 shadow-soft"><BookMarked className="h-5 w-5" /></div>
            <span className="font-display text-xl font-extrabold text-ink-900">{subject.progress}%</span>
          </div>
          <h3 className="mt-4 font-display text-base font-bold text-ink-900">{subject.name}</h3>
          <p className="mt-0.5 text-xs font-semibold text-ink-500">{subject.topicCount} · {subject.hours} hrs</p>
          <div className="mt-4"><ProgressBar value={subject.progress} color={subject.barColor} /></div>
        </Card>
      ))}
    </div>
  </section>
);
