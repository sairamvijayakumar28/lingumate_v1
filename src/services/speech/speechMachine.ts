export type SpeechState = 'idle' | 'requesting_permission' | 'listening' | 'processing' | 'thinking' | 'speaking' | 'error';
export type SpeechEvent =
  | 'REQUEST_MIC' | 'MIC_GRANTED' | 'MIC_DENIED' | 'STOP_LISTENING' | 'SUBMIT'
  | 'RESPONSE_READY' | 'SPEAK_START' | 'SPEAK_END' | 'ERROR' | 'CANCEL' | 'RESET';

const T: Record<SpeechState, Partial<Record<SpeechEvent, SpeechState>>> = {
  idle: { REQUEST_MIC: 'requesting_permission', SUBMIT: 'thinking', SPEAK_START: 'speaking', ERROR: 'error' },
  requesting_permission: { MIC_GRANTED: 'listening', MIC_DENIED: 'error', ERROR: 'error', CANCEL: 'idle' },
  // REQUEST_MIC is intentionally absent here: it prevents a second recognition session.
  listening: { STOP_LISTENING: 'processing', SUBMIT: 'thinking', ERROR: 'error', CANCEL: 'idle' },
  processing: { SUBMIT: 'thinking', REQUEST_MIC: 'requesting_permission', CANCEL: 'idle', ERROR: 'error' },
  thinking: { SPEAK_START: 'speaking', RESPONSE_READY: 'idle', ERROR: 'error', CANCEL: 'idle' },
  speaking: { SPEAK_END: 'idle', CANCEL: 'idle', ERROR: 'error', REQUEST_MIC: 'requesting_permission', SUBMIT: 'thinking' },
  error: { RESET: 'idle', REQUEST_MIC: 'requesting_permission', SUBMIT: 'thinking', CANCEL: 'idle' },
};

export const nextState = (s: SpeechState, e: SpeechEvent): SpeechState => T[s][e] ?? s;
export const canTransition = (s: SpeechState, e: SpeechEvent): boolean => T[s][e] !== undefined;

export class SpeechStateMachine {
  private listeners = new Set<(s: SpeechState) => void>();
  constructor(public state: SpeechState = 'idle') {}
  send(e: SpeechEvent): SpeechState {
    const n = nextState(this.state, e);
    if (n !== this.state) { this.state = n; this.listeners.forEach((l) => l(n)); }
    return this.state;
  }
  subscribe(l: (s: SpeechState) => void) { this.listeners.add(l); return () => { this.listeners.delete(l); }; }
}
