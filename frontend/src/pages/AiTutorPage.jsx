import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  AlertCircle,
  Loader2,
  Lightbulb,
  Plus,
  Trash2,
  MessageSquare,
  FileText,
  BookOpen,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { fetchAiStatus } from '../services/aiService.js';
import { fetchSubjectById, fetchSubjects } from '../services/subjectService.js';
import {
  createTutorConversation,
  deleteTutorConversation,
  fetchTutorConversationById,
  fetchTutorConversations,
  sendTutorMessage,
} from '../services/tutorService.js';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const STARTER_PROMPTS = [
  'Explain this concept in simple terms with a real-life example',
  'Walk me through a step-by-step breakdown of the key mechanism',
  'Summarize the main points from my uploaded PDF notes',
  'Give me a quick check question to test my understanding',
];

const formatDateShort = (val) => {
  if (!val) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(val));
};

export const AiTutorPage = () => {
  const messagesEndRef = useRef(null);

  const [aiStatus, setAiStatus] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [subjectDetail, setSubjectDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Context controls
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [customTopicTitle, setCustomTopicTitle] = useState('');
  const [strictSourceMode, setStrictSourceMode] = useState(false);

  // Conversations & active chat
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadInitial = useCallback(async () => {
    setLoadingConversations(true);
    try {
      const [statusData, subjectList, convList] = await Promise.all([
        fetchAiStatus().catch(() => null),
        fetchSubjects().catch(() => []),
        fetchTutorConversations().catch(() => []),
      ]);
      setAiStatus(statusData);
      setSubjects(subjectList);
      setConversations(convList);

      if (convList.length > 0) {
        const first = convList[0];
        setActiveConversationId(first.id);
        setSelectedSubjectId(first.subjectId || '');
        setSelectedTopicId(first.syllabusTopicId || '');
        setSelectedMaterialId(first.materialId || '');
        setCustomTopicTitle(first.topicTitle || '');
        const full = await fetchTutorConversationById(first.id);
        setMessages(full.messages || []);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load AI tutor conversations.').message);
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!selectedSubjectId) {
      setSubjectDetail(null);
      setSelectedTopicId('');
      setSelectedMaterialId('');
      return;
    }

    let active = true;
    setLoadingDetail(true);
    fetchSubjectById(selectedSubjectId)
      .then((detail) => {
        if (active) setSubjectDetail(detail);
      })
      .catch(() => {
        if (active) setSubjectDetail(null);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSubjectId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSelectConversation = async (conv) => {
    setError('');
    setActiveConversationId(conv.id);
    setSelectedSubjectId(conv.subjectId || '');
    setSelectedTopicId(conv.syllabusTopicId || '');
    setSelectedMaterialId(conv.materialId || '');
    setCustomTopicTitle(conv.topicTitle || '');
    setLoadingChat(true);
    try {
      const full = await fetchTutorConversationById(conv.id);
      setMessages(full.messages || []);
    } catch (err) {
      setError(extractApiError(err, 'Could not load conversation history.').message);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleNewChat = async () => {
    setError('');
    try {
      const created = await createTutorConversation({
        subjectId: selectedSubjectId || null,
        syllabusTopicId: selectedTopicId || null,
        materialId: selectedMaterialId || null,
        topicTitle: customTopicTitle.trim() || null,
      });
      setConversations((prev) => [created, ...prev]);
      setActiveConversationId(created.id);
      setMessages([]);
    } catch (err) {
      setError(extractApiError(err, 'Unable to start a new chat.').message);
    }
  };

  const handleDeleteConversation = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteTutorConversation(id);
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeConversationId === id) {
        if (remaining.length > 0) {
          await handleSelectConversation(remaining[0]);
        } else {
          setActiveConversationId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not delete conversation.').message);
    }
  };

  const handleSend = async (e, overrideText) => {
    e?.preventDefault();
    const questionText = (overrideText ?? draft).trim();
    if (!questionText || sending) return;

    setError('');
    if (!overrideText) setDraft('');
    setSending(true);

    // Ensure a conversation exists before sending
    let targetConvId = activeConversationId;
    try {
      if (!targetConvId) {
        const created = await createTutorConversation({
          subjectId: selectedSubjectId || null,
          syllabusTopicId: selectedTopicId || null,
          materialId: selectedMaterialId || null,
          topicTitle: customTopicTitle.trim() || null,
        });
        targetConvId = created.id;
        setActiveConversationId(created.id);
        setConversations((prev) => [created, ...prev]);
      }

      const optimisticId = `temp-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: optimisticId, role: 'USER', content: questionText },
      ]);

      const result = await sendTutorMessage(targetConvId, {
        question: questionText,
        strictSourceMode,
        subjectId: selectedSubjectId || null,
        syllabusTopicId: selectedTopicId || null,
        materialId: selectedMaterialId || null,
        topicTitle: customTopicTitle.trim() || null,
      });

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticId),
        result.userMessage,
        result.assistantMessage,
      ]);

      setConversations((prev) => {
        const withoutCurrent = prev.filter((c) => c.id !== result.conversation.id);
        return [result.conversation, ...withoutCurrent];
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to get a response from the AI Tutor.').message);
      setMessages((prev) => prev.filter((m) => !String(m.id).startsWith('temp-')));
    } finally {
      setSending(false);
    }
  };

  const topics = subjectDetail?.syllabusTopics || [];
  const materials = (subjectDetail?.studyMaterials || []).filter((m) =>
    Boolean(m.extractedText && m.extractedText.trim()),
  );
  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) || null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="RAG-Grounded Companion"
        title="AI Study Tutor"
        description="Ask academic questions in plain language. Select a subject, topic, or uploaded PDF to retrieve relevant passages before generating answers."
        showSampleBadge={false}
        actions={
          <Button size="sm" onClick={handleNewChat}>
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Sidebar: Context + Saved Conversations */}
        <div className="space-y-5 lg:col-span-4">
          <Card tone="lavender" className="p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold text-ink-900">
                Study Context (RAG)
              </h2>
              <Badge color={aiStatus?.configured ? 'mint' : 'peach'}>
                {aiStatus?.configured ? 'AI Ready' : 'Config Needed'}
              </Badge>
            </div>

            <div>
              <label htmlFor="tutor-subject" className="block text-[11px] font-bold text-ink-700">
                Subject
              </label>
              <select
                id="tutor-subject"
                value={selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  setSelectedTopicId('');
                  setSelectedMaterialId('');
                }}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-xs font-bold text-ink-900"
              >
                <option value="">General Study Mode</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s._count?.studyMaterials ?? 0} PDFs)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tutor-topic" className="block text-[11px] font-bold text-ink-700">
                Syllabus Topic
              </label>
              <select
                id="tutor-topic"
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                disabled={!selectedSubjectId || loadingDetail}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-xs font-bold text-ink-900 disabled:opacity-60"
              >
                <option value="">
                  {loadingDetail
                    ? 'Loading topics...'
                    : topics.length > 0
                      ? 'All topics in subject'
                      : 'No saved topics'}
                </option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.chapter ? `${t.chapter} — ${t.title}` : t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tutor-material" className="block text-[11px] font-bold text-ink-700">
                Uploaded Study Material (PDF)
              </label>
              <select
                id="tutor-material"
                value={selectedMaterialId}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
                disabled={!selectedSubjectId || loadingDetail}
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-xs font-bold text-ink-900 disabled:opacity-60"
              >
                <option value="">
                  {materials.length > 0
                    ? `Search all ${materials.length} PDF(s) in subject`
                    : 'No PDFs with text uploaded'}
                </option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fileName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tutor-custom-topic" className="block text-[11px] font-bold text-ink-700">
                Topic Focus <span className="text-ink-300">(optional)</span>
              </label>
              <input
                id="tutor-custom-topic"
                type="text"
                value={customTopicTitle}
                onChange={(e) => setCustomTopicTitle(e.target.value)}
                placeholder="e.g., Mitosis, Eigenvalues..."
                className="mt-1 w-full rounded-2xl border border-lavender-200 bg-white px-3 py-2 text-xs font-semibold text-ink-900"
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-2xl border border-lavender-200 bg-white/90 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={strictSourceMode}
                onChange={(e) => setStrictSourceMode(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-lavender-500"
              />
              <div>
                <p className="flex items-center gap-1 text-xs font-bold text-ink-900">
                  <ShieldCheck className="h-3.5 w-3.5 text-mint-600" />
                  Strict Uploaded Material Only
                </p>
                <p className="text-[11px] font-medium text-ink-500">
                  Only answer from your uploaded PDFs; clearly report if not found.
                </p>
              </div>
            </label>
          </Card>

          {/* Conversation History */}
          <Card tone="white" className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold text-ink-900">
                Conversation History ({conversations.length})
              </h2>
              <button
                type="button"
                onClick={handleNewChat}
                className="text-xs font-bold text-lavender-600 hover:underline cursor-pointer"
              >
                + New
              </button>
            </div>

            {loadingConversations ? (
              <div className="space-y-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-14 animate-pulse rounded-2xl bg-lavender-50" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-lavender-200 bg-cream-50/60 p-4 text-center text-xs font-semibold text-ink-500">
                Your saved chats will appear here.
              </p>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  return (
                    <li key={conv.id}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectConversation(conv)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectConversation(conv);
                          }
                        }}
                        className={cn(
                          'flex items-start justify-between gap-2 rounded-2xl border p-3 transition-all cursor-pointer',
                          isActive
                            ? 'border-lavender-400 bg-lavender-50 shadow-soft'
                            : 'border-lavender-100 bg-cream-50/40 hover:border-lavender-200',
                        )}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-lavender-600" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink-900">{conv.title}</p>
                            <p className="mt-0.5 truncate text-[10px] font-semibold text-ink-500">
                              {conv.subject?.name || 'General'} · {formatDateShort(conv.updatedAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteConversation(e, conv.id)}
                          className="rounded-lg p-1 text-ink-500 hover:bg-white hover:text-peach-500 cursor-pointer"
                          aria-label="Delete conversation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        {/* Main Chat Area */}
        <Card tone="white" className="flex flex-col overflow-hidden lg:col-span-8 min-h-[600px] max-h-[78vh]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-100 bg-lavender-50/70 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-lavender-600 shadow-soft">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-extrabold text-ink-900">
                  LearnSphere AI Tutor
                </p>
                <p className="text-xs font-semibold text-ink-500">
                  {selectedSubject ? `Subject: ${selectedSubject.name}` : 'General study mode'}
                  {strictSourceMode ? ' · Strict PDF Grounding' : ''}
                </p>
              </div>
            </div>

            {selectedMaterialId && (
              <Badge color="mint">
                <FileText className="h-3 w-3" />
                PDF Grounded
              </Badge>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {loadingChat ? (
              <div className="flex h-48 items-center justify-center gap-2 text-xs font-bold text-ink-500">
                <Loader2 className="h-4 w-4 animate-spin text-lavender-600" />
                Loading conversation...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-lavender-200 bg-cream-50/50 p-8 text-center">
                <BookOpen className="h-9 w-9 text-lavender-500" />
                <h2 className="mt-3 font-display text-lg font-extrabold text-ink-900">
                  Ask anything — get simple, step-by-step explanations
                </h2>
                <p className="mt-1 max-w-md text-xs sm:text-sm font-medium text-ink-500">
                  Select a subject or uploaded PDF on the left to retrieve relevant passages from
                  your notes before answering.
                </p>

                <div className="mt-5 grid w-full max-w-lg gap-2 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setDraft(prompt)}
                      className="rounded-2xl border border-lavender-100 bg-white px-3.5 py-2.5 text-left text-xs font-semibold text-ink-700 hover:border-lavender-300 hover:bg-lavender-50 cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'USER';
                const s = msg.structured || {};

                return (
                  <div
                    key={msg.id}
                    className={cn('flex items-start gap-3', isUser && 'flex-row-reverse')}
                  >
                    <div
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-soft',
                        isUser
                          ? 'bg-mint-100 text-mint-600'
                          : 'bg-lavender-100 text-lavender-600',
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
                      {!isUser && s.notFoundInSource && (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-peach-100 px-3 py-1 text-[11px] font-bold text-peach-500">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Not found in uploaded materials
                        </div>
                      )}

                      <p className="whitespace-pre-wrap">{msg.content}</p>

                      {Array.isArray(s.examples) && s.examples.length > 0 && (
                        <div className="rounded-2xl bg-white/90 p-3 text-xs space-y-1">
                          <p className="font-bold uppercase tracking-wide text-mint-600">
                            Examples
                          </p>
                          <ul className="list-disc space-y-1 pl-4 text-ink-700">
                            {s.examples.map((ex, idx) => (
                              <li key={idx}>{ex}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {Array.isArray(s.stepByStepBreakdown) && s.stepByStepBreakdown.length > 0 && (
                        <div className="rounded-2xl bg-white/90 p-3 text-xs space-y-1.5">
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

                      {s.analogy && (
                        <div className="flex items-start gap-2 rounded-2xl bg-mint-50 px-3 py-2 text-xs text-ink-700">
                          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-600" />
                          <p>
                            <strong>Analogy:</strong> {s.analogy}
                          </p>
                        </div>
                      )}

                      {s.quickCheckQuestion && (
                        <div className="rounded-2xl bg-peach-50 px-3 py-2 text-xs text-ink-700">
                          <strong>Quick check:</strong> {s.quickCheckQuestion}
                        </div>
                      )}

                      {Array.isArray(s.citations) && s.citations.length > 0 && (
                        <details className="rounded-2xl border border-lavender-100 bg-white/80 p-3 text-xs">
                          <summary className="cursor-pointer font-bold text-lavender-600">
                            Sources from your study materials ({s.citations.length})
                          </summary>
                          <div className="mt-2 space-y-2">
                            {s.citations.map((cit, idx) => (
                              <div
                                key={`${cit.materialId}-${cit.chunkIndex}-${idx}`}
                                className="rounded-xl bg-lavender-50/70 p-2.5 text-[11px]"
                              >
                                <p className="font-bold text-ink-900">
                                  {cit.fileName} (Passage #{cit.chunkIndex + 1})
                                </p>
                                <p className="mt-0.5 text-ink-700">{cit.excerpt}...</p>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}

                      {Array.isArray(s.followUpSuggestions) && s.followUpSuggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {s.followUpSuggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => handleSend(null, sug)}
                              disabled={sending}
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
              })
            )}

            {sending && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-lavender-100 bg-lavender-50/70 px-4 py-3 text-xs font-bold text-lavender-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching study materials & generating explanation...</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-xs sm:text-sm font-bold text-ink-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={(e) => handleSend(e)}
            className="flex items-center gap-2.5 border-t border-lavender-100 bg-white p-4"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={sending}
              placeholder={
                selectedSubject
                  ? `Ask a question about ${selectedSubject.name}...`
                  : 'Ask a study question or follow-up...'
              }
              className="flex-1 rounded-2xl border border-lavender-200 bg-lavender-50/40 px-4 py-2.5 text-sm font-medium text-ink-900 focus:border-lavender-500 focus:bg-white focus:outline-none"
            />
            <Button type="submit" disabled={sending || !draft.trim()}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span className="hidden sm:inline">{sending ? 'Thinking...' : 'Send'}</span>
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
