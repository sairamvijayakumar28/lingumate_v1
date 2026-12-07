import { Link } from 'react-router-dom';
import { Mic, BookOpen, Sparkles, Trophy, WifiOff, ShieldCheck } from 'lucide-react';
import { Card } from '../components/common/Card';
import { buttonClasses } from '../components/common/Button';
import { TeacherStage } from '../components/classroom';

const features = [
  { icon: Mic, title: 'Speak with confidence', text: 'Practise everyday conversations aloud, or type if you prefer.' },
  { icon: BookOpen, title: 'Grammar & vocabulary', text: 'Short lessons that build real sentences.' },
  { icon: Trophy, title: 'Track progress', text: 'XP, streaks and achievements saved on your device.' },
  { icon: WifiOff, title: 'Works offline', text: 'Lessons, grammar and flashcards keep working without internet.' },
];
export default function Landing() {
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 py-8 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">Learn English by speaking it</h1>
          <p className="mt-4 max-w-xl text-slate-600 dark:text-slate-300">LinguaMate AI is a friendly English-learning companion from Sai Studio, built for Indian students, starting with Tamil speakers.</p>
          <div className="mt-8 flex gap-3">
            <Link to="/onboarding" className={buttonClasses('primary')}>Start learning</Link>
            <Link to="/roleplay" className={buttonClasses('secondary')}>Try a conversation</Link>
          </div>
        </div>
        <div className="h-80 overflow-hidden rounded-3xl bg-gradient-to-b from-navy-700 to-navy-900 md:h-96"><TeacherStage /></div>
      </section>
      <section id="features" aria-label="Features" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <Card key={title}><Icon className="mb-3 h-6 w-6 text-brand-500" aria-hidden /><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{text}</p></Card>
        ))}
      </section>
      <section aria-label="How it works" className="grid gap-4 md:grid-cols-3">
        {['Create a quick profile', 'Practise lessons or talk with the teacher', 'Review corrections and watch your streak grow'].map((t, i) => (
          <Card key={t}><span className="text-sm font-bold text-brand-500">Step {i + 1}</span><p className="mt-1">{t}</p></Card>
        ))}
      </section>
      <section aria-label="Modes" className="grid gap-4 md:grid-cols-2">
        <Card><h2 className="flex items-center gap-2 font-semibold"><Sparkles className="h-5 w-5 text-brand-500" />Free browser mode</h2>
          <p className="mt-2 text-sm">No account or API key. A built-in rule-based teacher (not an AI model) checks common grammar mistakes, with prebuilt lessons and scenarios.</p></Card>
        <Card><h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-brand-500" />Personal AI mode</h2>
          <p className="mt-2 text-sm">Optional. Use your own Groq API key for natural AI conversations. The key stays in memory for the session only and can be removed any time.</p></Card>
      </section>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-white/10">
        © Sai Studio · <Link className="underline" to="/settings/privacy">Privacy &amp; data</Link>
      </footer>
    </div>
  );
}
