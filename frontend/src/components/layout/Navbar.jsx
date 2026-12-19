import { useState } from 'react';
import { BookOpen, Menu, X } from 'lucide-react';
import { PageContainer } from './PageContainer.jsx';
import { StatusPill } from '../common/StatusPill.jsx';

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'System Status', href: '#system-status' },
  { label: 'Roadmap', href: '#roadmap' },
];

export const Navbar = ({ statusState, statusLabel }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-lavender-100/80 bg-white/80 backdrop-blur-md">
      <PageContainer className="flex h-18 items-center justify-between gap-4">
        <a href="#overview" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lavender-100 text-lavender-600 shadow-soft transition-transform duration-200 group-hover:scale-105">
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
        </a>

        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-ink-700 transition-colors duration-200 hover:text-lavender-600"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden sm:flex items-center gap-3">
          <StatusPill state={statusState} label={statusLabel} />
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-xl border border-lavender-100 bg-white text-ink-700 transition-colors hover:bg-lavender-50"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </PageContainer>

      {menuOpen && (
        <div className="md:hidden border-t border-lavender-100 bg-white/95 backdrop-blur-md">
          <PageContainer className="flex flex-col gap-3 py-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-ink-700 hover:bg-lavender-50 hover:text-lavender-600"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-2 border-t border-lavender-100">
              <StatusPill state={statusState} label={statusLabel} />
            </div>
          </PageContainer>
        </div>
      )}
    </header>
  );
};
