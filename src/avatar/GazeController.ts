export interface Vec3Like { x: number; y: number; z: number; set(x: number, y: number, z: number): unknown }
export interface GazeTarget { position: Vec3Like }
export interface LookAtLike { target?: unknown }

export class GazeController {
  private desired = { x: 0, y: 1.4, z: 1 }; private saccade = { x: 0, y: 0 }; private timer = 1.5; private enabled = true;
  /** `lookAt` is undefined when the model has no LookAt support. */
  constructor(private lookAt: LookAtLike | null | undefined, private target: GazeTarget, private rng: () => number = Math.random) {
    if (lookAt) lookAt.target = target;
  }
  isSupported() { return Boolean(this.lookAt); }
  lookAtStudent(camera = { x: 0, y: 1.4, z: 2 }) { this.desired = { ...camera }; this.enabled = true; }
  lookAtTarget(p: { x: number; y: number; z: number }) { this.desired = { ...p }; this.enabled = true; }
  resetGaze() { this.lookAtStudent(); this.saccade = { x: 0, y: 0 }; }
  update(delta: number) {
    if (!this.lookAt || !this.enabled) return;
    this.timer -= delta;
    if (this.timer <= 0) { this.saccade = { x: (this.rng() - 0.5) * 0.12, y: (this.rng() - 0.5) * 0.08 }; this.timer = 1.5 + this.rng() * 2.5; }
    const k = 1 - Math.exp(-delta * 5), p = this.target.position;
    p.set(p.x + (this.desired.x + this.saccade.x - p.x) * k, p.y + (this.desired.y + this.saccade.y - p.y) * k, p.z + (this.desired.z - p.z) * k);
  }
}
