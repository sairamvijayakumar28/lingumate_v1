import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Mic, Send, Volume2, Loader2, AudioLines, RefreshCw, Square } from 'lucide-react';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { isWebGLAvailable } from '../../utils/webgl';
import { useSpeechStore } from '../../stores/useSpeechStore';
import { useClassroomStore, type UiMessage } from '../../stores/useClassroomStore';
import type { SpeechState } from '../../services/speech/speechMachine';
import type { TeacherTurn } from '../../types';

export const Teacher3D = lazy(() => import('../avatar/Teacher3D'));
const NO_WEBGL = '3D graphics (WebGL) are not available. Turn on hardware acceleration in your browser settings, or try Chrome, Edge or Safari.';

function StageMessage({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-slate-200">
      <p>{text}</p><Button variant="secondary" onClick={onRetry}><RefreshCw className="h-4 w-4" />Try again</Button>
    </div>
  );
}
class Boundary extends Component<{ children: ReactNode; onRetry: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StageMessage text="The 3D teacher crashed while loading." onRetry={() => { this.setState({ failed: false }); this.props.onRetry(); }} /> : this.props.children; }
}

/** 3D-only stage. If 3D cannot run, a clear message with a retry button is shown (no 2D substitute). */
export function TeacherStage() {
  const [error, setError] = useState<string | null>(isWebGLAvailable() ? null : NO_WEBGL);
  const [attempt, setAttempt] = useState(0);
  const onFail = useCallback((m: string) => setError(m), []);
  const retry = () => { setError(isWebGLAvailable() ? null : NO_WEBGL); setAttempt((a) => a + 1); };
  if (error) return <StageMessage text={error} onRetry={retry} />;
  return (
    <Boundary onRetry={retry} key={attempt}>
      <Suspense fallback={<p className="p-6 text-center text-sm text-slate-300">Loading 3D classroom…</p>}><Teacher3D onFail={onFail} /></Suspense>
    </Boundary>
  );
}

const LABELS: Record<SpeechState, string> = {
  idle: 'Ready', requesting_permission: 'Allow the microphone…', listening: 'Listening…', processing: 'Review, then send',
  thinking: 'Thinking…', speaking: 'Teacher is speaking', error: 'Needs attention',
};
export function TeacherStatus() {
  const state = useSpeechStore((s) => s.state);
  const { useAI, live } = useClassroomStore();
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs" aria-live="polite">
      <span className="rounded-full bg-white/15 px-3 py-1 font-medium text-white backdrop-blur">{LABELS[state]}</span>
      <span className="rounded-full bg-white/10 px-3 py-1 text-white/80 backdrop-blur">{live ? 'Live voice' : 'Voice off'} · {useAI ? 'Personal AI' : 'Free mode (rule-based)'}</span>
    </div>
  );
}

/** Captions: what the student is saying right now, or the teacher's latest line. */
export function Captions() {
  const { interim, state } = useSpeechStore();
  const last = useClassroomStore((s) => [...s.messages].reverse().find((m) => m.role === 'teacher'));
  const text = state === 'listening' && interim ? interim : state === 'thinking' ? '…' : last?.text ?? '';
  if (!text) return null;
  const mine = state === 'listening';
  return (
    <p aria-live="polite" className={`mx-auto max-w-xl animate-pop rounded-2xl border-2 px-4 py-2 text-center text-sm font-bold leading-snug md:text-base ${mine ? 'border-sky-300 bg-duo-blue text-white italic' : 'border-slate-200 bg-white text-slate-700'}`}>{text}</p>
  );
}

/** The big round button: start/stop live conversation, or interrupt the teacher. */
export function LiveOrb({ onClick, disabled, supported }: { onClick: () => void; disabled?: boolean; supported: boolean }) {
  const state = useSpeechStore((s) => s.state);
  const live = useClassroomStore((s) => s.live);
  const listening = state === 'listening', thinking = state === 'thinking', speaking = state === 'speaking';
  const label = !supported ? 'Voice not supported — type below' : speaking ? 'Tap to interrupt' : listening ? (live ? 'Listening — tap to pause' : 'Listening — tap to stop') : thinking ? 'Thinking…' : live ? 'Tap to resume' : 'Tap to start talking';
  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" onClick={onClick} disabled={disabled || thinking || !supported} aria-label={label}
        className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl transition focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60 ${listening ? 'border-b-4 border-duo-redDark bg-duo-red' : speaking ? 'border-b-4 border-purple-600 bg-duo-purple' : 'border-b-4 border-brand-600 bg-brand-500 hover:brightness-110'}`}>
        {listening && <><span className="absolute inset-0 animate-ping rounded-full bg-red-400/50 motion-reduce:hidden" /><span className="absolute -inset-2 animate-pulse rounded-full border-2 border-red-300/60 motion-reduce:hidden" /></>}
        {speaking && <span className="absolute -inset-2 animate-pulse rounded-full border-2 border-violet-300/60 motion-reduce:hidden" />}
        {thinking ? <Loader2 className="h-8 w-8 animate-spin" /> : speaking ? <AudioLines className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
      </button>
      <span className="rounded-full bg-black/40 px-3 py-0.5 text-xs text-white backdrop-blur">{label}</span>
    </div>
  );
}

export function MessageBubble({ m }: { m: UiMessage }) {
  const mine = m.role === 'student';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[88%] rounded-2xl px-4 py-2 text-sm font-semibold ${mine ? 'rounded-br-md bg-brand-500 text-white' : 'rounded-bl-md border-2 border-slate-200 bg-white dark:border-white/10 dark:bg-white/10'}`}>
        {m.text}
        {!mine && m.source && <span className="mt-1 block text-[10px] opacity-60">{m.source === 'ai' ? 'AI reply' : 'Free-mode reply'}</span>}
      </div>
    </div>
  );
}
export function ConversationTranscript() {
  const messages = useClassroomStore((s) => s.messages);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end', behavior: 'smooth' }); }, [messages.length]);
  return (
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-navy-800" role="log" aria-label="Conversation">
      {messages.length === 0 ? <p className="text-sm text-slate-500">Your conversation will appear here.</p> : messages.map((m) => <MessageBubble key={m.id} m={m} />)}
      <div ref={end} />
    </div>
  );
}

export function FeedbackPanel({ turn }: { turn: TeacherTurn | null }) {
  if (!turn || !turn.corrected_sentence) return null;
  return (
    <Card className="border-violet-soft/50 bg-violet-soft/10">
      <h2 className="text-sm font-semibold">Correction</h2>
      <p className="mt-1 text-sm"><span className="text-slate-500">You said:</span> <s className="opacity-70">{turn.original_sentence}</s></p>
      <p className="text-sm"><span className="text-slate-500">Better:</span> <strong>{turn.corrected_sentence}</strong></p>
      {turn.explanation && <p className="mt-1 text-xs">{turn.explanation}</p>}
      {typeof turn.confidence === 'number' && turn.confidence < 0.8 && <p className="mt-1 text-xs text-amber-600">This suggestion may not be correct.</p>}
    </Card>
  );
}

export function ChatInput({ onSend, onPushToTalk, disabled, canSpeak }: { onSend: (t: string) => void; onPushToTalk: () => void; disabled: boolean; canSpeak: boolean }) {
  const { draft, interim, setDraft } = useSpeechStore();
  const submit = () => { if (draft.trim()) onSend(draft); };
  return (
    <div className="flex items-center gap-2">
      <input value={interim && !draft ? interim : draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder="Or type your answer…" aria-label="Your message" disabled={disabled} maxLength={500}
        className="min-w-0 flex-1 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-white/10 dark:bg-navy-800" />
      {canSpeak && <Button type="button" variant="secondary" onClick={onPushToTalk} aria-label="Dictate one sentence" disabled={disabled}><Mic className="h-4 w-4" /></Button>}
      <Button type="button" onClick={submit} disabled={disabled || !draft.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
    </div>
  );
}

export function StageButtons({ onRepeat, onStop }: { onRepeat: () => void; onStop: () => void }) {
  return (
    <div className="flex gap-2">
      <button type="button" onClick={onRepeat} aria-label="Repeat the teacher" className="rounded-full bg-black/40 p-2 text-white backdrop-blur hover:bg-black/60"><Volume2 className="h-4 w-4" /></button>
      <button type="button" onClick={onStop} aria-label="Stop the teacher talking" className="rounded-full bg-black/40 p-2 text-white backdrop-blur hover:bg-black/60"><Square className="h-4 w-4" /></button>
    </div>
  );
}

export function SuggestionChips({ items, onPick, disabled }: { items: string[]; onPick: (t: string) => void; disabled?: boolean }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2" aria-label="Suggested replies">
      {items.map((t) => (
        <button key={t} type="button" disabled={disabled} onClick={() => onPick(t)}
          className="rounded-2xl border-2 border-b-4 border-sky-200 bg-white px-3 py-1.5 text-left text-sm font-bold text-sky-600 transition hover:bg-sky-50 active:translate-y-0.5 active:border-b-2 disabled:opacity-50 dark:bg-navy-800 dark:text-sky-300">{t}</button>
      ))}
    </div>
  );
}
