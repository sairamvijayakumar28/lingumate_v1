import { BlinkController } from './BlinkController';

export interface ExpressionManagerLike { getExpression(name: string): unknown; setValue(name: string, weight: number): void }
export const EMOTIONS = ['happy', 'angry', 'sad', 'relaxed', 'surprised', 'neutral'] as const;
export const VISEMES = ['aa', 'ih', 'ou', 'ee', 'oh'] as const;
export type EmotionName = (typeof EMOTIONS)[number];
export type VisemeName = (typeof VISEMES)[number];
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const isEmotion = (n: string): n is EmotionName => (EMOTIONS as readonly string[]).includes(n);
const isViseme = (n: string): n is VisemeName => (VISEMES as readonly string[]).includes(n);

export class ExpressionController {
  private target = new Map<string, number>();
  private current = new Map<string, number>();
  private blinkWeight = 0;
  readonly blink: BlinkController;
  constructor(private mgr: ExpressionManagerLike | null, rng?: () => number) {
    this.blink = new BlinkController((w) => { this.blinkWeight = w; }, rng);
  }
  /** Never assume an expression exists. */
  has(name: string): boolean { return Boolean(this.mgr?.getExpression(name)); }

  setExpression(name: string, weight: number): boolean {
    if (!this.has(name)) return false;
    const w = clamp01(weight);
    if (isEmotion(name)) for (const e of EMOTIONS) if (e !== name) this.target.set(e, 0); // avoid conflicting emotions
    this.target.set(name, w);
    return true;
  }
  resetExpressions() { for (const e of EMOTIONS) this.target.set(e, 0); }
  setEmotion(name: EmotionName, weight = 0.7) { return name === 'neutral' ? (this.resetExpressions(), true) : this.setExpression(name, weight); }
  setHappy(w = 0.7) { return this.setEmotion('happy', w); }
  setSad(w = 0.7) { return this.setEmotion('sad', w); }
  setAngry(w = 0.7) { return this.setEmotion('angry', w); }
  setRelaxed(w = 0.7) { return this.setEmotion('relaxed', w); }
  setSurprised(w = 0.7) { return this.setEmotion('surprised', w); }
  setNeutral() { return this.setEmotion('neutral'); }
  startBlinking() { this.blink.start(); }
  stopBlinking() { this.blink.stop(); }

  setViseme(name: string, weight: number): boolean {
    if (!isViseme(name) || !this.has(name)) return false;
    for (const v of VISEMES) if (v !== name) this.target.set(v, 0);
    this.target.set(name, clamp01(weight));
    return true;
  }
  resetVisemes() { for (const v of VISEMES) this.target.set(v, 0); }
  getWeight(name: string) { return this.current.get(name) ?? 0; }

  update(delta: number) {
    if (!this.mgr) return;
    this.blink.update(delta);
    const kEmotion = 1 - Math.exp(-delta * 6), kMouth = 1 - Math.exp(-delta * 28);
    let mouth = 0;
    for (const [name, t] of this.target) {
      const cur = this.current.get(name) ?? 0;
      const next = cur + (t - cur) * (isViseme(name) ? kMouth : kEmotion);
      this.current.set(name, Math.abs(next - t) < 0.002 ? t : next);
      if (isViseme(name)) mouth += this.current.get(name) ?? 0;
    }
    const emotionScale = 1 - 0.35 * Math.min(1, mouth); // keep emotions visible while the mouth moves
    for (const [name, value] of this.current) this.mgr.setValue(name, isEmotion(name) ? value * emotionScale : value);
    if (this.has('blink')) this.mgr.setValue('blink', this.blinkWeight * (1 - (this.current.get('happy') ?? 0) * 0.8));
  }
  dispose() { this.blink.dispose(); this.target.clear(); this.current.clear(); this.mgr = null; }
}
