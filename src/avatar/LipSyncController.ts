import type { VisemeName } from './ExpressionController';

export interface VisemeSink { setViseme(name: string, weight: number): unknown; resetVisemes(): void }
export interface VisemeEvent { viseme: VisemeName | null; charIndex: number }
const VOWELS: Record<string, VisemeName> = { a: 'aa', e: 'ee', i: 'ih', o: 'oh', u: 'ou' };

/**
 * Estimated lip-sync: vowels in the text are mapped to the five available mouth shapes and timed from the text length.
 * It is NOT phoneme-accurate (the browser provides no phoneme timings).
 */
export class LipSyncController {
  private seq: VisemeEvent[] = []; private running = false; private t = 0; private step = 0.12; private rate = 1;
  constructor(private sink: VisemeSink, private rng: () => number = Math.random) {}

  mapTextToVisemes(text: string): VisemeEvent[] {
    const out: VisemeEvent[] = [];
    const lower = text.toLowerCase();
    for (let i = 0; i < lower.length; i++) {
      const c = lower[i];
      if (VOWELS[c]) { if (!(out.length && out[out.length - 1].viseme === VOWELS[c] && lower[i - 1] === c)) out.push({ viseme: VOWELS[c], charIndex: i }); }
      else if ('mbp'.includes(c)) out.push({ viseme: null, charIndex: i }); // lips closed
      else if ('wq'.includes(c)) out.push({ viseme: 'ou', charIndex: i });
      else if (c === ' ' && out.length && out[out.length - 1].viseme !== null) out.push({ viseme: null, charIndex: i });
    }
    return out;
  }
  start(text: string, rate = 1) {
    this.seq = this.mapTextToVisemes(text); this.rate = Math.max(0.5, rate);
    if (!this.seq.length) return;
    const total = Math.max(0.4, text.length / (14 * this.rate));
    this.step = Math.min(0.2, Math.max(0.07, total / this.seq.length));
    this.t = 0; this.running = true;
  }
  stop() { this.running = false; this.reset(); }
  reset() { this.sink.resetVisemes(); }
  setViseme(name: VisemeName, weight: number) { this.sink.setViseme(name, weight); }
  isRunning() { return this.running; }
  update(delta: number) {
    if (!this.running || !this.seq.length) return;
    this.t += delta;
    const pos = this.t / this.step;
    const ev = this.seq[Math.floor(pos) % this.seq.length]; // loops until stop() is called at speech end
    const phase = pos - Math.floor(pos);
    const envelope = phase < 0.25 ? phase / 0.25 : phase > 0.8 ? (1 - phase) / 0.2 : 1;
    if (ev.viseme) this.sink.setViseme(ev.viseme, (0.55 + this.rng() * 0.15) * envelope); else this.sink.resetVisemes();
  }
}
