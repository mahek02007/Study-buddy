import { Card } from './Card.jsx';
import { cn } from '../../utils/cn.js';

const ICON_TONE = {
  lavender: 'bg-lavender-100 text-lavender-600',
  peach: 'bg-peach-100 text-peach-500',
  mint: 'bg-mint-100 text-mint-600',
  cream: 'bg-cream-100 text-ink-700',
};

export const StatCard = ({ icon: Icon, label, value, sublabel, tone = 'lavender', cardTone = 'white', children, className = '' }) => (
  <Card tone={cardTone} hover className={cn('p-5', className)}>
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-ink-500">{label}</p>
        <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-ink-900">{value}</p>
        {sublabel && <p className="mt-1 text-xs font-semibold text-ink-500">{sublabel}</p>}
      </div>
      <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', ICON_TONE[tone] || ICON_TONE.lavender)}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
    {children && <div className="mt-4">{children}</div>}
  </Card>
);
