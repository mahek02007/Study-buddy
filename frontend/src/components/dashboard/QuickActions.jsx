import { Link } from 'react-router-dom';
import { BookMarked, Sparkles, FileCheck2, ClipboardCheck, ArrowRight } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const ACTIONS = [
  { label: 'Subjects & Syllabus', hint: 'Manage chapters & PDFs', to: '/subjects', icon: BookMarked, cardClass: 'bg-cream-100 border-cream-200 hover:bg-cream-200/60', iconClass: 'bg-white text-ink-700' },
  { label: 'Ask AI Tutor', hint: 'Grounded Q&A chat', to: '/tutor', icon: Sparkles, cardClass: 'bg-lavender-50 border-lavender-200 hover:bg-lavender-100/80', iconClass: 'bg-white text-lavender-600' },
  { label: 'Answer Evaluator', hint: 'AI marks & feedback', to: '/evaluate', icon: FileCheck2, cardClass: 'bg-peach-50 border-peach-200 hover:bg-peach-100/80', iconClass: 'bg-white text-peach-500' },
  { label: 'Take a Quiz', hint: 'Generate AI quiz', to: '/quizzes', icon: ClipboardCheck, cardClass: 'bg-mint-50 border-mint-200 hover:bg-mint-100/80', iconClass: 'bg-white text-mint-600' },
];

export const QuickActions = () => (
  <section aria-label="Quick actions">
    <div className="mb-3"><h2 className="font-display text-lg font-bold text-ink-900">Quick Actions</h2></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {ACTIONS.map(({ label, hint, to, icon: Icon, cardClass, iconClass }) => (
        <Link key={to} to={to} className={cn('group flex items-center justify-between gap-3 rounded-3xl border p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card', cardClass)}>
          <div className="flex items-center gap-3 min-w-0">
            <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-soft', iconClass)}><Icon className="h-5 w-5" /></div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-ink-900">{label}</p>
              <p className="truncate text-xs font-semibold text-ink-500">{hint}</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-ink-500 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      ))}
    </div>
  </section>
);
