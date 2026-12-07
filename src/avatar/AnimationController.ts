export type TeacherState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'explaining' | 'encouraging' | 'happy' | 'neutral';
export interface BoneLike { rotation: { x: number; y: number; z: number; set(x: number, y: number, z: number): unknown } }
export type BoneName = 'head' | 'neck' | 'spine' | 'chest' | 'leftUpperArm' | 'rightUpperArm' | 'leftLowerArm' | 'rightLowerArm';

interface Params { nod: number; sway: number; lean: number; tilt: number; look: number }
const P: Record<TeacherState, Params> = {
  idle: { nod: 0, sway: 0.02, lean: 0, tilt: 0, look: 0 },
  neutral: { nod: 0, sway: 0.015, lean: 0, tilt: 0, look: 0 },
  listening: { nod: 0.03, sway: 0.015, lean: 0.05, tilt: 0.05, look: 0 },
  thinking: { nod: 0, sway: 0.01, lean: 0, tilt: 0.1, look: -0.06 },
  speaking: { nod: 0.05, sway: 0.03, lean: 0.01, tilt: 0, look: 0 },
  explaining: { nod: 0.06, sway: 0.035, lean: 0.03, tilt: 0.02, look: 0 },
  encouraging: { nod: 0.1, sway: 0.03, lean: 0.03, tilt: 0.03, look: 0 },
  happy: { nod: 0.04, sway: 0.04, lean: 0.01, tilt: 0.02, look: 0.02 },
};
/** Rest pose for a T-posed VRM 1.0 model: lowers the arms. Tweak ARM_DOWN if the arms look wrong on your model. */
export const ARM_DOWN = 1.15;

export class AnimationController {
  private state: TeacherState = 'idle';
  private cur: Params = { ...P.idle };
  private t = 0;
  private bones: Partial<Record<BoneName, BoneLike | null>> = {};
  constructor(private reducedMotion = false) {}
  setBones(b: Partial<Record<BoneName, BoneLike | null>>) { this.bones = b; }
  setReducedMotion(v: boolean) { this.reducedMotion = v; }
  setState(s: TeacherState) { this.state = s; }
  /** Smooth: parameters ease towards the new state in update(). */
  transitionTo(s: TeacherState) { this.setState(s); }
  getState() { return this.state; }
  update(delta: number) {
    const d = Math.min(delta, 0.1);
    this.t += d;
    const target = P[this.state], k = 1 - Math.exp(-d * 3.5);
    (Object.keys(target) as (keyof Params)[]).forEach((key) => { this.cur[key] += (target[key] - this.cur[key]) * k; });
    const a = this.reducedMotion ? 0.25 : 1, t = this.t, c = this.cur;
    const breathe = Math.sin(t * 1.5) * 0.012 * a;
    const speakingBob = this.state === 'speaking' || this.state === 'explaining' ? Math.sin(t * 5.2) * 0.012 * a : 0;
    const { head, neck, spine, chest, leftUpperArm, rightUpperArm, leftLowerArm, rightLowerArm } = this.bones;
    spine?.rotation.set(c.lean * a + breathe, Math.sin(t * 0.35) * c.sway * 0.4 * a, Math.sin(t * 0.3) * 0.006 * a);
    chest?.rotation.set(breathe * 0.8, 0, 0);
    neck?.rotation.set(c.look * 0.4 + Math.sin(t * 2.6) * c.nod * 0.4 * a, Math.sin(t * 0.45) * c.sway * 0.6 * a, c.tilt * 0.4);
    head?.rotation.set(c.look + Math.sin(t * 2.6) * c.nod * a + speakingBob, Math.sin(t * 0.45 + 1) * c.sway * a, c.tilt + Math.sin(t * 0.3) * 0.01 * a);
    leftUpperArm?.rotation.set(0, 0, -ARM_DOWN + breathe * 0.5);
    rightUpperArm?.rotation.set(0, 0, ARM_DOWN - breathe * 0.5);
    leftLowerArm?.rotation.set(0, 0, -0.1);
    rightLowerArm?.rotation.set(0, 0, 0.1);
  }
  dispose() { this.bones = {}; }
}
