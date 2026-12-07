export interface SpeakHandlers { onStart?: () => void; onEnd?: () => void; onError?: (m: string) => void }

/** Splits text into sentence-sized chunks: long utterances can silently stop in Chrome. */
export function splitSentences(text: string): string[] {
  const parts = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]*/g) ?? [];
  const out: string[] = [];
  for (const p of parts.map((s) => s.trim()).filter(Boolean)) {
    if (out.length && out[out.length - 1].length < 25) out[out.length - 1] += ' ' + p; else out.push(p);
  }
  return out;
}

export class SpeechSynthesisService {
  private voices: SpeechSynthesisVoice[] = [];
  private voice: SpeechSynthesisVoice | null = null;
  private rate = 0.95; private pitch = 1; private volume = 1;
  private last = ''; private lastHandlers: SpeakHandlers = {};
  private seq = 0; private active: SpeakHandlers | null = null;

  static isSupported() { return typeof window !== 'undefined' && 'speechSynthesis' in window; }

  loadVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
    if (!SpeechSynthesisService.isSupported()) return Promise.resolve([]);
    const synth = window.speechSynthesis;
    return new Promise((resolve) => {
      const done = () => { this.voices = synth.getVoices(); resolve(this.voices); };
      if (synth.getVoices().length) return done();
      const t = setTimeout(done, timeoutMs);
      synth.addEventListener('voiceschanged', () => { clearTimeout(t); done(); }, { once: true });
    });
  }
  getVoices() { return this.voices; }
  getEnglishVoices() { return this.voices.filter((v) => v.lang.toLowerCase().startsWith('en')); }
  selectVoice(voiceURI?: string | null) {
    const pool = this.voices;
    this.voice = (voiceURI && pool.find((v) => v.voiceURI === voiceURI)) || pool.find((v) => v.lang.toLowerCase().replace('_', '-') === 'en-in')
      || pool.find((v) => v.lang.toLowerCase().startsWith('en')) || null;
    return this.voice;
  }
  setRate(r: number) { this.rate = Math.min(2, Math.max(0.5, r)); }
  setPitch(p: number) { this.pitch = Math.min(2, Math.max(0, p)); }
  setVolume(v: number) { this.volume = Math.min(1, Math.max(0, v)); }
  getRate() { return this.rate; }
  isSpeaking() { return this.active !== null; }

  /** Speak text that arrives in pieces: push() sentences as they become available, then end(). */
  beginStream(h: SpeakHandlers): { push: (text: string) => void; end: () => void } {
    this.stop(); // finishes previous handlers exactly once, never overlaps
    const id = ++this.seq;
    this.active = h; this.last = ''; this.lastHandlers = h;
    const synth = SpeechSynthesisService.isSupported() ? window.speechSynthesis : null;
    const queue: string[] = [];
    let ended = false, playing = false, started = false, kicked = false;
    const pump = () => {
      if (id !== this.seq || playing) return;
      const text = queue.shift();
      if (text === undefined) { if (ended) { this.active = null; h.onEnd?.(); } return; }
      if (!synth) return;
      playing = true;
      const u = new SpeechSynthesisUtterance(text);
      if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-IN';
      u.rate = this.rate; u.pitch = this.pitch; u.volume = this.volume;
      u.onstart = () => { if (id === this.seq && !started) { started = true; h.onStart?.(); } };
      u.onend = () => { if (id === this.seq) { playing = false; pump(); } };
      u.onerror = (e) => {
        if (id !== this.seq || e.error === 'canceled' || e.error === 'interrupted') return;
        playing = false; this.active = null; this.seq++; h.onError?.(`Speech output failed (${e.error}).`);
      };
      synth.speak(u);
    };
    return {
      push: (t) => {
        if (id !== this.seq) return;
        const chunks = splitSentences(t);
        if (!chunks.length) return;
        queue.push(...chunks); this.last += (this.last ? ' ' : '') + chunks.join(' ');
        if (!kicked) { kicked = true; setTimeout(pump, 60); } else pump(); // Chrome can drop a speak() right after cancel()
      },
      end: () => {
        if (id !== this.seq) return;
        ended = true;
        if (!kicked) { this.active = null; h.onEnd?.(); } else pump();
      },
    };
  }
  speak(text: string, h: SpeakHandlers = {}): boolean {
    if (!SpeechSynthesisService.isSupported() || !splitSentences(text).length) { h.onError?.('Speech output is not available.'); return false; }
    const st = this.beginStream(h); st.push(text); st.end();
    return true;
  }
  pause() { if (SpeechSynthesisService.isSupported()) window.speechSynthesis.pause(); }
  resume() { if (SpeechSynthesisService.isSupported()) window.speechSynthesis.resume(); }
  stop() {
    const h = this.active;
    this.seq++; this.active = null;
    if (SpeechSynthesisService.isSupported()) window.speechSynthesis.cancel();
    h?.onEnd?.();
  }
  repeatLast() { return this.last ? this.speak(this.last, this.lastHandlers) : false; }
}
