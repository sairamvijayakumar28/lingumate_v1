import { NavLink } from 'react-router-dom';

const TABS = [['/lessons', 'Lessons'], ['/grammar', 'Grammar'], ['/vocabulary', 'Vocabulary'], ['/roleplay', 'Roleplay']] as const;
export default function LearnTabs() {
  return (
    <nav aria-label="Learn sections" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
      {TABS.map(([to, label]) => (
        <NavLink key={to} to={to} className={({ isActive }) => `whitespace-nowrap rounded-2xl border-2 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide transition ${isActive ? 'border-sky-300 bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300' : 'border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300'}`}>{label}</NavLink>
      ))}
    </nav>
  );
}
