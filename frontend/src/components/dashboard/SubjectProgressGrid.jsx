import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, Plus, ArrowRight } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Button } from '../common/Button.jsx';
import { ProgressBar } from '../common/ProgressBar.jsx';
import { fetchSubjects } from '../../services/subjectService.js';

const TONES = ['lavender', 'peach', 'mint', 'cream'];

export const SubjectProgressGrid = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchSubjects()
      .then((data) => {
        if (active) setSubjects(data);
      })
      .catch(() => {
        if (active) setSubjects([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section aria-label="Subject-wise progress">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-ink-900">Your Subjects & Syllabus</h2>
        <Link
          to="/subjects"
          className="inline-flex items-center gap-1 text-xs font-bold text-lavender-600 hover:underline"
        >
          Manage subjects <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2].map((n) => (
            <Card key={n} tone="white" className="h-40 animate-pulse p-5" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <Card tone="lavender" className="flex flex-col items-center justify-between gap-4 p-6 sm:flex-row">
          <div>
            <h3 className="font-display text-base font-extrabold text-ink-900">
              Add your first subject to track real syllabus progress
            </h3>
            <p className="mt-1 text-xs font-semibold text-ink-700">
              Create subjects, organize chapters & topics, and upload PDF study materials.
            </p>
          </div>
          <Link to="/subjects" className="shrink-0">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Subject
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {subjects.slice(0, 4).map((subject, idx) => {
            const tone = TONES[idx % TONES.length];
            const stats = subject.syllabusStats || {
              totalTopics: 0,
              completedTopics: 0,
              completionPercentage: 0,
            };
            const barColor = tone === 'peach' ? 'peach' : tone === 'mint' ? 'mint' : 'lavender';

            return (
              <Link key={subject.id} to={`/subjects/${subject.id}`} className="block">
                <Card tone={tone} hover className="h-full p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
                      <BookMarked className="h-5 w-5" />
                    </div>
                    <span className="font-display text-xl font-extrabold text-ink-900">
                      {stats.completionPercentage}%
                    </span>
                  </div>
                  <h3 className="mt-4 truncate font-display text-base font-bold text-ink-900">
                    {subject.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-ink-500">
                    {stats.completedTopics} / {stats.totalTopics} topics ·{' '}
                    {subject._count?.studyMaterials ?? 0} PDFs
                  </p>
                  <div className="mt-4">
                    <ProgressBar value={stats.completionPercentage} color={barColor} />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};
