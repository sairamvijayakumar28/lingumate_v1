import { ACHIEVEMENTS, calculateLevel, calculateStreak, evaluateAchievements, getDailyChallengeFor } from '../src/services/progress/progressMath';

describe('progress math', () => {
  it('streak counts consecutive days', () => {
    expect(calculateStreak(['2026-03-10', '2026-03-09', '2026-03-08'], '2026-03-10')).toBe(3);
    expect(calculateStreak(['2026-03-09', '2026-03-08'], '2026-03-10')).toBe(2); // today not done yet
    expect(calculateStreak(['2026-03-05'], '2026-03-10')).toBe(0);
    expect(calculateStreak(['2026-02-28', '2026-03-01'], '2026-03-01')).toBe(2);
  });
  it('levels grow with xp', () => { expect(calculateLevel(0)).toBe(1); expect(calculateLevel(50)).toBe(2); expect(calculateLevel(200)).toBe(3); });
  it('evaluates achievements', () => {
    expect(evaluateAchievements({ studentMessages: 1, savedWords: 0, grammarCorrect: 0, streak: 0, interviewDone: false })).toEqual(['first_conversation']);
    expect(evaluateAchievements({ studentMessages: 30, savedWords: 10, grammarCorrect: 5, streak: 7, interviewDone: true })).toHaveLength(ACHIEVEMENTS.length);
  });
  it('daily challenge is deterministic', () => { expect(getDailyChallengeFor('2026-05-05')).toEqual(getDailyChallengeFor('2026-05-05')); });
});
