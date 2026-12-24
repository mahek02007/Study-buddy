import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookMarked,
  CalendarDays,
  Sparkles,
  ClipboardCheck,
  FileCheck2,
  NotebookPen,
  Layers,
  TrendingUp,
  Timer,
  Bell,
  Settings,
  BookOpen,
  Flame,
  X,
} from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { fetchAnalyticsOverview } from '../../services/productivityService.js';

export const SIDEBAR_ITEMS = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Subjects & Syllabus', to: '/subjects', icon: BookMarked },
  { label: 'Study Planner', to: '/planner', icon: CalendarDays },
  { label: 'AI Study Tutor', to: '/tutor', icon: Sparkles },
  { label: 'Practice & Quizzes', to: '/quizzes', icon: ClipboardCheck },
  { label: 'Answer Evaluator', to: '/evaluate', icon: FileCheck2 },
  { label: 'Notes', to: '/notes', icon: NotebookPen },
  { label: 'Flashcards', to: '/flashcards', icon: Layers },
  { label: 'My Progress', to: '/progress', icon: TrendingUp },
  { label: 'Focus Timer', to: '/focus', icon: Timer },
  { label: 'Reminders', to: '/reminders', icon: Bell },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export const Sidebar = ({ mobileOpen, onClose }) => {
  const [streakDays, setStreakDays] = useState(0);

  useEffect(() => {
    fetchAnalyticsOverview()
      .then((data) => setStreakDays(data?.summary?.currentStreakDays ?? 0))
      .catch(() => {});
  }, []);

  const navContent = (
    <div className="flex h-full flex-col bg-white/95 dark:bg-[#19192B] backdrop-blur-md border-r border-lavender-100 transition-colors duration-200">
      <div className="flex h-18 items-center justify-between px-5 border-b border-lavender-100/70">
        <NavLink to="/" onClick={onClose} className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lavender-100 text-lavender-600 shadow-soft transition-transform duration-200 group-hover:scale-105">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-extrabold leading-none text-ink-900">Study Buddy</p>
            <p className="mt-1 text-[11px] font-semibold text-ink-500">Learning Companion</p>
          </div>
        </NavLink>
        <button type="button" onClick={onClose} className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-xl text-ink-500 hover:bg-lavender-50" aria-label="Close sidebar">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 py-5" aria-label="Main navigation">
        <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-wider text-ink-300">Workspace</p>
        <ul className="space-y-1">
          {SIDEBAR_ITEMS.map(({ label, to, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-bold transition-all duration-200',
                    isActive ? 'bg-lavender-100 text-lavender-600 shadow-soft' : 'text-ink-700 hover:bg-cream-100 hover:text-ink-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('h-4.5 w-4.5 shrink-0', isActive ? 'text-lavender-600' : 'text-ink-500')} />
                    <span className="truncate">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 pt-2">
        <div className="rounded-2xl border border-peach-200/80 bg-peach-50 p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-[#202038] text-peach-500 shadow-soft">
              <Flame className="h-5 w-5 fill-peach-400 text-peach-500" />
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-ink-900">
                {streakDays} day{streakDays === 1 ? '' : 's'} streak
              </p>
              <p className="text-[11px] font-semibold text-ink-500">Live study streak</p>
            </div>
          </div>
          <NavLink to="/focus" onClick={onClose} className="mt-3 block w-full rounded-xl bg-white dark:bg-[#292943] px-3 py-2 text-center text-xs font-bold text-peach-500 shadow-soft transition-colors hover:bg-peach-100">
            Start Focus Session
          </NavLink>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-68 lg:shrink-0">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-ink-900/25 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
          <aside className="relative h-full w-72 max-w-[85vw] shadow-float">{navContent}</aside>
        </div>
      )}
    </>
  );
};
