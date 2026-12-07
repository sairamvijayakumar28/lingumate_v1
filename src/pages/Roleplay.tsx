import LearnTabs from '../components/layout/LearnTabs';
import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { buttonClasses } from '../components/common/Button';
import { SCENARIOS } from '../data/scenarios';

export default function Roleplay() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Conversation roleplay</h1>
      <LearnTabs />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SCENARIOS.map((s) => (
          <Card key={s.id}>
            <h2 className="font-semibold">{s.title}</h2>
            <p className="text-xs text-slate-500">{s.difficulty.replace('_', '-')} · {s.questions.length} questions</p>
            <p className="mt-1 text-sm">{s.objective}</p>
            <p className="mt-1 text-xs text-slate-500">Useful words: {s.vocabulary.join(', ')}</p>
            <Link to={`/classroom?scenario=${s.id}`} className={`${buttonClasses('primary')} mt-3`}>Practise</Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
