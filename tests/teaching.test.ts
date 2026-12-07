import { startConversation, validateAnswer, calculateProgress, finishConversation } from '../src/services/teaching/ConversationEngine';
import { respond } from '../src/services/teaching/RuleBasedTeachingEngine';
import { LessonSession, validateAnswer, shuffleWords, validateSpeech } from '../src/services/teaching/lessonSession';
import { LESSONS } from '../src/data/lessons';
import { SCENARIOS } from '../src/data/scenarios';
import { getDailyWords, searchWord, getSynonyms } from '../src/services/teaching/VocabularyEngine';

describe('conversation + rule engine', () => {
  it('walks through a scenario and corrects mistakes', () => {
    let { state } = startConversation('self_intro');
    let r = respond('I am from Chennai.', state); state = r.state;
    expect(r.turn.source).toBe('rule'); expect(r.turn.corrected_sentence).toBeNull();
    r = respond('I likes cricket.', state); state = r.state;
    expect(r.turn.corrected_sentence).toBe('I like cricket.');
    expect(calculateProgress(state)).toBeCloseTo(0.5);
    expect(finishConversation(state).completed).toBe(false);
  });
  it('rejects empty answers', () => { expect(validateAnswer('   ').valid).toBe(false); });
  it('every scenario has the required fields', () => {
    expect(SCENARIOS).toHaveLength(13);
    for (const s of SCENARIOS) { expect(s.questions.length).toBeGreaterThan(2); expect(s.objective).toBeTruthy(); }
  });
});
describe('lessons', () => {
  it('scores answers', () => {
    const s = new LessonSession(LESSONS.find((l) => l.id === 'present-simple')!);
    expect(s.submitAnswer('goes')?.correct).toBe(true); s.next();
    expect(s.submitAnswer('have')?.correct).toBe(false);
    expect(s.score).toBe(20);
  });
  it('every multiple-choice answer is one of the options', () => {
    for (const l of LESSONS) for (const st of l.steps) if (st.type === 'mcq') expect(st.options!.map((o) => o.toLowerCase())).toContain(st.answers[0].toLowerCase());
  });
  it('has plenty of well-formed lessons', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(30);
    const ids = new Set<string>();
    for (const l of LESSONS) {
      expect(ids.has(l.id)).toBe(false); ids.add(l.id);
      expect(l.steps.length).toBeGreaterThanOrEqual(5);
      expect(new Set(l.steps.map((s) => s.id)).size).toBe(l.steps.length);
      for (const st of l.steps) expect(validateAnswer(st, st.type === 'order' ? st.words!.join(' ') : st.answers[0])).toBe(true);
    }
  });
  it('word-order shuffles are stable and never pre-solved', () => {
    const w = ['I', 'am', 'from', 'Chennai'];
    expect(shuffleWords(w, 'a')).toEqual(shuffleWords(w, 'a'));
    expect(shuffleWords(w, 'a').join(' ')).not.toBe(w.join(' '));
  });
  it('speaking exercises accept small recognition errors', () => {
    expect(validateSpeech('Good morning, how are you?', 'good morning how are you')).toBe(true);
    expect(validateSpeech('Good morning, how are you?', 'good evening')).toBe(false);
  });
});
describe('vocabulary', () => {
  it('daily words are stable per date', () => { expect(getDailyWords('2026-01-01')).toEqual(getDailyWords('2026-01-01')); expect(getDailyWords('2026-01-01')).toHaveLength(5); });
  it('searches', () => { expect(searchWord('hap')[0].word).toBe('happy'); expect(getSynonyms('happy')).toContain('glad'); });
});
