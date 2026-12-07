import { useEffect, useMemo, useRef } from 'react';
import { BrowserSpeechService } from '../services/speech/BrowserSpeechService';
import { SpeechSynthesisService } from '../services/speech/SpeechSynthesisService';
import { startConversation, finishConversation, selectScenario } from '../services/teaching/ConversationEngine';
import { respond } from '../services/teaching/RuleBasedTeachingEngine';
import { groq, GroqError, type StudentContext } from '../services/ai/GroqAIService';
import { ReplyExtractor } from '../services/ai/ReplyExtractor';
import { personaFor } from '../data/personas';
import { playSfx } from '../utils/sfx';
import { StudentMemoryService } from '../services/memory/StudentMemoryService';
import { GamificationService } from '../services/progress/GamificationService';
import { useClassroomStore } from '../stores/useClassroomStore';
import { useSpeechStore } from '../stores/useSpeechStore';
import { useTeacherStore } from '../stores/useTeacherStore';
import { useAIStore } from '../stores/useAIStore';
import { useStudentStore } from '../stores/useStudentStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useProgressStore } from '../stores/useProgressStore';
import type { TeacherTurn } from '../types';

const MAX_SILENT_RETRIES = 4;
const OPENER = 'Start the conversation now, staying in character: greet me briefly and ask your first question.';
interface Stream { push: (t: string) => void; end: () => void }
interface Hooks { onSentence: (s: string) => void; onPartial: (t: string) => void }

/**
 * Classroom controller. Live mode = hands-free loop:
 * listen -> auto-send when the student pauses -> teacher thinks -> teacher speaks -> listen again.
 * The microphone is never open while the teacher speaks (prevents the teacher hearing itself).
 */
export function useClassroom() {
  const rec = useRef<BrowserSpeechService | null>(null);
  const synth = useRef<SpeechSynthesisService | null>(null);
  if (!rec.current) rec.current = new BrowserSpeechService();
  if (!synth.current) synth.current = new SpeechSynthesisService();
  const micOk = useRef(false), gotResult = useRef(false), silent = useRef(0), speakId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fns = useRef<Record<string, (...a: never[]) => unknown>>({});

  const cls = useClassroomStore, speech = useSpeechStore, teacher = useTeacherStore;
  const clearTimer = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const scheduleListen = (ms = 400) => {
    clearTimer();
    timer.current = setTimeout(() => { const c = cls.getState(); if (c.live && c.active) void (fns.current.startListening as () => Promise<void>)(); }, ms);
  };
  const silenceRestart = () => {
    silent.current += 1;
    speech.getState().send('CANCEL'); teacher.getState().setState('idle');
    if (silent.current > MAX_SILENT_RETRIES) {
      cls.getState().patch({ live: false });
      speech.getState().setError('I could not hear you, so live mode paused. Tap the mic to continue.');
    } else scheduleListen(300);
  };
  const afterTeacherTurn = () => {
    const c = cls.getState();
    if (!c.live || !c.active) return;
    if (c.convo?.finished) {
      cls.getState().patch({ live: false, notices: [...c.notices, 'Practice complete! Press "End session" to collect your bonus XP.'] });
      return;
    }
    scheduleListen(350);
  };
  /** Stops teacher audio AND the avatar's talking state (otherwise the mouth keeps moving). */
  const stopAudio = () => { speakId.current++; synth.current!.stop(); teacher.getState().stopSpeaking(); };

  // ---- speaking ----
  const startSpeechStream = (turn?: TeacherTurn): Stream => {
    const sy = synth.current!;
    const { speechRate, speechPitch } = useSettingsStore.getState();
    sy.setRate(speechRate); sy.setPitch(speechPitch);
    if (!SpeechSynthesisService.isSupported()) {
      return { push: () => undefined, end: () => { speech.getState().send('RESPONSE_READY'); teacher.getState().setState('happy'); setTimeout(() => { if (speech.getState().state === 'idle') teacher.getState().setState('idle'); }, 1200); afterTeacherTurn(); } };
    }
    const id = ++speakId.current;
    let first = '';
    const st = sy.beginStream({
      onStart: () => { if (id !== speakId.current) return; teacher.getState().startSpeaking(first, turn?.corrected_sentence ? 'explaining' : 'speaking'); speech.getState().send('SPEAK_START'); },
      onEnd: () => { if (id !== speakId.current) return; teacher.getState().stopSpeaking(); speech.getState().send('SPEAK_END'); afterTeacherTurn(); },
      onError: (m) => { if (id !== speakId.current) return; teacher.getState().stopSpeaking(); speech.getState().setError(m); speech.getState().send('ERROR'); },
    });
    return { push: (t) => { if (!first) first = t; st.push(t); }, end: () => st.end() };
  };
  fns.current.speakResponse = (text: string, turn?: TeacherTurn) => {
    teacher.getState().setEmotion(turn?.emotion ?? 'neutral');
    const st = startSpeechStream(turn); st.push(text); st.end();
  };

  // ---- listening ----
  fns.current.startListening = async () => {
    const r = rec.current!;
    if (!r.isSupported()) { speech.getState().setError('Voice input is not supported in this browser. Please type instead (Chrome, Edge or Safari work best).'); cls.getState().patch({ live: false }); return; }
    const st0 = speech.getState().state;
    if (st0 === 'listening' || st0 === 'thinking' || st0 === 'requesting_permission') return;
    clearTimer(); stopAudio();
    speech.getState().setError(null);
    speech.getState().send('REQUEST_MIC');
    if (speech.getState().state !== 'requesting_permission') return;
    if (!micOk.current) { micOk.current = await r.requestPermission(); if (!micOk.current) return; }
    if (speech.getState().state !== 'requesting_permission') return; // the user cancelled while the permission prompt was open
    gotResult.current = false;
    speech.getState().send('MIC_GRANTED');
    teacher.getState().setState('listening');
    if (!r.start()) { speech.getState().send('ERROR'); }
  };

  // ---- sending ----
  const ruleGreeting = (): TeacherTurn => {
    const sc = selectScenario(cls.getState().scenarioId);
    return { teacher_message: `${sc.startingPrompt} ${sc.questions[0]}`, original_sentence: null, corrected_sentence: null, explanation: null, mistake_category: null,
      vocabulary: sc.vocabulary, next_exercise: sc.questions[0], difficulty: 'beginner', emotion: 'happy', source: 'rule' };
  };
  const generateResponse = async (text: string, opener: boolean, hooks?: Hooks): Promise<TeacherTurn> => {
    const c = cls.getState(), profile = useStudentStore.getState().profile!;
    const aiReady = c.useAI && useAIStore.getState().status === 'connected' && navigator.onLine;
    if (aiReady) {
      try {
        const weak = (await StudentMemoryService.identifyWeakAreas()).map((w) => w.label);
        const sc = selectScenario(c.scenarioId);
        const ctx: StudentContext = { level: profile.level, nativeLanguage: profile.nativeLanguage, goal: profile.goal, weakAreas: weak,
          scenarioTitle: sc.title, objective: sc.objective, persona: personaFor(c.scenarioId), explainInNative: useSettingsStore.getState().explainInNative };
        const model = useAIStore.getState().selectedModel;
        // The student's current message is sent separately as the final user turn; don't duplicate it in the history.
        const past = !opener && c.messages.length && c.messages[c.messages.length - 1].role === 'student' ? c.messages.slice(0, -1) : c.messages;
        const hist = past.map((m) => ({ role: m.role, text: m.text }));
        let out;
        if (hooks) {
          const ex = new ReplyExtractor(hooks.onSentence, hooks.onPartial);
          try { out = await groq.streamMessage(model, ctx, hist, text, (tok) => ex.push(tok)); ex.finish(); }
          catch (e) { if (e instanceof GroqError && e.kind === 'bad_response' && !ex.hasEmitted()) out = await groq.sendMessage(model, ctx, hist, text); else throw e; }
        } else out = await groq.sendMessage(model, ctx, hist, text);
        if (out.malformed) cls.getState().patch({ error: 'The AI reply was not in the expected format; showing it as plain text.' });
        return out.turn;
      } catch (e) {
        const err = e instanceof GroqError ? e : null;
        if (err?.kind === 'unauthorized') useAIStore.getState().disconnect();
        cls.getState().patch({ error: `${err?.message ?? 'AI request failed.'} This reply used Free mode instead.` });
      }
    } else if (c.useAI) cls.getState().patch({ error: 'Personal AI is not connected, or you are offline. This reply used Free mode.' });
    if (opener) return ruleGreeting();
    if (!c.convo) throw new Error('No active conversation');
    const { turn, state } = respond(text, c.convo, profile.level);
    cls.getState().patch({ convo: state });
    return turn;
  };

  /** One teacher turn: think, (stream +) speak, save. `opener` = the AI starts the conversation. */
  fns.current.runTurn = async (text: string, opener = false) => {
    const c = cls.getState(), cid = c.conversationId;
    speech.getState().send('SUBMIT'); teacher.getState().setState('thinking');
    let stream: Stream | null = null, msgId: string | null = null;
    const hooks: Hooks = {
      onSentence: (sentence) => { if (!stream) stream = startSpeechStream(); stream.push(sentence); },
      onPartial: (t) => { if (msgId) cls.getState().updateMessage(msgId, t); else msgId = cls.getState().addMessage({ role: 'teacher', text: t, source: 'ai' }); },
    };
    try {
      if (!opener) { if (cid) await StudentMemoryService.saveMessage({ conversationId: cid, role: 'student', text }); await GamificationService.recordMessage(); }
      const turn = await generateResponse(text, opener, hooks);
      const streamed = stream as Stream | null;
      if (msgId) cls.getState().updateMessage(msgId, turn.teacher_message); else cls.getState().addMessage({ role: 'teacher', text: turn.teacher_message, source: turn.source });
      cls.getState().patch({ feedback: turn });
      teacher.getState().setEmotion(turn.emotion);
      if (streamed) { if (turn.corrected_sentence && teacher.getState().state === 'speaking') teacher.getState().setState('explaining'); streamed.end(); }
      else (fns.current.speakResponse as (t: string, u: TeacherTurn) => void)(turn.teacher_message, turn);
      if (turn.corrected_sentence) playSfx('tap');
      if (cid) await StudentMemoryService.saveMessage({ conversationId: cid, role: 'teacher', text: turn.teacher_message });
      if (opener) return;
      if (cid) await StudentMemoryService.saveSession(cid, { studentMessages: cls.getState().messages.filter((m) => m.role === 'student').length });
      if (turn.corrected_sentence && turn.original_sentence) {
        await StudentMemoryService.saveMistake({ ruleId: turn.ruleId ?? 'unknown', category: turn.mistake_category ?? 'grammar', original: turn.original_sentence,
          corrected: turn.corrected_sentence, explanation: turn.explanation ?? '', source: turn.source });
      }
      await GamificationService.awardXP(turn.corrected_sentence ? 5 : 10);
      const unlocked = await GamificationService.checkAchievements();
      if (unlocked.length) { playSfx('complete'); cls.getState().patch({ notices: [...cls.getState().notices, ...unlocked.map((u) => `Achievement unlocked: ${u}`)] }); }
      void useProgressStore.getState().refresh();
    } catch (e) {
      (stream as Stream | null)?.end();
      cls.getState().patch({ error: e instanceof Error ? e.message : 'Something went wrong.' });
      speech.getState().send('ERROR'); teacher.getState().setState('idle');
    }
  };

  fns.current.submitMessage = async (raw: string) => {
    const text = raw.trim();
    const c = cls.getState();
    if (!text || !c.active || speech.getState().state === 'thinking') return;
    clearTimer(); rec.current!.abort(); stopAudio(); teacher.getState().stopSpeaking();
    silent.current = 0;
    speech.getState().setDraft(''); speech.getState().setInterim(''); speech.getState().setError(null);
    cls.getState().patch({ error: null, feedback: null });
    cls.getState().addMessage({ role: 'student', text });
    await (fns.current.runTurn as (t: string, o: boolean) => Promise<void>)(text, false);
  };

  // ---- session ----
  fns.current.startSession = async (scenarioId: string, live = true) => {
    stopAudio(); teacher.getState().stopSpeaking();
    if (live && rec.current!.isSupported() && !micOk.current) micOk.current = await rec.current!.requestPermission(); // inside the click gesture
    const { state } = startConversation(scenarioId);
    const useAI = cls.getState().useAI && useAIStore.getState().status === 'connected' && navigator.onLine;
    let conversationId: number | null = null, saveErr: string | null = null;
    try { conversationId = await StudentMemoryService.startConversation(scenarioId, useAI ? 'ai' : 'free'); } catch { saveErr = 'Could not save this session (storage unavailable).'; }
    const keepAI = cls.getState().useAI;
    cls.getState().reset();
    cls.getState().patch({ active: true, scenarioId, conversationId, convo: state, useAI: keepAI, live: live && micOk.current, error: saveErr });
    if (live && !micOk.current) cls.getState().patch({ error: 'Microphone is unavailable, so voice mode is off. You can still type your answers.' });
    if (useAI) { await (fns.current.runTurn as (t: string, o: boolean) => Promise<void>)(OPENER, true); return; }
    const g = ruleGreeting();
    cls.getState().addMessage({ role: 'teacher', text: g.teacher_message, source: 'rule' });
    cls.getState().patch({ feedback: g });
    (fns.current.speakResponse as (t: string) => void)(g.teacher_message);
  };
  fns.current.endSession = async () => {
    const c = cls.getState();
    clearTimer(); stopAudio(); rec.current?.abort(); teacher.getState().stopSpeaking(); speech.getState().send('CANCEL');
    if (c.convo && c.conversationId) {
      const f = finishConversation(c.convo);
      await StudentMemoryService.saveSession(c.conversationId, { endedAt: Date.now() }).catch(() => undefined);
      const turns = c.messages.filter((m) => m.role === 'student').length;
      if (f.completed || (c.useAI && turns >= 4)) { await GamificationService.awardXP(20); playSfx('complete'); await GamificationService.checkAchievements({ interviewDone: c.scenarioId === 'interview' && (f.completed || turns >= 4) }); }
    }
    cls.getState().reset(); void useProgressStore.getState().refresh();
  };

  // ---- UI actions ----
  fns.current.startLive = async () => { cls.getState().patch({ live: true }); silent.current = 0; await (fns.current.startListening as () => Promise<void>)(); if (!micOk.current) cls.getState().patch({ live: false }); };
  fns.current.stopLive = () => {
    cls.getState().patch({ live: false }); clearTimer(); rec.current!.abort(); stopAudio(); teacher.getState().stopSpeaking(); speech.getState().send('CANCEL'); teacher.getState().setState('idle');
  };
  /** Barge-in: the student taps while the teacher is speaking. */
  fns.current.interrupt = () => {
    stopAudio(); teacher.getState().stopSpeaking(); speech.getState().send('CANCEL');
    if (cls.getState().live) scheduleListen(150);
  };
  fns.current.stopListening = () => { rec.current?.stop(); };
  fns.current.repeatResponse = () => {
    const last = [...cls.getState().messages].reverse().find((m) => m.role === 'teacher');
    if (!last) return;
    clearTimer(); rec.current!.abort(); speech.getState().send('CANCEL');
    (fns.current.speakResponse as (t: string) => void)(last.text);
  };
  fns.current.clearConversation = () => { (fns.current.interrupt as () => void)(); cls.getState().patch({ messages: [], feedback: null, error: null }); };

  useEffect(() => {
    const s = synth.current!, r = rec.current!;
    s.loadVoices().then(() => s.selectVoice(useSettingsStore.getState().voiceURI ?? useStudentStore.getState().profile?.preferredVoiceURI));
    r.setCallbacks({
      onInterim: (t) => { silent.current = 0; gotResult.current = true; speech.getState().setInterim(t); },
      onFinal: (t) => {
        gotResult.current = true; speech.getState().setInterim('');
        if (cls.getState().live) void (fns.current.submitMessage as (t: string) => Promise<void>)(t); else speech.getState().setDraft(t);
      },
      onEnd: () => {
        if (speech.getState().state !== 'listening') return;
        if (cls.getState().live && !gotResult.current) silenceRestart();
        else { speech.getState().send('STOP_LISTENING'); teacher.getState().setState('idle'); }
      },
      onError: (kind, msg) => {
        if (kind === 'aborted') return;
        if (kind === 'no_speech' && cls.getState().live) { silenceRestart(); return; }
        if (kind === 'permission_denied' || kind === 'audio_capture' || kind === 'unsupported') { micOk.current = false; cls.getState().patch({ live: false }); }
        speech.getState().setError(msg); speech.getState().send('ERROR'); teacher.getState().setState('idle');
      },
    });
    return () => { clearTimer(); r.dispose(); speakId.current++; s.stop(); teacher.getState().stopSpeaking(); speech.getState().send('CANCEL'); cls.getState().patch({ live: false }); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return useMemo(() => {
    const f = fns.current as Record<string, (...a: unknown[]) => unknown>;
    return {
      startSession: (id: string, live = true) => f.startSession(id, live) as Promise<void>,
      endSession: () => f.endSession() as Promise<void>,
      startLive: () => f.startLive() as Promise<void>, stopLive: () => f.stopLive() as void, interrupt: () => f.interrupt() as void,
      startListening: () => f.startListening() as Promise<void>, stopListening: () => f.stopListening() as void,
      submitMessage: (t: string) => f.submitMessage(t) as Promise<void>,
      repeatResponse: () => f.repeatResponse() as void, clearConversation: () => f.clearConversation() as void,
    };
  }, []);
}
