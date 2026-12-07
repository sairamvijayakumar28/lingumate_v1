import { useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../components/common/Card';
import { useProgressStore } from '../stores/useProgressStore';

export default function Progress() {
  const p = useProgressStore();
  useEffect(() => { void p.refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const data = p.weekly.map((d) => ({ day: d.date.slice(5), xp: d.xp }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Progress</h1>
      <Card>
        <h2 className="font-semibold">XP in the last 7 days</h2>
        <div className="mt-3 h-56" aria-label="Weekly XP chart"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="xp" fill="#3b6cf6" radius={[6, 6, 0, 0]} /></BarChart>
        </ResponsiveContainer></div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-2xl font-bold">Level {p.level}</p><p className="text-sm text-slate-500">{p.xp} XP total</p></Card>
        <Card><p className="text-2xl font-bold">{p.streak}</p><p className="text-sm text-slate-500">day streak</p></Card>
        <Card><p className="text-2xl font-bold">{p.completedLessons}</p><p className="text-sm text-slate-500">lessons completed</p></Card>
      </div>
    </div>
  );
}
