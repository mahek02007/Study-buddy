import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { BellRing, X } from 'lucide-react';
import { Sidebar } from './Sidebar.jsx';
import { TopBar } from './TopBar.jsx';
import { useReminders } from '../../context/ReminderContext.jsx';

export const AppLayout = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { activeAlert, dismissAlert } = useReminders();

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenSidebar={() => setMobileSidebarOpen(true)} />
        {activeAlert && (
          <div className="mx-4 mt-4 sm:mx-6 lg:mx-8">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-xs sm:text-sm font-bold text-ink-900 shadow-soft">
              <div className="flex items-center gap-2.5">
                <BellRing className="h-4.5 w-4.5 shrink-0 text-peach-500 animate-bounce" />
                <span>
                  Reminder due: <strong>{activeAlert.title}</strong>
                  {activeAlert.subject?.name ? ` (${activeAlert.subject.name})` : ''}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to="/reminders"
                  onClick={dismissAlert}
                  className="text-xs font-extrabold text-lavender-600 hover:underline"
                >
                  View
                </Link>
                <button
                  type="button"
                  onClick={dismissAlert}
                  className="rounded-lg p-1 text-ink-500 hover:bg-white dark:hover:bg-[#292943] cursor-pointer"
                  aria-label="Dismiss reminder alert"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
