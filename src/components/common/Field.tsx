import type { ReactNode } from 'react';
export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-bold">
      {label}
      <div className="mt-1">{children}</div>
      {error && <span role="alert" className="mt-1 block text-xs font-semibold text-duo-red">{error}</span>}
    </label>
  );
}
export const inputClass = 'w-full rounded-2xl border-2 border-slate-200 bg-slate-100 px-4 py-3 text-sm font-semibold focus:border-duo-blue focus:outline-none dark:border-white/10 dark:bg-navy-700';
