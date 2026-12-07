import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LearnTabs from '../components/layout/LearnTabs';
import { Card } from '../components/common/Card';
import { buttonClasses } from '../components/common/Button';
import { LessonEngine } from '../services/teaching/LessonEngine';
import { UNITS } from '../data/lessons';
import { db } from '../database/db';
import { cacheLessons } from '../utils/pwa';

export default function Lessons() {
  const lessons = LessonEngine.getLessons();
  const [done, setDone] = useState<Record<string, { completed: boolean; score: number }>>({});
  useEffect(() => {
    void cacheLessons().catch(() => undefined);
    db.lessonProgress.toArray().then((rows) => setDone(Object.fromEntries(rows.map((r) => [r.lessonId, { completed: r.completed, score: r.score }])))).catch(() => undefined);
  }, []);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Lesson library</h1>
      <LearnTabs />
      <p className="text-sm font-semibold text-slate-500">{lessons.length} lessons · {lessons.reduce((n, l) => n + l.steps.length, 0)} exercises: choose, type, word order, listening and speaking.</p>
      {UNITS.map((u) => (
        <section key={u.n} aria-label={u.title} className="space-y-3">
          <h2 className="text-lg">{u.title}: {u.subtitle}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {lessons.filter((l) => l.unit === u.n).map((l) => (
              <Card key={l.id}>
                <div className="flex items-start justify-between gap-2"><h3 className="font-extrabold">{l.title}</h3>
                  {done[l.id]?.completed && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800">Done · {done[l.id].score}%</span>}</div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{l.summary}</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">{l.kind} · {l.level.replace('_', '-')} · ~{l.minutes} min · {l.steps.length} exercises</p>
                <Link to={`/lessons/${l.id}`} className={`${buttonClasses('primary')} mt-3`}>{done[l.id]?.completed ? 'Practise again' : 'Start'}</Link>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
