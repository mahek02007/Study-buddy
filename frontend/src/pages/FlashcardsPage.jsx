import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, Check, RefreshCcw } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { Card } from '../components/common/Card.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { ProgressBar } from '../components/common/ProgressBar.jsx';
import { SAMPLE_FLASHCARDS } from '../data/sampleData.js';
import { cn } from '../utils/cn.js';

export const FlashcardsPage = () => {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState([]);

  const card = SAMPLE_FLASHCARDS[index];
  const isMastered = masteredIds.includes(card.id);
  const masteryPct = Math.round((masteredIds.length / SAMPLE_FLASHCARDS.length) * 100);
  const goTo = (nextIdx) => { setFlipped(false); setIndex((nextIdx + SAMPLE_FLASHCARDS.length) % SAMPLE_FLASHCARDS.length); };
  const toggleMastered = () => setMasteredIds((prev) => (prev.includes(card.id) ? prev.filter((id) => id !== card.id) : [...prev, card.id]));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Spaced Repetition" title="Flashcards" description="Click the card to flip between question and answer." />
      <div className="mx-auto max-w-2xl space-y-5">
        <Card tone="white" className="p-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-ink-500">Card {index + 1} of {SAMPLE_FLASHCARDS.length}</span>
            <span className="text-mint-600">Mastered: {masteredIds.length} / {SAMPLE_FLASHCARDS.length} ({masteryPct}%)</span>
          </div>
          <ProgressBar value={masteryPct} color="mint" className="mt-2.5" />
        </Card>
        <div className="perspective-1000 cursor-pointer" onClick={() => setFlipped((f) => !f)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); } }} aria-label="Flip flashcard">
          <div className={cn('relative min-h-[280px] w-full transition-transform duration-500 transform-style-3d', flipped && 'rotate-y-180')}>
            <Card tone={card.tone} className="absolute inset-0 flex flex-col justify-between p-8 backface-hidden">
              <div className="flex items-center justify-between"><Badge color={card.tone}>{card.subject}</Badge><span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500"><RotateCw className="h-3.5 w-3.5" />Tap to reveal</span></div>
              <div className="my-6 text-center"><p className="text-xs font-bold uppercase tracking-wider text-ink-500">Question</p><h2 className="mt-3 font-display text-xl sm:text-2xl font-extrabold text-ink-900">{card.front}</h2></div>
              <div className="text-center text-xs font-semibold text-ink-500">Sample deck preview</div>
            </Card>
            <Card tone="white" className="absolute inset-0 flex flex-col justify-between border-mint-200 bg-mint-50/90 p-8 backface-hidden rotate-y-180">
              <div className="flex items-center justify-between"><Badge color="mint">Answer</Badge><span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500"><RotateCw className="h-3.5 w-3.5" />Tap to flip back</span></div>
              <div className="my-6 text-center"><p className="text-base sm:text-lg font-bold leading-relaxed text-ink-900">{card.back}</p></div>
              <div className="text-center text-xs font-semibold text-mint-600">Did you recall this smoothly?</div>
            </Card>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" onClick={() => goTo(index - 1)}><ChevronLeft className="h-4 w-4" />Previous</Button>
          <Button variant={isMastered ? 'mint' : 'peach'} onClick={toggleMastered}>{isMastered ? <><Check className="h-4 w-4" />Mastered</> : <><RefreshCcw className="h-4 w-4" />Mark Mastered</>}</Button>
          <Button variant="secondary" onClick={() => goTo(index + 1)}>Next<ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  );
};
