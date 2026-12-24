import { Link } from 'react-router-dom';
import { BookOpen, Sparkles, Sun, Moon } from 'lucide-react';
import { StudyMascot } from '../illustrations/StudyMascot.jsx';
import { Badge } from '../common/Badge.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

export const AuthLayout = ({ title, subtitle, children, footer }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-2xl border border-lavender-100 bg-white dark:bg-[#202038] text-ink-700 shadow-soft transition-colors hover:bg-lavender-50 cursor-pointer"
      >
        {isDark ? <Sun className="h-4.5 w-4.5 text-peach-400" /> : <Moon className="h-4.5 w-4.5 text-lavender-600" />}
      </button>
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2.25rem] border border-white dark:border-[#34334D] bg-white/85 dark:bg-[#202038]/95 shadow-float backdrop-blur-md lg:grid-cols-12">
        {/* Left playful pastel welcome panel */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-lavender-100 via-cream-50 to-mint-100 p-8 lg:col-span-5 lg:flex">
          <Link to="/login" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#292943] text-lavender-600 shadow-soft">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg font-extrabold leading-none text-ink-900">
                Study Buddy
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-ink-500">
                AI Learning Companion
              </p>
            </div>
          </Link>

          <div className="my-6">
            <StudyMascot className="max-w-[260px]" />
          </div>

          <div className="space-y-2">
            <Badge color="lavender">
              <Sparkles className="h-3.5 w-3.5" />
              Built for every learner
            </Badge>
            <p className="font-display text-xl font-extrabold leading-snug text-ink-900">
              Calm planning, smart recall, and real progress tracking.
            </p>
            <p className="text-xs font-semibold text-ink-700">
              Your account is secured with bcrypt password hashing and HTTP-only JWT sessions.
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
          {/* Mobile brand header */}
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender-100 text-lavender-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <p className="font-display text-lg font-extrabold text-ink-900">Study Buddy</p>
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink-900">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-sm font-medium text-ink-500">{subtitle}</p>
            )}
          </div>

          <div className="mt-6">{children}</div>

          {footer && <div className="mt-6 text-center text-sm font-medium text-ink-500">{footer}</div>}
        </div>
      </div>
    </div>
  );
};
