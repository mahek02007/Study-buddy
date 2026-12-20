import { cn } from '../../utils/cn.js';

const BAR_COLORS = { lavender: 'bg-lavender-500', peach: 'bg-peach-400', mint: 'bg-mint-500', ink: 'bg-ink-700' };
const TRACK_COLORS = { lavender: 'bg-lavender-100', peach: 'bg-peach-100', mint: 'bg-mint-100', ink: 'bg-cream-200' };

export const ProgressBar = ({ value = 0, color = 'lavender', height = 'md', className = '' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const heightClass = height === 'sm' ? 'h-2' : height === 'lg' ? 'h-3.5' : 'h-2.5';
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full', TRACK_COLORS[color] || TRACK_COLORS.lavender, heightClass, className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full transition-all duration-500 ease-out', BAR_COLORS[color] || BAR_COLORS.lavender)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
