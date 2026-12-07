import { useEffect, useState } from 'react';
import { Card } from '../components/common/Card';
import { StudentMemoryService, ruleLabel } from '../services/memory/StudentMemoryService';
import type { MistakeRecord } from '../types';

export default function Feedback() {
  const [items, setItems] = useState<MistakeRecord[] | null>(null);
  const [freq, setFreq] = useState<Record<string, number>>({});
  useEffect(() => { void Promise.all([StudentMemoryService.getMistakes(30), StudentMemoryService.calculateMistakeFrequency()]).then(([m, f]) => { setItems(m); setFreq(f); }).catch(() => setItems([])); }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Feedback</h1>
      {items === null ? <p role="status">Loading…</p> : items.length === 0 ? <Card><p className="text-sm text-slate-500">No corrections yet. Practise in the classroom or grammar page.</p></Card> : (
        <>
          <Card><h2 className="font-semibold">Common mistake types</h2>
            <ul className="mt-2 text-sm">{Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k}>{ruleLabel(k)}: {n}</li>)}</ul></Card>
          {items.map((m) => (
            <Card key={m.id}><p className="text-sm"><span className="text-slate-500">You wrote:</span> {m.original}</p><p className="text-sm"><span className="text-slate-500">Better:</span> <strong>{m.corrected}</strong></p>
              {m.explanation && <p className="text-sm">{m.explanation}</p>}<p className="text-xs text-slate-500">{ruleLabel(m.ruleId)} · {m.source === 'ai' ? 'AI' : m.source === 'rule' ? 'Free mode' : 'Practice'} · {new Date(m.createdAt).toLocaleDateString()}</p></Card>
          ))}
        </>
      )}
    </div>
  );
}
