import LearnTabs from '../components/layout/LearnTabs';
import { useCallback, useEffect, useState } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { inputClass } from '../components/common/Field';
import { getDailyWords, reviewWords, saveWord, markLearned, searchWord } from '../services/teaching/VocabularyEngine';
import { StudentMemoryService } from '../services/memory/StudentMemoryService';
import { GamificationService } from '../services/progress/GamificationService';
import type { VocabEntry } from '../data/vocabulary';

function WordCard({ w, saved, learned, onSave, onLearned }: { w: VocabEntry; saved: boolean; learned: boolean; onSave: () => void; onLearned: () => void }) {
  return (
    <Card>
      <h3 className="text-lg font-semibold">{w.word} <span className="text-xs font-normal text-slate-500">{w.level}</span></h3>
      <p className="text-sm">{w.meaning}</p><p className="text-sm italic text-slate-600 dark:text-slate-300">“{w.example}”</p>
      {w.synonyms.length > 0 && <p className="text-xs text-slate-500">Similar: {w.synonyms.join(', ')}</p>}
      {w.antonyms.length > 0 && <p className="text-xs text-slate-500">Opposite: {w.antonyms.join(', ')}</p>}
      <div className="mt-2 flex gap-2">
        <Button variant="secondary" onClick={onSave} disabled={saved}>{saved ? 'Saved' : 'Save word'}</Button>
        {saved && <Button variant="ghost" onClick={onLearned}>{learned ? 'Mark not learned' : 'Mark learned'}</Button>}
      </div>
    </Card>
  );
}

export default function Vocabulary() {
  const [tab, setTab] = useState<'daily' | 'search' | 'review'>('daily');
  const [q, setQ] = useState('');
  const [saved, setSaved] = useState<Record<string, boolean>>({}); // word -> learned
  const [due, setDue] = useState<VocabEntry[]>([]);
  const [reveal, setReveal] = useState(false);
  const [note, setNote] = useState('');
  const load = useCallback(async () => {
    try { setSaved(Object.fromEntries((await StudentMemoryService.getVocabulary()).map((r) => [r.word, r.learned]))); setDue(await reviewWords()); }
    catch { setNote('Saving words is unavailable (local storage blocked).'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async (w: string) => { await saveWord(w); const unlocked = await GamificationService.checkAchievements(); if (unlocked.length) setNote(`Achievement unlocked: ${unlocked.join(', ')}`); await load(); };
  const toggle = async (w: string) => { await markLearned(w, !saved[w]); await load(); };
  const list = tab === 'daily' ? getDailyWords() : tab === 'search' ? searchWord(q) : [];
  const card = due[0];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Vocabulary</h1>
      <LearnTabs />
      <div className="flex gap-2" role="tablist">
        {(['daily', 'search', 'review'] as const).map((t) => <Button key={t} role="tab" aria-selected={tab === t} variant={tab === t ? 'primary' : 'secondary'} onClick={() => { setTab(t); setReveal(false); }}>{t === 'daily' ? 'Daily words' : t === 'search' ? 'Search' : `Review (${due.length})`}</Button>)}
      </div>
      {note && <p role="status" className="text-sm text-amber-700">{note}</p>}
      {tab === 'search' && <input className={inputClass} placeholder="Search a word…" aria-label="Search words" value={q} onChange={(e) => setQ(e.target.value)} />}
      {tab === 'search' && q && !list.length && <p className="text-sm text-slate-500">No match in the built-in word list.</p>}
      {tab !== 'review' ? (
        <div className="grid gap-3 md:grid-cols-2">{list.map((w) => <WordCard key={w.word} w={w} saved={w.word in saved} learned={Boolean(saved[w.word])} onSave={() => void save(w.word)} onLearned={() => void toggle(w.word)} />)}</div>
      ) : card ? (
        <Card className="space-y-3 text-center">
          <p className="text-3xl font-bold">{card.word}</p>
          {reveal ? <><p>{card.meaning}</p><p className="text-sm italic">“{card.example}”</p>
            <div className="flex justify-center gap-2"><Button onClick={async () => { await StudentMemoryService.reviewWord(card.word, true); setReveal(false); await load(); }}>I knew it</Button>
              <Button variant="secondary" onClick={async () => { await StudentMemoryService.reviewWord(card.word, false); setReveal(false); await load(); }}>Not yet</Button></div></>
            : <Button onClick={() => setReveal(true)}>Show meaning</Button>}
        </Card>
      ) : <p className="text-sm text-slate-500">Nothing to review. Save words from the Daily words or Search tabs.</p>}
    </div>
  );
}
