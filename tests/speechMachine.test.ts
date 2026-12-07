import { SpeechStateMachine, nextState, canTransition } from '../src/services/speech/speechMachine';

describe('speech state machine', () => {
  it('follows the happy path', () => {
    const m = new SpeechStateMachine();
    const path = (['REQUEST_MIC', 'MIC_GRANTED', 'STOP_LISTENING', 'SUBMIT', 'SPEAK_START', 'SPEAK_END'] as const).map((e) => m.send(e));
    expect(path).toEqual(['requesting_permission', 'listening', 'processing', 'thinking', 'speaking', 'idle']);
  });
  it('never starts a second recognition session', () => {
    const m = new SpeechStateMachine('listening');
    expect(m.send('REQUEST_MIC')).toBe('listening');
    expect(canTransition('listening', 'REQUEST_MIC')).toBe(false);
  });
  it('handles denial and recovery', () => {
    const m = new SpeechStateMachine('requesting_permission');
    expect(m.send('MIC_DENIED')).toBe('error'); expect(m.send('RESET')).toBe('idle');
  });
  it('ignores invalid events', () => { expect(nextState('idle', 'SPEAK_END')).toBe('idle'); });
});

import { splitSentences } from '../src/services/speech/SpeechSynthesisService';
describe('splitSentences', () => {
  it('splits into sentence chunks and merges tiny ones', () => {
    expect(splitSentences('Nice answer! Where are you from? I live in Chennai.')).toEqual(['Nice answer! Where are you from?', 'I live in Chennai.']);
    expect(splitSentences('   ')).toEqual([]);
  });
});
