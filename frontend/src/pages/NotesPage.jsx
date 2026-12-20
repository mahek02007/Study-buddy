import { useState } from 'react';
import { Plus, Search, NotebookPen } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { SAMPLE_NOTES } from '../data/sampleData.js';
import { cn } from '../utils/cn.js';

export const NotesPage = () => {
  const [notes, setNotes] = useState(SAMPLE_NOTES);
  const [selectedId, setSelectedId] = useState(SAMPLE_NOTES[0].id);
  const [query, setQuery] = useState('');

  const filteredNotes = notes.filter((n) => n.title.toLowerCase().includes(query.toLowerCase()) || n.subject.toLowerCase().includes(query.toLowerCase()) || n.content.toLowerCase().includes(query.toLowerCase()));
  const activeNote = notes.find((n) => n.id === selectedId) || filteredNotes[0] || null;

  const createNote = () => {
    const newNote = { id: `note-${Date.now()}`, title: 'Untitled Study Note', subject: 'General', updated: 'Just now (local)', tone: 'lavender', content: 'Start typing your summary here...' };
    setNotes((prev) => [newNote, ...prev]);
    setSelectedId(newNote.id);
    setQuery('');
  };

  const updateActiveNote = (patch) => {
    if (!activeNote) return;
    setNotes((prev) => prev.map((n) => (n.id === activeNote.id ? { ...n, ...patch, updated: 'Edited locally' } : n)));
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Knowledge Vault" title="Notes" description="Write clean revision summaries organized by subject." actions={<Button onClick={createNote}><Plus className="h-4 w-4" />New Note</Button>} />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes..." className="w-full rounded-2xl border border-lavender-200 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-ink-900 focus:border-lavender-500 focus:outline-none" />
          </div>
          <div className="space-y-3">
            {filteredNotes.map((note) => (
              <button key={note.id} type="button" onClick={() => setSelectedId(note.id)} className={cn('w-full rounded-3xl border p-4 text-left cursor-pointer', activeNote?.id === note.id ? 'border-lavender-400 bg-lavender-50 shadow-card' : 'border-lavender-100 bg-white')}>
                <div className="flex items-center justify-between gap-2"><Badge color={note.tone}>{note.subject}</Badge><span className="text-[11px] font-semibold text-ink-500">{note.updated}</span></div>
                <h3 className="mt-2.5 font-display text-sm font-bold text-ink-900">{note.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs font-medium text-ink-500">{note.content}</p>
              </button>
            ))}
          </div>
        </div>
        <Card tone="white" className="flex flex-col p-6 lg:col-span-8 min-h-[420px]">
          {activeNote ? (
            <>
              <div className="flex items-center justify-between border-b border-lavender-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-100 text-mint-600"><NotebookPen className="h-4.5 w-4.5" /></div>
                  <select value={activeNote.subject} onChange={(e) => updateActiveNote({ subject: e.target.value })} aria-label="Note subject" className="rounded-xl border border-lavender-200 bg-lavender-50/50 px-3 py-1.5 text-xs font-bold text-ink-700"><option>General</option><option>Mathematics</option><option>Physics</option><option>Biology</option><option>Computer Science</option></select>
                </div>
                <span className="text-xs font-semibold text-ink-500">{activeNote.updated}</span>
              </div>
              <input type="text" value={activeNote.title} onChange={(e) => updateActiveNote({ title: e.target.value })} aria-label="Note title" className="mt-4 w-full border-none bg-transparent font-display text-2xl font-extrabold text-ink-900 focus:outline-none" />
              <textarea value={activeNote.content} onChange={(e) => updateActiveNote({ content: e.target.value })} aria-label="Note content" className="mt-3 flex-1 w-full resize-none rounded-2xl border border-lavender-100 bg-cream-50/60 p-4 text-sm font-medium leading-relaxed text-ink-700 focus:border-lavender-300 focus:bg-white focus:outline-none" />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm font-semibold text-ink-500">Select or create a note.</div>
          )}
        </Card>
      </div>
    </div>
  );
};
