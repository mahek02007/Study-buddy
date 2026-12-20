import { cn } from '../../utils/cn.js';
import { SampleDataNotice } from './SampleDataNotice.jsx';

export const PageHeader = ({ eyebrow, title, description, showSampleBadge = true, actions = null, className = '' }) => (
  <div className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {eyebrow && <p className="text-xs font-bold uppercase tracking-wider text-lavender-600">{eyebrow}</p>}
        {showSampleBadge && <SampleDataNotice compact />}
      </div>
      <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-ink-900">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-sm font-medium text-ink-500">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </div>
);
