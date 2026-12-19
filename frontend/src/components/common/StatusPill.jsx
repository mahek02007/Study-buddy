import { cn } from '../../utils/cn.js';

const STATUS_STYLES = {
  connected: {
    pill: 'bg-mint-100 text-mint-600 border-mint-200',
    dot: 'bg-mint-500',
  },
  degraded: {
    pill: 'bg-peach-100 text-peach-500 border-peach-200',
    dot: 'bg-peach-400',
  },
  offline: {
    pill: 'bg-cream-100 text-ink-700 border-cream-200',
    dot: 'bg-ink-500',
  },
  loading: {
    pill: 'bg-lavender-100 text-lavender-600 border-lavender-200',
    dot: 'bg-lavender-500 animate-pulse',
  },
};

export const StatusPill = ({ state = 'loading', label, className = '' }) => {
  const styles = STATUS_STYLES[state] || STATUS_STYLES.offline;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-200',
        styles.pill,
        className,
      )}
    >
      <span className={cn('h-2 w-2 rounded-full', styles.dot)} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
