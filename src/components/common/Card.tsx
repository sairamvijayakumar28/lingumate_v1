import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-2xl border-2 border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-navy-800 ${className}`} {...props} />;
}
