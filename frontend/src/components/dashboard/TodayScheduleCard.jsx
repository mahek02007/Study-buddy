import { Link } from 'react-router-dom';
import { CalendarDays, ArrowRight } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { SAMPLE_TODAY_SCHEDULE } from '../../data/sampleData.js';
import { cn } from '../../utils/cn.js';

const STATUS_DOT = { completed: 'bg-mint-500 ring-mint-100', current: 'bg-lavender-500 ring-lavender-100 animate-pulse', upcoming: 'bg-ink-300 ring-cream-100' };

export const TodayScheduleCard = () => (
  <Card tone="white" className="flex h-full flex-col p-6">
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-peach-100 text-peach-500"><CalendarDays className="h-4.5 w-4.5" /></div>
        <div>
          <h2 className="font-display text-lg font-bold text-ink-900">Today’s Schedule</h2>
          <p className="text-xs font-semibold text-ink-500">Planned study blocks</p>
        </div>
      </div>
      <Link to="/planner" className="inline-flex items-center gap-1 text-xs font-bold text-lavender-600 hover:underline shrink-0">Planner <ArrowRight className="h-3.5 w-3.5" /></Link>
    </div>
    <ol className="relative mt-5 flex-1 space-y-3 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-lavender-100">
      {SAMPLE_TODAY_SCHEDULE.map((item) => (
        <li key={item.id} className="relative flex items-start gap-3.5 pl-7">
          <span className={cn('absolute left-1 top-3 h-3 w-3 rounded-full ring-4', STATUS_DOT[item.status] || STATUS_DOT.upcoming)} aria-hidden="true" />
          <div className={cn('flex-1 rounded-2xl border p-3', item.status === 'current' ? 'border-lavender-200 bg-lavender-50' : 'border-lavender-100/80 bg-white')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-ink-500">{item.time} – {item.endTime}</span>
              <Badge color={item.status === 'current' ? 'lavender' : item.tone}>{item.status === 'current' ? 'In progress' : item.type}</Badge>
            </div>
            <p className="mt-1 text-sm font-bold text-ink-900">{item.title}</p>
          </div>
        </li>
      ))}
    </ol>
  </Card>
);
