import { useEffect, useState } from 'react';
import { Trophy, Lock } from 'lucide-react';
import { Card } from '../components/common/Card';
import { GamificationService } from '../services/progress/GamificationService';

type Ach = Awaited<ReturnType<typeof GamificationService.getAchievements>>;
type Challenge = Awaited<ReturnType<typeof GamificationService.getDailyChallenge>>;
export default function Achievements() {
  const [list, setList] = useState<Ach>([]);
  const [ch, setCh] = useState<Challenge | null>(null);
  useEffect(() => { void (async () => { try { await GamificationService.checkDailyChallenge(); setList(await GamificationService.getAchievements()); setCh(await GamificationService.getDailyChallenge()); } catch { /* storage unavailable */ } })(); }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Achievements</h1>
      {ch && <Card><h2 className="font-semibold">Daily challenge</h2><p className="mt-1">{ch.title} (+{ch.xp} XP)</p>
        <p className="text-sm text-slate-500">{ch.done ? 'Completed today!' : `${ch.progress} / ${ch.goal}. It completes automatically as you practise.`}</p></Card>}
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((a) => (
          <Card key={a.id} className={a.unlockedAt ? '' : 'opacity-60'}>
            <div className="flex items-center gap-2">{a.unlockedAt ? <Trophy className="h-5 w-5 text-yellow-500" /> : <Lock className="h-5 w-5" />}<h2 className="font-semibold">{a.title}</h2></div>
            <p className="text-sm">{a.description}</p>{a.unlockedAt && <p className="text-xs text-slate-500">Unlocked {new Date(a.unlockedAt).toLocaleDateString()} (+50 XP)</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
