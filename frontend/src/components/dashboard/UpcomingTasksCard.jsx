import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, ArrowRight } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { fetchStudyPlans, updateStudyPlan } from '../../services/plannerService.js';
import { cn } from '../../utils/cn.js';

const PRIORITY_META = {
  3: { label: 'High', color: 'peach' },
  2: { label: 'Medium', color: 'lavender' },
  1: { label: 'Low', color: 'mint' },
};

const getLocalTodayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export const UpcomingTasksCard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchStudyPlans({ fromDate: getLocalTodayStr() })
      .then(({ plans }) => {
        if (active) setTasks(plans.slice(0, 5));
      })
      .catch(() => {
        if (active) setTasks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleTask = async (task) => {
    const nextStatus = task.status === 'COMPLETED' ? 'PLANNED' : 'COMPLETED';
    try {
      const updated = await updateStudyPlan(task.id, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch {
      // ignore transient toggle error
    }
  };

  const doneCount = tasks.filter((t) => t.status === 'COMPLETED').length;

  return (
    <Card tone="white" className="flex h-full flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink-900">Upcoming Study Tasks</h2>
          <p className="mt-0.5 text-xs font-semibold text-ink-500">
            {tasks.length > 0 ? `${doneCount} of ${tasks.length} completed` : 'From your Study Planner'}
          </p>
        </div>
        <Link
          to="/planner"
          className="inline-flex items-center gap-1 text-xs font-bold text-lavender-600 hover:underline shrink-0"
        >
          Open Planner <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 animate-pulse rounded-2xl bg-lavender-50" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-lavender-200 bg-cream-50/60 p-6 text-center">
          <p className="text-sm font-bold text-ink-700">No upcoming planned tasks yet</p>
          <p className="mt-1 text-xs font-medium text-ink-500">
            Generate a smart timetable in the Study Planner to see your upcoming tasks here.
          </p>
        </div>
      ) : (
        <ul className="mt-5 flex-1 space-y-3">
          {tasks.map((task) => {
            const isCompleted = task.status === 'COMPLETED';
            const prio = PRIORITY_META[task.priority] || PRIORITY_META[2];
            const dateLabel = new Date(task.date).toISOString().slice(0, 10);

            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => toggleTask(task)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                    isCompleted
                      ? 'border-mint-200 bg-mint-50/70'
                      : 'border-lavender-100 bg-cream-50/50 hover:border-lavender-200',
                  )}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-mint-500" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-300" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-sm font-bold text-ink-900',
                        isCompleted && 'line-through text-ink-500',
                      )}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-500">
                      <span>{task.subject?.name || task.taskType}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {dateLabel} · {task.startTime}
                      </span>
                    </div>
                  </div>
                  <Badge color={prio.color} className="shrink-0">
                    {prio.label}
                  </Badge>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};
