import { Heart } from 'lucide-react';
import { PageContainer } from './PageContainer.jsx';

export const Footer = () => {
  return (
    <footer className="mt-16 border-t border-lavender-100/80 bg-white/60 py-8">
      <PageContainer className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
        <p className="text-sm font-semibold text-ink-500">
          LearnSphere · Learn smarter. Grow further.
        </p>
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500">
          Crafted with <Heart className="h-4 w-4 fill-peach-400 text-peach-400" /> for curious learners everywhere
        </p>
      </PageContainer>
    </footer>
  );
};
