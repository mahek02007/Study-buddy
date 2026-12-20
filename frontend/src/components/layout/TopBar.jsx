import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Menu, ChevronDown, Settings, Sparkles, LogOut } from 'lucide-react';
import { SAMPLE_NOTIFICATIONS } from '../../data/sampleData.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { cn } from '../../utils/cn.js';

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const LEVEL_LABELS = {
  SCHOOL: 'School Student',
  COLLEGE: 'College Learner',
  COMPETITIVE: 'Competitive Exam',
};

export const TopBar = ({ onOpenSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState(SAMPLE_NOTIFICATIONS);
  const [loggingOut, setLoggingOut] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Student';
  const educationLabel = LEVEL_LABELS[user?.educationLevel] || 'Learner';

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setProfileOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  return (
    <header className="sticky top-0 z-30 h-18 border-b border-lavender-100/80 bg-white/80 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: mobile menu + greeting */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="inline-flex lg:hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-lavender-100 bg-white text-ink-700 hover:bg-lavender-50"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <p className="truncate font-display text-base sm:text-lg font-bold text-ink-900">
              {getTimeGreeting()}, {firstName} <span aria-hidden="true">👋</span>
            </p>
            <p className="hidden sm:block text-xs font-semibold text-ink-500">
              {todayLabel} · {educationLabel}
            </p>
          </div>
        </div>

        {/* Right: Quick AI link, notifications, profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/tutor"
            className="hidden md:inline-flex items-center gap-1.5 rounded-2xl bg-lavender-100 px-3.5 py-2 text-xs font-bold text-lavender-600 transition-colors hover:bg-lavender-200/80"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ask AI Tutor
          </Link>

          {/* Notifications dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-lavender-100 bg-white text-ink-700 transition-colors hover:bg-lavender-50 cursor-pointer"
              aria-label="Notifications"
              aria-expanded={notifOpen}
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-peach-400 px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-3xl border border-lavender-100 bg-white p-4 shadow-float">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-lavender-100">
                  <div>
                    <p className="font-display text-sm font-bold text-ink-900">Notifications</p>
                    <p className="text-[11px] font-semibold text-ink-500">Sample alerts preview</p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-bold text-lavender-600 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <ul className="mt-3 space-y-2.5">
                  {notifications.map((item) => (
                    <li
                      key={item.id}
                      className={cn(
                        'rounded-2xl border p-3 transition-colors',
                        item.unread
                          ? 'border-lavender-200 bg-lavender-50/60'
                          : 'border-cream-200 bg-cream-50/60',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-ink-900">{item.title}</p>
                        <span className="text-[10px] font-semibold text-ink-500 shrink-0">
                          {item.time}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-ink-700">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Profile dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2.5 rounded-2xl border border-lavender-100 bg-white py-1.5 pl-1.5 pr-3 transition-colors hover:bg-lavender-50 cursor-pointer"
              aria-expanded={profileOpen}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-mint-100 font-display text-xs font-extrabold text-mint-600">
                {getInitials(user?.name)}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold leading-none text-ink-900">{firstName}</p>
                <p className="mt-0.5 text-[10px] font-semibold text-ink-500">{educationLabel}</p>
              </div>
              <ChevronDown className="hidden sm:block h-4 w-4 text-ink-500" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-3xl border border-lavender-100 bg-white p-3 shadow-float">
                <div className="rounded-2xl bg-lavender-50 px-3.5 py-3">
                  <p className="font-display text-sm font-bold text-ink-900 truncate">
                    {user?.name}
                  </p>
                  <p className="text-xs font-medium text-ink-500 truncate">{user?.email}</p>
                </div>
                <div className="mt-2 space-y-1">
                  <Link
                    to="/progress"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-ink-700 hover:bg-cream-100"
                  >
                    <Sparkles className="h-4 w-4 text-lavender-600" />
                    My Progress
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-ink-700 hover:bg-cream-100"
                  >
                    <Settings className="h-4 w-4 text-ink-500" />
                    Profile & Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-peach-500 hover:bg-peach-50 cursor-pointer disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    {loggingOut ? 'Signing out...' : 'Sign Out'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
