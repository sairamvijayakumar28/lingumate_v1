import { useSettingsStore } from '../stores/useSettingsStore';

type Sfx = 'correct' | 'wrong' | 'complete' | 'tap';
let ctx: AudioContext | null = null;
const NOTES: Record<Sfx, [number, number][]> = {
  correct: [[660, 0], [880, 0.1]], wrong: [[220, 0], [160, 0.12]], tap: [[520, 0]], complete: [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]],
};
/** Tiny synthesised sounds (no audio files). Respects the Sound effects setting. */
export function playSfx(kind: Sfx) {
  if (!useSettingsStore.getState().soundEffects) return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    const t0 = ctx.currentTime;
    for (const [f, d] of NOTES[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = kind === 'wrong' ? 'sawtooth' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.12, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.16);
      o.connect(g).connect(ctx.destination); o.start(t0 + d); o.stop(t0 + d + 0.18);
    }
  } catch { /* audio is optional */ }
}
