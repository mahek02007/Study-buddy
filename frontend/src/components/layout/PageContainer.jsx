import { cn } from '../../utils/cn.js';

export const PageContainer = ({ children, className = '' }) => {
  return (
    <div className={cn('mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8', className)}>
      {children}
    </div>
  );
};
