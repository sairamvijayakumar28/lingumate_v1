interface RecResult { isFinal: boolean; 0: { transcript: string } }
interface RecEvent { resultIndex: number; results: ArrayLike<RecResult> }
interface RecErrorEvent { error: string }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: RecEvent) => void) | null; onerror: ((e: RecErrorEvent) => void) | null; onend: (() => void) | null; onstart: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type RecCtor = new () => Recognition;

export type SpeechErrorKind = 'unsupported' | 'permission_denied' | 'no_speech' | 'network' | 'audio_capture' | 'aborted' | 'unknown';
export interface SpeechCallbacks {
  onInterim?: (t: string) => void; onFinal?: (t: string) => void; onStart?: () => void; onEnd?: () => void;
  onError?: (kind: SpeechErrorKind, message: string) => void;
}
const MESSAGES: Record<SpeechErrorKind, string> = {
  unsupported: 'Speech recognition is not supported in this browser. Please type instead.',
  permission_denied: 'Microphone permission was denied. Allow it in your browser settings, or type instead.',
  no_speech: 'I did not hear anything. Try again or type your answer.',
  network: 'Speech recognition needs an internet connection in most browsers. Please type instead.',
  audio_capture: 'No microphone was found.', aborted: 'Listening stopped.', unknown: 'Speech recognition failed. Please type instead.',
};

/** Uses the browser Web Speech API. In Chrome the audio is processed by the browser vendor's servers. */
export class BrowserSpeechService {
  private rec: Recognition | null = null;
  private lang = 'en-IN';
  private transcript = '';
  private listening = false;
  constructor(private cb: SpeechCallbacks = {}) {}
  setCallbacks(cb: SpeechCallbacks) { this.cb = cb; }

  static getCtor(): RecCtor | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  }
  isSupported(): boolean { return BrowserSpeechService.getCtor() !== null; }
  isListening() { return this.listening; }

  /** Call only from a user gesture (button click). */
  async requestPermission(): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia) return this.isSupported();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      return true;
    } catch (e) {
      const name = (e as DOMException).name;
      this.handleError(name === 'NotFoundError' ? 'audio_capture' : 'permission_denied');
      return false;
    }
  }
  setLanguage(lang: string) { this.lang = lang; if (this.rec) this.rec.lang = lang; }
  getTranscript() { return this.transcript; }
  clearTranscript() { this.transcript = ''; }

  start(): boolean {
    const Ctor = BrowserSpeechService.getCtor();
    if (!Ctor) { this.handleError('unsupported'); return false; }
    if (this.listening) return true; // never run two sessions
    this.clearTranscript();
    const r = new Ctor();
    r.lang = this.lang; r.continuous = false; r.interimResults = true;
    r.onstart = () => { this.listening = true; this.cb.onStart?.(); };
    r.onresult = (e) => this.handleResult(e);
    r.onerror = (e) => this.handleError(e.error);
    r.onend = () => { this.listening = false; this.cb.onEnd?.(); };
    this.rec = r;
    try { r.start(); return true; } catch { this.handleError('unknown'); return false; }
  }
  stop() { this.rec?.stop(); }
  abort() { this.rec?.abort(); this.listening = false; }

  handleResult(e: RecEvent) {
    let interim = '', final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) final += r[0].transcript; else interim += r[0].transcript;
    }
    if (interim) this.cb.onInterim?.(interim.trim());
    if (final) { this.transcript = (this.transcript + ' ' + final).trim(); this.cb.onFinal?.(this.transcript); }
  }
  handleError(error: string) {
    const map: Record<string, SpeechErrorKind> = {
      'not-allowed': 'permission_denied', 'service-not-allowed': 'permission_denied', 'no-speech': 'no_speech',
      network: 'network', 'audio-capture': 'audio_capture', aborted: 'aborted', unsupported: 'unsupported', permission_denied: 'permission_denied',
    };
    const kind = map[error] ?? 'unknown';
    this.listening = false;
    this.cb.onError?.(kind, MESSAGES[kind]);
  }
  dispose() { this.abort(); this.rec = null; this.cb = {}; }
}
