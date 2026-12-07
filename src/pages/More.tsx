import { Link } from 'react-router-dom';
import { ShieldCheck, KeyRound, type LucideIcon } from 'lucide-react';
import { Card } from '../components/common/Card';
import { NAV_GROUPS } from '../app/routes';

const extra: { path: string; label: string; icon: LucideIcon }[] = [
  { path: '/settings/api', label: 'Personal AI (Groq key)', icon: KeyRound }, { path: '/settings/privacy', label: 'Privacy & data', icon: ShieldCheck },
];
export default function More() {
  const items = [...NAV_GROUPS.flatMap((g) => g.items), ...extra];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">All sections</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map(({ path, label, icon: Icon }) => (
          <Link key={path} to={path}><Card className="flex h-full flex-col items-center gap-2 py-6 text-center transition hover:border-brand-500"><Icon className="h-6 w-6 text-brand-500" aria-hidden /><span className="text-sm font-medium">{label}</span></Card></Link>
        ))}
      </div>
    </div>
  );
}
