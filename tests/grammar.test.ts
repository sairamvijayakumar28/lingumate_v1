import { checkGrammar, correctFutureTense, generatePracticeQuestion, sameSentence } from '../src/services/teaching/GrammarEngine';
import { GRAMMAR_BANK } from '../src/data/grammarBank';

describe('GrammarEngine', () => {
  it.each(GRAMMAR_BANK.map((q) => [q.wrong, q.correct]))('corrects "%s"', (wrong, correct) => {
    expect(checkGrammar(wrong).corrected).toBe(correct);
  });
  it.each([
    ['I have 20 years.', 'I am 20 years old.'], ['i like english.', 'I like english.'], ['Myself Priya.', 'My name is Priya.'],
  ])('common pattern %s', (a, b) => { expect(checkGrammar(a).corrected).toBe(b); });
  it.each([
    'I like to learn English.', 'Let it go.', 'She goes to school.', 'I am going to the market tomorrow.', 'He is an MBA student.',
    'Make it work.', 'I went to the park yesterday.', 'We are happy.', 'It is a university.', 'What are you doing?', 'She will go home.',
  ])('does not flag valid sentence "%s"', (s) => { expect(checkGrammar(s).isCorrect).toBe(true); });
  it('reports lower confidence when nothing is found', () => { expect(checkGrammar('We are happy.').confidence).toBeLessThan(0.8); });
  it('future tense helper', () => { expect(correctFutureTense('I will went home')).toBe('I will go home'); });
  it('practice questions come from the bank', () => { expect(GRAMMAR_BANK).toContainEqual(generatePracticeQuestion('sva', () => 0)); });
  it('compares sentences loosely', () => { expect(sameSentence('She goes to school ', 'she goes to school.')).toBe(true); });
});
