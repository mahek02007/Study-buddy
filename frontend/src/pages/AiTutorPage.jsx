import { useState } from 'react';
import { Sparkles, Send, Bot, User, Info } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { SAMPLE_TUTOR_MESSAGES } from '../data/sampleData.js';
import { cn } from '../utils/cn.js';

const SUBJECTS = ['General', 'Mathematics', 'Physics', 'Biology', 'Computer Science'];
const STARTER_PROMPTS = ['Explain recursion with a simple real-life example', 'Summarize the difference between mitosis and meiosis', 'Help me build a 7-day exam revision plan', 'Break down Kirchhoff’s Voltage Law step by step'];

export const AiTutorPage = () => {
  const [selectedSubject, setSelectedSubject] = useState('Mathematics');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState(SAMPLE_TUTOR_MESSAGES);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', time: 'Local preview', text: trimmed },
      { id: `a-${Date.now() + 1}`, role: 'assistant', time: 'Backend LLM pending', text: 'UI preview only: live AI responses will come through the Express backend LLM endpoint once configured.' },
    ]);
    setDraft('');
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Interactive Preview" title="AI Study Tutor" description="A calm chat workspace for step-by-step explanations. API keys stay strictly on the backend." />
      <div className="grid gap-6 lg:grid-cols-12">
        <Card tone="white" className="flex flex-col overflow-hidden lg:col-span-8 min-h-[520px]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-100 bg-lavender-50/70 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft"><Sparkles className="h-5 w-5" /></div>
              <div><p className="font-display text-sm font-bold text-ink-900">Study Buddy Tutor</p><p className="text-xs font-semibold text-ink-500">Focus subject: {selectedSubject}</p></div>
            </div>
            <Badge color="peach">UI Preview · LLM pending</Badge>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={cn('flex items-start gap-3', isUser && 'flex-row-reverse')}>
                  <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-soft', isUser ? 'bg-mint-100 text-mint-600' : 'bg-lavender-100 text-lavender-600')}>{isUser ? <User className="h-4.5 w-4.5" /> : <Bot className="h-4.5 w-4.5" />}</div>
                  <div className={cn('max-w-[82%] rounded-3xl px-4 py-3 text-sm font-medium leading-relaxed', isUser ? 'bg-lavender-500 text-white rounded-tr-md' : 'bg-cream-100 text-ink-900 border border-cream-200 rounded-tl-md')}>
                    <p>{msg.text}</p>
                    <p className={cn('mt-1.5 text-[10px] font-bold', isUser ? 'text-lavender-100' : 'text-ink-500')}>{msg.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={handleSubmit} className="flex items-center gap-2.5 border-t border-lavender-100 bg-white p-4">
            <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Ask a ${selectedSubject.toLowerCase()} question...`} className="flex-1 rounded-2xl border border-lavender-200 bg-lavender-50/40 px-4 py-2.5 text-sm font-medium text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none" />
            <Button type="submit"><Send className="h-4 w-4" /><span className="hidden sm:inline">Send</span></Button>
          </form>
        </Card>
        <div className="space-y-5 lg:col-span-4">
          <Card tone="lavender" className="p-5">
            <h2 className="font-display text-sm font-bold text-ink-900">Choose Subject Mode</h2>
            <div className="mt-3 flex flex-wrap gap-2">{SUBJECTS.map((s) => (<button key={s} type="button" onClick={() => setSelectedSubject(s)} className={cn('rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer', selectedSubject === s ? 'border-lavender-500 bg-lavender-500 text-white' : 'border-lavender-200 bg-white text-ink-700')}>{s}</button>))}</div>
          </Card>
          <Card tone="white" className="p-5">
            <h2 className="font-display text-sm font-bold text-ink-900">Starter Prompts</h2>
            <div className="mt-3 space-y-2">{STARTER_PROMPTS.map((p) => (<button key={p} type="button" onClick={() => setDraft(p)} className="w-full rounded-2xl border border-lavender-100 bg-cream-50 px-3.5 py-2.5 text-left text-xs font-semibold text-ink-700 hover:bg-lavender-50 cursor-pointer">{p}</button>))}</div>
          </Card>
          <Card tone="peach" className="p-4"><div className="flex items-start gap-2.5"><Info className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" /><p className="text-xs font-medium text-ink-700">Live LLM calls will route strictly through the backend server.</p></div></Card>
        </div>
      </div>
    </div>
  );
};
