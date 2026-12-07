import { analyzeSentence, detectNegation, detectQuestion, detectTense, tokenizeSentence } from '../src/services/teaching/SentenceAnalyzer';

describe('SentenceAnalyzer', () => {
  it('tokenizes', () => { expect(tokenizeSentence("She didn't go.")).toEqual(['She', "didn't", 'go', '.']); });
  it('detects tense', () => {
    expect(detectTense('I went home yesterday')).toBe('past');
    expect(detectTense('I will go home')).toBe('future');
    expect(detectTense('I like tea')).toBe('present');
    expect(detectTense('')).toBe('unknown');
  });
  it('detects questions and negation', () => {
    expect(detectQuestion('Where do you live')).toBe(true);
    expect(detectQuestion('I live here.')).toBe(false);
    expect(detectNegation("I don't know")).toBe(true);
  });
  it('flags agreement, article and preposition issues', () => {
    expect(analyzeSentence('He go to school').agreementIssues.length).toBeGreaterThan(0);
    expect(analyzeSentence('I saw a elephant').articleIssues.length).toBeGreaterThan(0);
    expect(analyzeSentence('We discussed about it').prepositionIssues.length).toBeGreaterThan(0);
  });
});
