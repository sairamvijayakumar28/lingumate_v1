import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mic, Trash2, XCircle, KeyRound } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { TeacherStage, TeacherStatus, Captions, LiveOrb, ConversationTranscript, FeedbackPanel, ChatInput, StageButtons, SuggestionChips } from '../components/classroom';
import { useClassroom } from '../hooks/useClassroom';
import { useClassroomStore } from '../stores/useClassroomStore';
import { useSpeechStore } from '../stores/useSpeechStore';
import { useAIStore } from '../stores/useAIStore';
import { useOnline } from '../hooks/useOnline';
import { SCENARIOS } from '../data/scenarios';
import { personaFor, SCENARIO_ICON } from '../data/personas';

export default function Classroom() {
  const c = useClassroom();
  const [params] = useSearchParams();
  const { active, scenarioId, useAI, feedback, error, notices, convo, messages, patch } = useClassroomStore();
  const { state, error: speechError, recognitionSupported } = useSpeechStore();
  const aiStatus = useAIStore((s) => s.status);
  const online = useOnline();
  const aiAvailable = aiStatus === 'connected' && online;
  useEffect(() => { const s = params.get('scenario'); if (s && SCENARIOS.some((x) => x.id === s)) patch({ scenarioId: s }); }, [params, patch]);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;
  const persona = personaFor(scenarioId);

  if (!active) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-2xl">Talk to your teacher</h1>
        <Card className="space-y-4">
          <div role="group" aria-label="Conversation mode" className="grid grid-cols-2 gap-2">
            <button type="button" aria-pressed={!useAI} onClick={() => patch({ useAI: false })} className={`choice text-center ${!useAI ? 'border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-500/15' : ''}`}>Free mode<span className="block text-xs font-semibold opacity-70">Rule-based practice</span></button>
            <button type="button" aria-pressed={useAI} onClick={() => patch({ useAI: aiAvailable })} className={`choice text-center ${useAI && aiAvailable ? 'border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-500/15' : ''}`}>Personal AI<span className="block text-xs font-semibold opacity-70">Real conversation</span></button>
          </div>
          {!aiAvailable && <p className="flex items-center gap-2 rounded-2xl bg-sky-50 p-3 text-sm font-semibold text-sky-700 dark:bg-sky-500/10 dark:text-sky-200"><KeyRound className="h-4 w-4 shrink-0" />For natural, open conversations, <Link className="underline" to="/settings/api">connect your own Groq key</Link>{!online && ' (you are offline)'}.</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {SCENARIOS.map((s) => (
              <button key={s.id} type="button" onClick={() => patch({ scenarioId: s.id })} aria-pressed={s.id === scenarioId}
                className={`choice flex items-center gap-3 ${s.id === scenarioId ? 'border-sky-400 bg-sky-50 dark:bg-sky-500/15' : ''}`}>
                <span className="text-2xl" aria-hidden>{SCENARIO_ICON[s.id]}</span>
                <span><span className="block text-sm">{s.title}</span><span className="block text-xs font-semibold text-slate-500">{s.difficulty.replace('_', '-')}</span></span>
              </button>
            ))}
          </div>
          <p className="text-sm font-semibold text-slate-500">{persona.name} is {persona.role}. {scenario.objective}</p>
          {!recognitionSupported && <p role="status" className="rounded-2xl bg-amber-100 p-3 text-sm font-semibold text-amber-900">Voice input isn’t supported in this browser. You can still type. For voice, use Chrome, Edge or Safari.</p>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void c.startSession(scenarioId, true)}><Mic className="h-4 w-4" />{recognitionSupported ? 'Start live conversation' : 'Start (typing only)'}</Button>
            {recognitionSupported && <Button variant="secondary" onClick={() => void c.startSession(scenarioId, false)}>Without microphone</Button>}
          </div>
        </Card>
      </div>
    );
  }

  const turns = messages.filter((m) => m.role === 'student').length;
  const progress = useAI ? `Turn ${turns}` : `${convo?.answers.length ?? 0}/${scenario.questions.length}`;
  const onOrb = () => { if (state === 'speaking') c.interrupt(); else if (state === 'listening') { useClassroomStore.getState().live ? c.stopLive() : c.stopListening(); } else void c.startLive(); };
  return (
    <div className="grid gap-4 lg:h-[calc(100dvh-8rem)] lg:grid-cols-5">
      <section className="relative flex min-h-[26rem] flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-navy-700 to-navy-900 lg:col-span-3 lg:min-h-0" aria-label="Live classroom">
        <div className="absolute inset-0"><TeacherStage /></div>
        <div className="relative z-10 flex items-start justify-between gap-2 p-3">
          <div className="space-y-1"><p className="text-sm font-extrabold text-white drop-shadow">{persona.name} · {scenario.title} · {progress}</p><TeacherStatus /></div>
          <button type="button" onClick={() => void c.endSession()} className="flex items-center gap-1 rounded-full bg-black/40 px-3 py-1.5 text-xs font-bold text-white backdrop-blur hover:bg-black/60"><XCircle className="h-4 w-4" />End</button>
        </div>
        <div className="relative z-10 mt-auto flex flex-col items-center gap-3 bg-gradient-to-t from-black/60 to-transparent p-4 pt-10">
          <Captions />
          <div className="flex items-center gap-4"><StageButtons onRepeat={c.repeatResponse} onStop={c.interrupt} /><LiveOrb onClick={onOrb} supported={recognitionSupported} /></div>
        </div>
      </section>
      <aside className="flex min-h-0 flex-col gap-3 lg:col-span-2">
        {(error || speechError) && <p role="alert" className="rounded-2xl bg-amber-100 p-2 text-sm font-semibold text-amber-900">{error ?? speechError}</p>}
        {notices.map((n) => <p key={n} role="status" className="rounded-2xl bg-green-100 p-2 text-sm font-semibold text-green-900">{n}</p>)}
        <div className="flex min-h-48 flex-1 flex-col lg:min-h-0"><ConversationTranscript /></div>
        <FeedbackPanel turn={feedback} />
        <SuggestionChips items={state === 'thinking' ? [] : feedback?.suggestions ?? []} onPick={(t) => void c.submitMessage(t)} />
        <div className="sticky bottom-20 space-y-2 rounded-2xl bg-slate-50/90 p-1 backdrop-blur lg:bottom-0 dark:bg-navy-900/90">
          <ChatInput onSend={(t) => void c.submitMessage(t)} onPushToTalk={() => void c.startListening()} disabled={state === 'thinking'} canSpeak={recognitionSupported} />
          <Button variant="ghost" onClick={c.clearConversation}><Trash2 className="h-4 w-4" />Clear transcript</Button>
        </div>
      </aside>
    </div>
  );
}
