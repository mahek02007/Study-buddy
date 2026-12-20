import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Coffee, Brain, Sparkles } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { cn } from '../utils/cn.js';

const MODES = [
  { id: 'focus', label: 'Focus Session', minutes: 25, color: 'lavender', stroke: '#7c62e8', icon: Brain },
  { id: 'short', label: 'Short Break', minutes: 5, color: 'mint', stroke: '#2f9e79', icon: Coffee },
  { id: 'long', label: 'Long Break', minutes: 15, color: 'peach', stroke: '#f07e57', icon: Sparkles },
];

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const FocusTimerPage = () => {
  const [modeId, setModeId] = useState('focus');
  const activeMode = MODES.find((m) => m.id === modeId) || MODES[0];
  const [secondsLeft, setSecondsLeft] = useState(activeMode.minutes * 60);
  const [running, setRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(2);

  useEffect(() => {
    if (!running) return undefined;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) { setRunning(false); if (modeId === 'focus') setSessionsDone((s) => s + 1); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [running, modeId]);

  const switchMode = (m) => { setRunning(false); setModeId(m.id); setSecondsLeft(m.minutes * 60); };
  const resetTimer = () => { setRunning(false); setSecondsLeft(activeMode.minutes * 60); };
  const total = activeMode.minutes * 60;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - ((total - secondsLeft) / total) * circumference;
  const ActiveIcon = activeMode.icon;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Deep Work" title="Focus Timer" description="Stay in flow with calm Pomodoro sessions." showSampleBadge={false} />
      <div className="mx-auto max-w-2xl">
        <Card tone={activeMode.color} className="p-6 sm:p-10 text-center">
          <div className="inline-flex flex-wrap justify-center gap-1.5 rounded-2xl bg-white/80 p-1.5 shadow-soft">
            {MODES.map((m) => (<button key={m.id} type="button" onClick={() => switchMode(m)} className={cn('rounded-xl px-4 py-2 text-xs font-bold cursor-pointer', m.id === modeId ? 'bg-lavender-500 text-white shadow-soft' : 'text-ink-700')}>{m.label} ({m.minutes}m)</button>))}
          </div>
          <div className="relative mx-auto mt-8 flex h-60 w-60 items-center justify-center">
            <svg className="h-60 w-60 -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle cx="120" cy="120" r={radius} fill="#ffffff" stroke="#ece7ff" strokeWidth="12" />
              <circle cx="120" cy="120" r={radius} fill="none" stroke={activeMode.stroke} strokeWidth="12" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} className="transition-all duration-700 ease-linear" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <ActiveIcon className="h-6 w-6 text-ink-500" />
              <p className="mt-2 font-display text-5xl font-extrabold text-ink-900">{formatTime(secondsLeft)}</p>
              <Badge color={activeMode.color} className="mt-3">{running ? 'In session' : secondsLeft === 0 ? 'Complete!' : 'Paused'}</Badge>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button size="lg" onClick={() => { if (secondsLeft === 0) resetTimer(); setRunning((r) => !r); }}>{running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}{running ? 'Pause' : 'Start Timer'}</Button>
            <Button variant="secondary" size="lg" onClick={resetTimer}><RotateCcw className="h-5 w-5" />Reset</Button>
          </div>
          <p className="mt-6 text-xs font-bold text-ink-500">Completed focus sessions today (local): <span className="text-ink-900">{sessionsDone}</span></p>
        </Card>
      </div>
    </div>
  );
};
