import { useEffect, useState } from 'react';
import { Sparkles, Send, Bot, User, Info, AlertCircle, Loader2, Lightbulb } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAiAction } from '../hooks/useAiAction.js';
import { askAiTutorRequest, fetchAiStatus } from '../services/aiService.js';
import { fetchSubjects } from '../services/subjectService.js';
import { cn } from '../utils/cn.js';

const STARTER_PROMPTS = [
  'Explain recursion with a simple real-life example',
  'Summarize the difference between mitosis and meiosis',
  'Break down Kirchhoff’s Voltage Law step by step',
  'Give me a high-yield intuition for eigenvalues',
];

export const AiTutorPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);

  const {
    loading,
    error,
    isRateLimited,
    execute: sendTutorRequest,
  } = useAiAction(askAiTutorRequest);

  useEffect(() => {
    fetchSubjects()
      .then(setSubjects)
      .catch(() => {});
    fetchAiStatus()
      .then(setAiStatus)
      .catch(() => {});
  }, []);

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) || null;

  const handleSubmit = async (e, overrideText) => {
    e?.preventDefault();
    const questionText = (overrideText ?? draft).trim();
    if (!questionText || loading) return;

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.role === 'assistant' ? m.structured?.explanation || m.text : m.text,
    }));

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: questionText },
    ]);
    if (!overrideText) setDraft('');

    try {
      const response = await sendTutorRequest({
        ...(selectedSubjectId ? { subjectId: selectedSubjectId } : {}),
        ...(topicTitle.trim() ? { topicTitle: topicTitle.trim() } : {}),
        question: questionText,
        conversationHistory: historyPayload,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: response.explanation,
          structured: response,
        },
      ]);
    } catch {
      // Error state is handled cleanly by useAiAction and displayed below
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Backend LLM Service"
        title="AI Study Tutor"
        description="Ask conceptual questions grounded in your uploaded PDF study materials. All LLM calls run securely through the Express backend."
        showSampleBadge={false}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Chat Area */}
        <Card tone="white" className="flex flex-col overflow-hidden lg:col-span-8 min-h-[540px]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-100 bg-lavender-50/70 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-ink-900">Study Buddy Tutor</p>
                <p className="text-xs font-semibold text-ink-500">
                  {selectedSubject ? `Context: ${selectedSubject.name}` : 'General study mode'}
                </p>
              </div>
            </div>
            <Badge color={aiStatus?.configured ? 'mint' : 'peach'}>
              {aiStatus?.configured ? `LLM Ready (${aiStatus.resolvedMode})` : 'LLM Config Needed'}
            </Badge>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-lavender-200 bg-cream-50/50 p-8 text-center">
                <Sparkles className="h-8 w-8 text-lavender-500" />
                <h2 className="mt-3 font-display text-lg font-extrabold text-ink-900">
                  Ask your AI Study Buddy anything
                </h2>
                <p className="mt-1 max-w-md text-xs sm:text-sm font-medium text-ink-500">
                  Select a subject on the right to include your uploaded PDF material, or pick a
                  starter prompt below.
                </p>
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const s = msg.structured;

              return (
                <div
                  key={msg.id}
                  className={cn('flex items-start gap-3', isUser && 'flex-row-reverse')}
                >
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-soft',
                      isUser ? 'bg-mint-100 text-mint-600' : 'bg-lavender-100 text-lavender-600',
                    )}
                  >
                    {isUser ? <User className="h-4.5 w-4.5" /> : <Bot className="h-4.5 w-4.5" />}
                  </div>

                  <div
                    className={cn(
                      'max-w-[85%] rounded-3xl px-4 py-3.5 text-sm font-medium leading-relaxed',
                      isUser
                        ? 'bg-lavender-500 text-white rounded-tr-md'
                        : 'bg-cream-100 text-ink-900 border border-cream-200 rounded-tl-md space-y-3',
                    )}
                  >
                    <p>{msg.text}</p>

                    {s?.stepByStepBreakdown?.length > 0 && (
                      <div className="rounded-2xl bg-white/85 p-3 text-xs space-y-1.5">
                        <p className="font-bold uppercase tracking-wide text-lavender-600">
                          Step-by-step
                        </p>
                        <ol className="list-decimal space-y-1 pl-4 text-ink-700">
                          {s.stepByStepBreakdown.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {s?.analogy && (
                      <div className="flex items-start gap-2 rounded-2xl bg-mint-50 px-3 py-2 text-xs text-ink-700">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-600" />
                        <p>
                          <strong>Analogy:</strong> {s.analogy}
                        </p>
                      </div>
                    )}

                    {s?.quickCheckQuestion && (
                      <div className="rounded-2xl bg-peach-50 px-3 py-2 text-xs text-ink-700">
                        <strong>Quick check:</strong> {s.quickCheckQuestion}
                      </div>
                    )}

                    {s?.followUpSuggestions?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {s.followUpSuggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => handleSubmit(null, sug)}
                            disabled={loading}
                            className="rounded-full border border-lavender-200 bg-white px-2.5 py-1 text-[11px] font-bold text-lavender-600 hover:bg-lavender-50 cursor-pointer"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-lavender-100 bg-lavender-50/70 px-4 py-3 text-xs font-bold text-lavender-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Generating validated AI explanation...</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-xs sm:text-sm font-bold text-ink-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
                <span>
                  {isRateLimited ? 'Rate limit reached: ' : ''}
                  {error}
                </span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => handleSubmit(e)}
            className="flex items-center gap-2.5 border-t border-lavender-100 bg-white p-4"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={loading}
              placeholder={
                selectedSubject
                  ? `Ask about ${selectedSubject.name}...`
                  : 'Ask any study question...'
              }
              className="flex-1 rounded-2xl border border-lavender-200 bg-lavender-50/40 px-4 py-2.5 text-sm font-medium text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            />
            <Button type="submit" disabled={loading || !draft.trim()}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span className="hidden sm:inline">{loading ? 'Sending...' : 'Send'}</span>
            </Button>
          </form>
        </Card>

        {/* Side Controls */}
        <div className="space-y-5 lg:col-span-4">
          <Card tone="lavender" className="p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-ink-900">Subject & Topic Context</h2>
            <div>
              <label htmlFor="tutor-subject" className="block text-[11px] font-bold text-ink-700">
                Link Subject (uses uploaded PDF text)
              </label>
              <select
                id="tutor-subject"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-xs font-bold text-ink-900"
              >
                <option value="">General (no subject linked)</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s._count?.studyMaterials ?? 0} PDFs)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tutor-topic" className="block text-[11px] font-bold text-ink-700">
                Topic (optional)
              </label>
              <input
                id="tutor-topic"
                type="text"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                placeholder="e.g., Eigenvalues"
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-xs font-semibold text-ink-900"
              />
            </div>
          </Card>

          <Card tone="white" className="p-5">
            <h2 className="font-display text-sm font-bold text-ink-900">Starter Prompts</h2>
            <div className="mt-3 space-y-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setDraft(prompt)}
                  className="w-full rounded-2xl border border-lavender-100 bg-cream-50 px-3.5 py-2.5 text-left text-xs font-semibold text-ink-700 hover:bg-lavender-50 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </Card>

          <Card tone="peach" className="p-4">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
              <p className="text-xs font-medium text-ink-700">
                Responses are validated by Zod on the Express backend before reaching the UI. API
                keys never leave the server.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
