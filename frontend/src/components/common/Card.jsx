import { cn } from '../../utils/cn.js';

const TONE_STYLES = {
  white: 'bg-white/95 dark:bg-[#202038] border-lavender-100',
  lavender: 'bg-lavender-50 border-lavender-200/80',
  peach: 'bg-peach-50 border-peach-200/80',
  mint: 'bg-mint-50 border-mint-200/80',
  cream: 'bg-cream-100 border-cream-200',
};

export const Card = ({
  children,
  tone = 'white',
  hover = false,
  className = '',
  ...props
}) => {
  return (
    <div
      className={cn(
        'rounded-3xl border shadow-card backdrop-blur-sm transition-all duration-200',
        hover && 'hover:-translate-y-1 hover:shadow-float',
        TONE_STYLES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
};
