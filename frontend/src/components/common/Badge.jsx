import { cn } from '../../utils/cn.js';

const COLOR_STYLES = {
  lavender: 'bg-lavender-100 text-lavender-600 border-lavender-200',
  peach: 'bg-peach-100 text-peach-500 border-peach-200',
  mint: 'bg-mint-100 text-mint-600 border-mint-200',
  cream: 'bg-cream-100 text-ink-700 border-cream-200',
};

export const Badge = ({ children, color = 'lavender', className = '' }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide',
        COLOR_STYLES[color],
        className,
      )}
    >
      {children}
    </span>
  );
};
