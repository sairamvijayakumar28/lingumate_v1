export class BlinkController {
  private enabled = false; private wait = 2; private phase: 'idle' | 'closing' | 'opening' = 'idle'; private t = 0;
  private pendingDouble = false;
  static readonly CLOSE = 0.07; static readonly OPEN = 0.13;
  constructor(private setBlink: (w: number) => void, private rng: () => number = Math.random) { this.wait = this.nextWait(); }
  private nextWait() { return 2 + this.rng() * 4; }
  start() { this.enabled = true; }
  stop() { this.enabled = false; this.phase = 'idle'; this.setBlink(0); }
  blinkOnce() { if (this.phase === 'idle') { this.phase = 'closing'; this.t = 0; } }
  update(delta: number) {
    if (this.phase === 'idle') {
      if (!this.enabled) return;
      this.wait -= delta;
      if (this.wait <= 0) { this.pendingDouble = this.rng() < 0.15; this.blinkOnce(); }
      return;
    }
    this.t += delta;
    if (this.phase === 'closing') {
      this.setBlink(Math.min(1, this.t / BlinkController.CLOSE));
      if (this.t >= BlinkController.CLOSE) { this.phase = 'opening'; this.t = 0; }
    } else {
      this.setBlink(Math.max(0, 1 - this.t / BlinkController.OPEN));
      if (this.t >= BlinkController.OPEN) {
        this.phase = 'idle'; this.setBlink(0);
        this.wait = this.pendingDouble ? 0.12 : this.nextWait(); this.pendingDouble = false;
      }
    }
  }
  dispose() { this.stop(); }
}
