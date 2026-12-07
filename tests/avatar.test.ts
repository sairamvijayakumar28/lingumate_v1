import { ExpressionController } from '../src/avatar/ExpressionController';
import { LipSyncController } from '../src/avatar/LipSyncController';
import { BlinkController } from '../src/avatar/BlinkController';
import { AnimationController } from '../src/avatar/AnimationController';

const make = (names: string[]) => {
  const values: Record<string, number> = {};
  const c = new ExpressionController({ getExpression: (n) => (names.includes(n) ? {} : null), setValue: (n, w) => { values[n] = w; } });
  return { c, values };
};
describe('ExpressionController', () => {
  it('clamps weights and rejects missing expressions', () => {
    const { c, values } = make(['happy', 'sad', 'aa']);
    expect(c.setExpression('happy', 5)).toBe(true); expect(c.setExpression('angry', 1)).toBe(false);
    for (let i = 0; i < 120; i++) c.update(1 / 60);
    expect(values.happy).toBeLessThanOrEqual(1); expect(values.angry).toBeUndefined();
  });
  it('avoids conflicting emotions', () => {
    const { c, values } = make(['happy', 'sad']);
    c.setHappy(1); for (let i = 0; i < 120; i++) c.update(1 / 60);
    c.setSad(1); for (let i = 0; i < 240; i++) c.update(1 / 60);
    expect(values.happy).toBeCloseTo(0, 1); expect(values.sad).toBeCloseTo(1, 1);
  });
  it('mouth movement does not erase the emotion', () => {
    const { c, values } = make(['happy', 'aa']);
    c.setHappy(0.8); c.setViseme('aa', 1); for (let i = 0; i < 120; i++) c.update(1 / 60);
    expect(values.happy).toBeGreaterThan(0.4);
  });
});
describe('LipSyncController', () => {
  const sink = { setViseme: () => undefined, resetVisemes: () => undefined };
  it('maps vowels to the five mouth shapes', () => {
    const v = new LipSyncController(sink).mapTextToVisemes('banana sofa').map((e) => e.viseme).filter(Boolean);
    expect(new Set(v)).toEqual(new Set(['aa', 'oh']));
  });
  it('runs and stops', () => { const l = new LipSyncController(sink); l.start('Hello there'); expect(l.isRunning()).toBe(true); l.stop(); expect(l.isRunning()).toBe(false); });
});
describe('BlinkController', () => {
  it('blinks eventually and stops cleanly', () => {
    let max = 0; const b = new BlinkController((w) => { max = Math.max(max, w); }, () => 0);
    b.start(); for (let i = 0; i < 600; i++) b.update(1 / 60); expect(max).toBe(1);
    b.stop();
  });
});
describe('AnimationController', () => {
  it('transitions state', () => { const a = new AnimationController(); a.transitionTo('speaking'); expect(a.getState()).toBe('speaking'); });
});
