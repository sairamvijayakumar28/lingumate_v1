import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, Mic, Star } from 'lucide-react';
import { Card } from '../components/common/Card';
import { buttonClasses } from '../components/common/Button';
import { useStudentStore } from '../stores/useStudentStore';
import { useProgressStore } from '../stores/useProgressStore';
import { LESSONS, UNITS, type Lesson } from '../data/lessons';
import { SCENARIOS } from '../data/scenarios';

const OFFSETS = [0, 38, 58, 38, 0, -38, -58, -38];

function Node({ lesson, state, offset }: { lesson: Lesson; state: 'done' | 'next' | 'open'; offset: number }) {
  const look = state === 'done' ? 'border-duo-goldDark bg-duo-gold text-white' : state === 'next' ? 'border-brand-600 bg-brand-500 text-white'
    : 'border-slate-300 bg-slate-200 text-slate-400 dark:border-navy-900 dark:bg-navy-700';
  return (
    <div className="flex flex-col items-center" style={{ transform: `translateX(${offset}px)` }}>
      {state === 'next' && <span className="mb-1 animate-bob rounded-xl border-2 border-slate-200 bg-white px-3 py-1 text-xs font-extrabold uppercase text-brand-600 dark:bg-navy-800">Start</span>}
      <Link to={`/lessons/${lesson.id}`} aria-label={`${lesson.title}${state === 'done' ? ' (completed)' : ''}`}
        className={`flex h-[72px] w-[72px] items-center justify-center rounded-full border-b-8 shadow transition active:translate-y-1 active:border-b-4 focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-300 ${look}`}>
        {state === 'done' ? <Check className="h-8 w-8" strokeWidth={4} /> : <Star className="h-8 w-8" fill="currentColor" />}
      </Link>
      <span className="mt-1 max-w-[9rem] text-center text-xs font-bold">{lesson.title}</span>
    </div>
  );
}

export default function Dashboard() {
  const profile = useStudentStore((s) => s.profile)!;
  const p = useProgressStore();
  useEffect(() => { void p.refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const done = new Set(p.completedIds);
  const nextId = LESSONS.find((l) => !done.has(l.id))?.id;
  const goal = profile.dailyTargetMinutes * 5;
  const pct = Math.min(100, Math.round((p.todayXp / goal) * 100));
  let n = 0;
  return (
    <div className="space-y-4">
      <h1 className="text-xl">Welcome back, {profile.nickname}</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-8">
          {UNITS.map((u) => {
            const lessons = LESSONS.filter((l) => l.unit === u.n);
            return (
              <section key={u.title} aria-label={u.title} className="space-y-6">
                <div className={`flex items-center justify-between rounded-2xl border-b-4 p-4 text-white ${u.bg}`}>
                  <div><p className="text-xs font-extrabold uppercase tracking-wide opacity-80">{u.title}</p><p className="text-lg font-extrabold">{u.subtitle}</p></div>
                  <span className="rounded-full bg-black/20 px-3 py-1 text-xs font-extrabold">{lessons.filter((l) => done.has(l.id)).length}/{lessons.length}</span>
                </div>
                <div className="flex flex-col items-center gap-6">
                  {lessons.map((l) => <Node key={l.id} lesson={l} offset={OFFSETS[n++ % OFFSETS.length]} state={done.has(l.id) ? 'done' : l.id === nextId ? 'next' : 'open'} />)}
                </div>
              </section>
            );
          })}
          <section aria-label="Conversation" className="flex flex-col items-center gap-1">
            <Link to="/classroom" aria-label="Talk with your teacher" className="flex h-[88px] w-[88px] items-center justify-center rounded-full border-b-8 border-purple-600 bg-duo-purple text-white shadow transition active:translate-y-1 active:border-b-4"><Mic className="h-10 w-10" /></Link>
            <span className="text-xs font-bold">Talk with your teacher</span>
          </section>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <Card>
            <h2 className="text-base">Daily goal</h2>
            <div className="mt-2 h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Daily goal"><div className="h-full rounded-full bg-duo-gold" style={{ width: `${pct}%` }} /></div>
            <p className="mt-1 text-sm font-bold text-slate-500">{p.todayXp} / {goal} XP</p>
          </Card>
          <Link to="/classroom" className={`${buttonClasses('primary')} w-full`}><Mic className="h-4 w-4" />Live conversation</Link>
          <Card>
            <h2 className="text-base">Weak spots</h2>
            {p.weakAreas.length ? <ul className="mt-2 space-y-1 text-sm font-semibold">{p.weakAreas.map((w) => <li key={w.ruleId}>{w.label} · {w.count}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">None yet. Keep practising!</p>}
          </Card>
          <Card>
            <h2 className="text-base">Recent talks</h2>
            {p.recent.length ? <ul className="mt-2 space-y-1 text-sm font-semibold">{p.recent.map((s) => <li key={s.id}>{SCENARIOS.find((x) => x.id === s.scenarioId)?.title ?? s.scenarioId} · {s.studentMessages} msgs</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No conversations yet.</p>}
          </Card>
          <Card><h2 className="text-base">Words</h2><p className="mt-1 text-sm font-semibold">{p.vocab.learned} learned · {p.vocab.saved} saved · {p.completedLessons} lessons done</p></Card>
        </aside>
      </div>
    </div>
  );
}
