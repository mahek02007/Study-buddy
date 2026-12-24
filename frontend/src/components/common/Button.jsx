import { cn } from '../../utils/cn.js';

const VARIANT_STYLES = {
  primary:
    'bg-lavender-500 text-white dark:text-[#12121F] shadow-soft hover:bg-lavender-600 focus-visible:ring-lavender-400',
  secondary:
    'bg-white dark:bg-[#292943] text-ink-900 border border-lavender-200 hover:bg-lavender-50 focus-visible:ring-lavender-200',
  mint: 'bg-mint-100 text-mint-600 hover:bg-mint-200 focus-visible:ring-mint-200',
  peach: 'bg-peach-100 text-peach-500 hover:bg-peach-200 focus-visible:ring-peach-200',
  ghost: 'text-ink-700 hover:bg-lavender-50 hover:text-ink-900 focus-visible:ring-lavender-200',
};

const SIZE_STYLES = {
  sm: 'px-3.5 py-2 text-sm rounded-xl gap-1.5',
  md: 'px-5 py-2.5 text-sm sm:text-base rounded-2xl gap-2',
  lg: 'px-6 py-3.5 text-base rounded-2xl gap-2.5',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-200 ease-out',
        'cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
};
