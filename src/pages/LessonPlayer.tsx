import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { X, CheckCircle2, XCircle, Volume2, Mic } from 'lucide-react';
import { Button, buttonClasses } from '../components/common/Button';
import { LessonEngine, type LessonSession } from '../services/teaching/LessonEngine';
import { shuffleWords } from '../services/teaching/lessonSession';
import { SpeechSynthesisService } from '../services/speech/SpeechSynthesisService';
import { BrowserSpeechService } from '../services/speech/BrowserSpeechService';
import { useSettingsStore } from '../stores/useSettingsStore';
import { playSfx } from '../utils/sfx';
import { GamificationService } from '../services/progress/GamificationService';

type Result = { correct: boolean; explanation: string; expected: string };
type Summary = { xp: number; score: number; unlocked: string[]; streak: number };
const textInput = 'w-full rounded-2xl border-2 border-slate-200 bg-slate-100 p-4 text-lg font-semibold focus:border-duo-blue focus:outline-none dark:border-white/10 dark:bg-navy-700';

export default function LessonPlayer() {
  const { id = '' } = useParams();
  const [session, setSession] = useState<LessonSession | null>(null);
  const [, tick] = useState(0);
  const [picked, setPicked] = useState('');
  const [order, setOrder] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [missing, setMissing] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechMsg, setSpeechMsg] = useState('');
  const [typeInstead, setTypeInstead] = useState(false);
  const tts = useRef<SpeechSynthesisService | null>(null);
  const rec = useRef<BrowserSpeechService | null>(null);
  const micOk = useRef(false);
  if (!tts.current) tts.current = new SpeechSynthesisService();
  if (!rec.current) rec.current = new BrowserSpeechService();

  useEffect(() => {
    setSummary(null); setResult(null); setPicked(''); setOrder([]); setMissing(false); setSession(null);
    if (!LessonEngine.getLesson(id)) { setMissing(true); return; }
    let cancelled = false;
    LessonEngine.resumeLesson(id).then((s) => { if (!cancelled) setSession(s); }).catch(() => { if (!cancelled) setSession(LessonEngine.startLesson(id)); });
    return () => { cancelled = true; };
  }, [id]);
  useEffect(() => {
    const t = tts.current!;
    void t.loadVoices().then(() => t.selectVoice(useSettingsStore.getState().voiceURI));
    return () => { t.stop(); rec.current?.dispose(); };
  }, []);

  const step = session?.getCurrentStep() ?? null;
  const speakText = (text: string, rate = 0.95) => { const t = tts.current!; t.setRate(rate); t.speak(text); };
  const shuffled = useMemo(() => (step?.type === 'order' ? shuffleWords(step.words ?? [], step.id) : []), [step?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (step?.type !== 'listen' || !SpeechSynthesisService.isSupported()) return;
    const t = setTimeout(() => speakText(step.answers[0]), 300);
    return () => clearTimeout(t);
  }, [step?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (missing) return <div className="p-6"><h1 className="text-2xl">Lesson not found</h1><Link className="underline" to="/dashboard">Back home</Link></div>;
  if (!session) return <p role="status" className="p-6">Loading…</p>;
  const total = session.lesson.steps.length;
  const orderText = order.map((i) => shuffled[i]).join(' ');
  const canCheck = step?.type === 'order' ? order.length > 0 && order.length === shuffled.length : picked.trim().length > 0;

  const check = () => {
    const r = session.submitAnswer(step?.type === 'order' ? orderText : picked);
    if (r) { setResult(r); playSfx(r.correct ? 'correct' : 'wrong'); tts.current!.stop(); rec.current!.abort(); tick((n) => n + 1); }
  };
  const resetStepState = () => { setPicked(''); setOrder([]); setResult(null); setSpeechMsg(''); setTypeInstead(false); setListening(false); };
  const next = async () => {
    session.next(); resetStepState();
    if (session.isFinished()) {
      playSfx('complete');
      let s = { xp: 0, score: session.score, unlocked: [] as string[] };
      try { s = await LessonEngine.completeLesson(session); } catch { /* storage unavailable */ }
      setSummary({ ...s, streak: await GamificationService.getStreak().catch(() => 0) });
    } else { void LessonEngine.saveProgress(session).catch(() => undefined); tick((n) => n + 1); }
  };
  const onSubmit = (e: FormEvent) => { e.preventDefault(); if (!result && canCheck) check(); };

  const startSpeak = async () => {
    const r = rec.current!;
    if (!r.isSupported()) { setSpeechMsg('Voice input is not supported in this browser. Type the sentence instead.'); setTypeInstead(true); return; }
    tts.current!.stop(); setSpeechMsg(''); setPicked('');
    r.setCallbacks({
      onInterim: (t) => setPicked(t), onFinal: (t) => setPicked(t), onEnd: () => setListening(false),
      onError: (kind, m) => { setListening(false); setSpeechMsg(m); if (kind === 'permission_denied' || kind === 'audio_capture' || kind === 'unsupported') setTypeInstead(true); },
    });
    if (!micOk.current) { micOk.current = await r.requestPermission(); if (!micOk.current) return; }
    setListening(true);
    if (!r.start()) setListening(false);
  };

  if (summary || !step) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 p-6 text-center">
        <div className="animate-pop text-7xl" aria-hidden>🎉</div>
        <h1 className="text-3xl">Lesson complete!</h1>
        <div className="grid w-full grid-cols-3 gap-3 text-sm font-extrabold">
          <div className="rounded-2xl border-2 border-duo-gold bg-duo-gold/15 p-3 text-duo-goldDark"><p className="text-xs uppercase">Total XP</p><p className="text-2xl">+{summary?.xp ?? 0}</p></div>
          <div className="rounded-2xl border-2 border-brand-500 bg-brand-500/10 p-3 text-brand-600"><p className="text-xs uppercase">Accuracy</p><p className="text-2xl">{summary?.score ?? session.score}%</p></div>
          <div className="rounded-2xl border-2 border-duo-orange bg-duo-orange/10 p-3 text-duo-orange"><p className="text-xs uppercase">Streak</p><p className="text-2xl">{summary?.streak ?? 0}</p></div>
        </div>
        {summary?.unlocked.map((u) => <p key={u} className="font-bold text-brand-600">Achievement unlocked: {u}</p>)}
        <Link to="/dashboard" className={`${buttonClasses('primary')} w-full`}>Continue</Link>
      </div>
    );
  }

  const progress = Math.round(((session.index + (result ? 1 : 0)) / total) * 100);
  const optionStyle = (o: string) => {
    if (!result) return picked === o ? 'border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-200' : '';
    if (o.toLowerCase() === result.expected.toLowerCase()) return 'border-brand-500 bg-green-50 text-green-700 dark:bg-green-500/15';
    return picked === o ? 'border-duo-red bg-red-50 text-red-600 dark:bg-red-500/15' : 'opacity-60';
  };
  const ttsOk = SpeechSynthesisService.isSupported();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center gap-4 p-4">
        <Link to="/dashboard" aria-label="Exit lesson" className="rounded-xl p-1 text-slate-400 hover:text-slate-600"><X className="h-7 w-7" /></Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Lesson progress">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-56 pt-4">
        <p className="text-sm font-extrabold uppercase tracking-wide text-slate-400">{session.lesson.title} · {session.index + 1}/{total}</p>
        <h1 className="mt-2 text-2xl">{step.prompt}</h1>

        <div className="mt-6 space-y-3">
          {step.type === 'mcq' && step.options?.map((o) => (
            <button key={o} type="button" className={`choice ${optionStyle(o)}`} disabled={Boolean(result)} onClick={() => { setPicked(o); playSfx('tap'); }}>{o}</button>
          ))}

          {(step.type === 'fill' || step.type === 'rewrite') && (
            <form onSubmit={onSubmit}><input autoFocus aria-label="Your answer" value={picked} onChange={(e) => setPicked(e.target.value)} disabled={Boolean(result)} placeholder="Type your answer…" className={textInput} /></form>
          )}

          {step.type === 'order' && (
            <>
              <div aria-label="Your sentence" className="flex min-h-[4.5rem] flex-wrap items-center gap-2 rounded-2xl border-2 border-slate-200 p-3 dark:border-white/10">
                {order.length === 0 && <span className="text-sm font-semibold text-slate-400">Tap the words below</span>}
                {order.map((i, pos) => (
                  <button key={`${i}-${pos}`} type="button" disabled={Boolean(result)} onClick={() => setOrder(order.filter((_, p) => p !== pos))} className="choice !w-auto !px-3 !py-2 text-base">{shuffled[i]}</button>
                ))}
              </div>
              <div aria-label="Word bank" className="flex flex-wrap gap-2">
                {shuffled.map((w, i) => order.includes(i)
                  ? <span key={i} className="rounded-2xl border-2 border-dashed border-slate-200 px-3 py-2 text-base font-bold text-transparent dark:border-white/10" aria-hidden>{w}</span>
                  : <button key={i} type="button" disabled={Boolean(result)} onClick={() => { setOrder([...order, i]); playSfx('tap'); }} className="choice !w-auto !px-3 !py-2 text-base">{w}</button>)}
              </div>
            </>
          )}

          {step.type === 'listen' && (
            <>
              {ttsOk ? (
                <div className="flex gap-3">
                  <Button variant="blue" onClick={() => speakText(step.answers[0])}><Volume2 className="h-5 w-5" />Listen</Button>
                  <Button variant="secondary" onClick={() => speakText(step.answers[0], 0.6)}>Slow</Button>
                </div>
              ) : <p className="rounded-2xl bg-amber-100 p-3 text-sm font-semibold text-amber-900">Audio is not available in this browser. The sentence is: “{step.answers[0]}”</p>}
              <form onSubmit={onSubmit}><input autoFocus aria-label="What you heard" value={picked} onChange={(e) => setPicked(e.target.value)} disabled={Boolean(result)} placeholder="Type what you hear…" className={textInput} /></form>
            </>
          )}

          {step.type === 'speak' && (
            <>
              <div className="rounded-2xl border-2 border-slate-200 p-4 text-center dark:border-white/10">
                <p className="text-xl font-extrabold">{step.answers[0]}</p>
                {ttsOk && <button type="button" onClick={() => speakText(step.answers[0])} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-duo-blue"><Volume2 className="h-4 w-4" />Hear it</button>}
              </div>
              {!typeInstead && (
                <div className="flex flex-col items-center gap-2">
                  <button type="button" onClick={() => void startSpeak()} disabled={Boolean(result) || listening} aria-label={listening ? 'Listening' : 'Tap and speak'}
                    className={`flex h-20 w-20 items-center justify-center rounded-full border-b-4 text-white shadow-lg transition disabled:opacity-70 ${listening ? 'animate-pulse border-duo-redDark bg-duo-red' : 'border-duo-blueDark bg-duo-blue hover:brightness-110'}`}><Mic className="h-8 w-8" /></button>
                  <span className="text-sm font-bold text-slate-500">{listening ? 'Listening…' : picked ? 'Tap to try again' : 'Tap and say the sentence'}</span>
                </div>
              )}
              {picked && !typeInstead && <p className="text-center text-sm font-semibold">You said: <em>{picked}</em></p>}
              {speechMsg && <p role="status" className="rounded-2xl bg-amber-100 p-3 text-sm font-semibold text-amber-900">{speechMsg}</p>}
              {typeInstead ? <form onSubmit={onSubmit}><input aria-label="Type the sentence" value={picked} onChange={(e) => setPicked(e.target.value)} disabled={Boolean(result)} placeholder="Type the sentence…" className={textInput} /></form>
                : !result && <button type="button" onClick={() => setTypeInstead(true)} className="mx-auto block text-sm font-bold text-slate-400 underline">I can’t speak now</button>}
            </>
          )}
        </div>
      </main>
      <footer className={`fixed inset-x-0 bottom-0 border-t-2 p-4 ${result ? (result.correct ? 'border-green-200 bg-green-100 dark:bg-green-900/40' : 'border-red-200 bg-red-100 dark:bg-red-900/40') : 'border-slate-200 bg-white dark:border-white/10 dark:bg-navy-900'}`} style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {result ? (
            <div role="status" className={`flex items-start gap-3 ${result.correct ? 'text-green-700 dark:text-green-300' : 'text-red-600 dark:text-red-300'}`}>
              {result.correct ? <CheckCircle2 className="h-9 w-9 shrink-0" /> : <XCircle className="h-9 w-9 shrink-0" />}
              <div><p className="text-lg font-extrabold">{result.correct ? 'Correct!' : `Correct answer: ${result.expected}`}</p><p className="text-sm font-semibold">{result.explanation}</p></div>
            </div>
          ) : <span />}
          {result ? <Button variant={result.correct ? 'primary' : 'danger'} onClick={() => void next()} className="sm:w-48">{session.index + 1 >= total ? 'Finish' : 'Continue'}</Button>
            : <Button onClick={check} disabled={!canCheck} className="sm:w-48">Check</Button>}
        </div>
      </footer>
    </div>
  );
}
