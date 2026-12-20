import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ArrowRight } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { fetchStudyPlans } from '../../services/plannerService.js';
import { cn } from '../../utils/cn.js';

const STATUS_DOT = {
  COMPLETED: 'bg-mint-500 ring-mint-100',
  IN_PROGRESS: 'bg-lavender-500 ring-lavender-100 animate-pulse',
  MISSED: 'bg-peach-400 ring-peach-100',
  PLANNED: 'bg-ink-300 ring-cream-100',
};

const getLocalTodayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export const TodayScheduleCard = () => {
  const [todayPlans, setTodayPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const today = getLocalTodayStr();
    fetchStudyPlans({ fromDate: today, toDate: today })
      .then(({ plans }) => {
        if (active) setTodayPlans(plans);
      })
      .catch(() => {
        if (active) setTodayPlans([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Card tone="white" className="flex h-full flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-peach-100 text-peach-500">
            <CalendarDays className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">Today’s Schedule</h2>
            <p className="text-xs font-semibold text-ink-500">Planned study blocks</p>
          </div>
        </div>
        <Link
          to="/planner"
          className="inline-flex items-center gap-1 text-xs font-bold text-lavender-600 hover:underline shrink-0"
        >
          Planner <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-14 animate-pulse rounded-2xl bg-peach-50" />
          ))}
        </div>
      ) : todayPlans.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-peach-200 bg-peach-50/40 p-6 text-center">
          <p className="text-sm font-bold text-ink-700">Your schedule is open today</p>
          <p className="mt-1 text-xs font-medium text-ink-500">
            Add a session or run the Smart Timetable Generator to fill today’s blocks.
          </p>
        </div>
      ) : (
        <ol className="relative mt-5 flex-1 space-y-3 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-lavender-100">
          {todayPlans.map((item) => (
            <li key={item.id} className="relative flex items-start gap-3.5 pl-7">
              <span
                className={cn(
                  'absolute left-1 top-3 h-3 w-3 rounded-full ring-4',
                  STATUS_DOT[item.status] || STATUS_DOT.PLANNED,
                )}
                aria-hidden="true"
              />
              <div
                className={cn(
                  'flex-1 rounded-2xl border p-3',
                  item.status === 'COMPLETED'
                    ? 'border-mint-200 bg-mint-50/60'
                    : item.taskType === 'REVISION'
                      ? 'border-peach-200 bg-peach-50/60'
                      : 'border-lavender-100/80 bg-white',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-ink-500">
                    {item.startTime} – {item.endTime}
                  </span>
                  <Badge
                    color={
                      item.status === 'COMPLETED'
                        ? 'mint'
                        : item.taskType === 'REVISION'
                          ? 'peach'
                          : 'lavender'
                    }
                  >
                    {item.status === 'COMPLETED' ? 'Done' : item.taskType}
                  </Badge>
                </div>
                <p className="mt-1 text-sm font-bold text-ink-900">{item.title}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
};
