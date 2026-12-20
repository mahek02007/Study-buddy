import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, ArrowRight } from 'lucide-react';
import { Card } from '../common/Card.jsx';
import { Badge } from '../common/Badge.jsx';
import { SAMPLE_TASKS } from '../../data/sampleData.js';
import { cn } from '../../utils/cn.js';

const PRIORITY_COLOR = { High: 'peach', Medium: 'lavender', Low: 'mint' };

export const UpcomingTasksCard = () => {
  const [tasks, setTasks] = useState(SAMPLE_TASKS.slice(0, 4));
  const toggleTask = (id) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  const doneCount = tasks.filter((t) => t.completed).length;

  return (
    <Card tone="white" className="flex h-full flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink-900">Upcoming Study Tasks</h2>
          <p className="mt-0.5 text-xs font-semibold text-ink-500">{doneCount} of {tasks.length} completed · Sample tasks</p>
        </div>
        <Link to="/planner" className="inline-flex items-center gap-1 text-xs font-bold text-lavender-600 hover:underline shrink-0">View all <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
      <ul className="mt-5 flex-1 space-y-3">
        {tasks.map((task) => (
          <li key={task.id}>
            <button type="button" onClick={() => toggleTask(task.id)} className={cn('flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer', task.completed ? 'border-mint-200 bg-mint-50/70' : 'border-lavender-100 bg-cream-50/50 hover:border-lavender-200')}>
              {task.completed ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-mint-500" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-300" />}
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm font-bold text-ink-900', task.completed && 'line-through text-ink-500')}>{task.title}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-500">
                  <span>{task.subject}</span><span>•</span>
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{task.due}</span>
                </div>
              </div>
              <Badge color={PRIORITY_COLOR[task.priority] || 'cream'} className="shrink-0">{task.priority}</Badge>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
};
