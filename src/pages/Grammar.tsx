import LearnTabs from '../components/layout/LearnTabs';
import { useState } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { inputClass } from '../components/common/Field';
import { generatePracticeQuestion, sameSentence, checkGrammar, explainError } from '../services/teaching/GrammarEngine';
import { StudentMemoryService, ruleLabel } from '../services/memory/StudentMemoryService';
import { GamificationService } from '../services/progress/GamificationService';

export default function Grammar() {
  const [q, setQ] = useState(() => generatePracticeQuestion());
  const [answer, setAnswer] = useState('');
  const [res, setRes] = useState<{ ok: boolean; hint: string } | null>(null);

  async function check() {
    const ok = sameSentence(answer, q.correct);
    const hint = ok ? 'Correct!' : (() => { const g = checkGrammar(q.wrong); return g.issues[0] ? explainError(g.issues[0]) : 'Compare your sentence with the correct one.'; })();
    setRes({ ok, hint });
    try {
      if (ok) { await GamificationService.awardXP(5); await GamificationService.checkAchievements({ grammarCorrectDelta: 1 }); }
      else await StudentMemoryService.saveMistake({ ruleId: q.ruleId, category: 'grammar', original: answer || q.wrong, corrected: q.correct, explanation: hint, source: 'lesson' });
    } catch { /* storage unavailable: practice still works */ }
  }
  const next = () => { setQ(generatePracticeQuestion()); setAnswer(''); setRes(null); };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Grammar practice</h1>
      <LearnTabs />
      <Card className="space-y-3">
        <p className="text-sm text-slate-500">Topic: {ruleLabel(q.ruleId)}</p>
        <p className="text-lg">Correct this sentence: <strong>{q.wrong}</strong></p>
        <input className={inputClass} aria-label="Corrected sentence" value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={Boolean(res)} />
        {!res ? <Button onClick={() => void check()} disabled={!answer.trim()}>Check</Button> : (
          <div role="status" className={`rounded-xl p-3 text-sm ${res.ok ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'}`}>
            <strong>{res.ok ? 'Correct!' : `Answer: ${q.correct}`}</strong><p>{res.hint}</p><Button className="mt-2" onClick={next}>Next question</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
