import { useState } from 'react';
import { Plus, CheckCircle2, Circle, Clock, CalendarDays } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { SAMPLE_TASKS, SAMPLE_TODAY_SCHEDULE } from '../data/sampleData.js';
import { cn } from '../utils/cn.js';

const PRIORITY_COLOR = { High: 'peach', Medium: 'lavender', Low: 'mint' };
const FILTERS = ['All', 'Pending', 'Completed'];

export const StudyPlannerPage = () => {
  const [tasks, setTasks] = useState(SAMPLE_TASKS);
  const [filter, setFilter] = useState('All');
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('Mathematics');
  const [newPriority, setNewPriority] = useState('Medium');

  const toggleTask = (id) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  const handleAddTask = (e) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setTasks((prev) => [{ id: `t-${Date.now()}`, title: trimmed, subject: newSubject, due: 'Today · Flexible', priority: newPriority, duration: '30 min', tone: PRIORITY_COLOR[newPriority] || 'lavender', completed: false }, ...prev]);
    setNewTitle('');
  };
  const filteredTasks = tasks.filter((t) => (filter === 'Pending' ? !t.completed : filter === 'Completed' ? t.completed : true));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Schedule & Tasks" title="Study Planner" description="Organize daily study blocks and upcoming assignments. Temporary local preview state." />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Card tone="lavender" className="p-5">
            <h2 className="font-display text-base font-bold text-ink-900">Quick Add Task</h2>
            <form onSubmit={handleAddTask} className="mt-3 grid gap-3 sm:grid-cols-12">
              <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g., Practice Integration by Parts..." className="sm:col-span-6 rounded-2xl border border-lavender-200 bg-white px-4 py-2.5 text-sm font-medium text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:outline-none" />
              <select value={newSubject} onChange={(e) => setNewSubject(e.target.value)} aria-label="Subject" className="sm:col-span-3 rounded-2xl border border-lavender-200 bg-white px-3 py-2.5 text-sm font-semibold text-ink-700"><option>Mathematics</option><option>Physics</option><option>Biology</option><option>Chemistry</option><option>Computer Science</option></select>
              <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)} aria-label="Priority" className="sm:col-span-3 rounded-2xl border border-lavender-200 bg-white px-3 py-2.5 text-sm font-semibold text-ink-700"><option>High</option><option>Medium</option><option>Low</option></select>
              <div className="sm:col-span-12 flex justify-end"><Button type="submit" size="sm"><Plus className="h-4 w-4" />Add to Planner</Button></div>
            </form>
          </Card>
          <Card tone="white" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-ink-900">Study Tasks ({filteredTasks.length})</h2>
              <div className="flex items-center gap-1.5 rounded-2xl bg-lavender-50 p-1">
                {FILTERS.map((item) => (<button key={item} type="button" onClick={() => setFilter(item)} className={cn('rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer', filter === item ? 'bg-white text-lavender-600 shadow-soft' : 'text-ink-500')}>{item}</button>))}
              </div>
            </div>
            <ul className="mt-5 space-y-3">
              {filteredTasks.map((task) => (
                <li key={task.id}>
                  <button type="button" onClick={() => toggleTask(task.id)} className={cn('flex w-full items-start gap-3 rounded-2xl border p-4 text-left cursor-pointer', task.completed ? 'border-mint-200 bg-mint-50/70' : 'border-lavender-100 bg-cream-50/50')}>
                    {task.completed ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-mint-500" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-300" />}
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm font-bold text-ink-900', task.completed && 'line-through text-ink-500')}>{task.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-500"><span>{task.subject}</span><span>•</span><span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{task.due} ({task.duration})</span></div>
                    </div>
                    <Badge color={PRIORITY_COLOR[task.priority] || 'cream'}>{task.priority}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="lg:col-span-5">
          <Card tone="white" className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-peach-100 text-peach-500"><CalendarDays className="h-5 w-5" /></div>
              <div><h2 className="font-display text-lg font-bold text-ink-900">Today’s Time Blocks</h2><p className="text-xs font-semibold text-ink-500">Balanced deep work & breaks</p></div>
            </div>
            <div className="mt-5 space-y-3">
              {SAMPLE_TODAY_SCHEDULE.map((block) => (
                <Card key={block.id} tone={block.tone} className="p-4 shadow-none">
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-ink-700">{block.time} – {block.endTime}</span><Badge color={block.tone}>{block.type}</Badge></div>
                  <p className="mt-1.5 font-display text-sm font-bold text-ink-900">{block.title}</p>
                </Card>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
