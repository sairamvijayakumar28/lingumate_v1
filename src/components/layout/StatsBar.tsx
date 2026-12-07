import { Flame, Gem } from 'lucide-react';
import { useProgressStore } from '../../stores/useProgressStore';

export default function StatsBar() {
  const { streak, xp, level } = useProgressStore();
  return (
    <div className="flex items-center gap-3 text-sm font-extrabold" aria-label="Your stats">
      <span className="flex items-center gap-1 text-duo-orange" title="Day streak"><Flame className="h-5 w-5" aria-hidden />{streak}</span>
      <span className="flex items-center gap-1 text-duo-blue" title="XP"><Gem className="h-5 w-5" aria-hidden />{xp}</span>
      <span className="rounded-full bg-duo-purple/20 px-2 py-0.5 text-xs text-purple-600 dark:text-duo-purple">Lv {level}</span>
    </div>
  );
}
