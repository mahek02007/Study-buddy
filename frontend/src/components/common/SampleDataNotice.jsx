import { Info } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export const SampleDataNotice = ({
  text = 'Temporary sample data shown until this feature is connected to PostgreSQL.',
  compact = false,
  className = '',
}) => {
  if (compact) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 rounded-full border border-cream-200 bg-cream-100 px-2.5 py-0.5 text-[11px] font-bold text-ink-500', className)}>
        <Info className="h-3 w-3 text-peach-500" />
        Sample data
      </span>
    );
  }
  return (
    <div className={cn('flex items-start gap-2.5 rounded-2xl border border-cream-200 bg-cream-100/90 px-4 py-3 text-xs sm:text-sm font-medium text-ink-700', className)}>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
      <p><span className="font-bold text-ink-900">Preview mode:</span> {text}</p>
    </div>
  );
};
