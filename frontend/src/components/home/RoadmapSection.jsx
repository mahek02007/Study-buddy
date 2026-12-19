import { MessageSquareHeart, NotebookPen, ListChecks, LineChart } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';

const ROADMAP_ITEMS = [
  {
    title: 'AI Tutor Chat',
    description:
      'Step-by-step explanations tailored to school, college, and competitive-exam depth via a secure backend LLM API.',
    icon: MessageSquareHeart,
    tone: 'lavender',
    iconBg: 'bg-white text-lavender-600',
  },
  {
    title: 'Smart Notes & Summaries',
    description:
      'Organize syllabus topics, generate concise revision cards, and save structured study notes in PostgreSQL.',
    icon: NotebookPen,
    tone: 'peach',
    iconBg: 'bg-white text-peach-500',
  },
  {
    title: 'Practice Quizzes',
    description:
      'Adaptive mock tests and instant feedback loops designed to reinforce weak concepts before exam day.',
    icon: ListChecks,
    tone: 'mint',
    iconBg: 'bg-white text-mint-600',
  },
  {
    title: 'Progress Analytics',
    description:
      'Visual study streaks, topic mastery breakdowns, and weekly goal tracking powered by Recharts.',
    icon: LineChart,
    tone: 'cream',
    iconBg: 'bg-white text-ink-700',
  },
];

export const RoadmapSection = () => {
  return (
    <section id="roadmap" className="scroll-mt-24 py-10">
      <div className="mb-8 flex flex-col gap-2 text-center sm:text-left">
        <p className="text-xs font-bold uppercase tracking-wider text-mint-600">
          What Comes Next
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-900">
          Modular Learning Suite Roadmap
        </h2>
        <p className="max-w-2xl text-sm sm:text-base font-medium text-ink-500">
          The workspace foundation is ready. Each feature module below will plug cleanly into the
          frontend pages and Express API routes in upcoming milestones.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ROADMAP_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} tone={item.tone} hover className="flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-soft ${item.iconBg}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <Badge color={item.tone}>Planned</Badge>
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-ink-900">{item.title}</h3>
              <p className="mt-2 text-sm font-medium leading-relaxed text-ink-700">
                {item.description}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
};
