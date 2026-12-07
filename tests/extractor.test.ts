import { ReplyExtractor } from '../src/services/ai/ReplyExtractor';
import { parseTeacherResponse } from '../src/services/ai/schema';
import { personaFor, PERSONAS } from '../src/data/personas';
import { SCENARIOS } from '../src/data/scenarios';

const run = (full: string, step = 3) => {
  const out: string[] = [];
  const ex = new ReplyExtractor((s) => out.push(s));
  for (let i = 0; i < full.length; i += step) ex.push(full.slice(i, i + step));
  ex.finish();
  return out;
};
describe('ReplyExtractor', () => {
  const json = '{"teacher_message":"Nice! I love Chennai. What do you like most about it?","corrected_sentence":null,"suggested_replies":["The beach."]}';
  it('emits sentences as they complete, whatever the chunk size', () => {
    for (const step of [1, 3, 7, 1000]) expect(run(json, step)).toEqual(['Nice!', 'I love Chennai.', 'What do you like most about it?']);
  });
  it('handles code fences and escapes', () => {
    expect(run('```json\n' + '{"teacher_message":"He said \\"hi\\". Okay?"}' + '\n```')).toEqual(['He said "hi".', 'Okay?']);
  });
  it('falls back to plain text', () => { expect(run('Sorry, plain text here. Okay?')).toEqual(['Sorry, plain text here. Okay?']); });
  it('flushes an unfinished message at the end', () => {
    const out: string[] = []; const ex = new ReplyExtractor((s) => out.push(s));
    ex.push('{"teacher_message":"Hello there. How are'); expect(out).toEqual(['Hello there.']); ex.finish(); expect(out).toEqual(['Hello there.', 'How are']);
  });
});
describe('structured reply', () => {
  it('keeps suggested replies as suggestions', () => {
    const t = parseTeacherResponse(JSON.stringify({ teacher_message: 'Hi! How are you?', suggested_replies: ['I am fine.', ' ', 'Good, thanks.', 'a', 'b'] })).turn;
    expect(t.suggestions).toEqual(['I am fine.', 'Good, thanks.', 'a']);
  });
  it('every scenario has a persona', () => { for (const s of SCENARIOS) expect(PERSONAS[s.id]).toBeTruthy(); expect(personaFor('nope').name).toBeTruthy(); });
});

import { looseParse } from '../src/services/ai/looseParse';
describe('non-JSON model replies', () => {
  const messy = "Hi there! It was nice talking with you. (In our conversation, I noticed you might practise past tense.) original_sentence: Ok bye teacher_message: Alright, bye for now! Take care and have a great day! explanation: I adjusted the sentence and emphasized practice";
  it('uses only the teacher_message part', () => {
    expect(looseParse(messy).teacher_message).toBe('Alright, bye for now! Take care and have a great day!');
    expect(parseTeacherResponse(messy).turn.teacher_message).not.toContain('original_sentence');
    expect(parseTeacherResponse(messy).turn.original_sentence).toBe('Ok bye');
  });
  it('speaks only the reply part when streaming plain text', () => {
    const out: string[] = []; const ex = new ReplyExtractor((s) => out.push(s));
    ex.push(messy.slice(0, 60)); ex.push(messy.slice(60)); ex.finish();
    expect(out.join(' ')).toBe('Alright, bye for now! Take care and have a great day!');
  });
  it('without any keys the whole text is the reply', () => { expect(looseParse('Just a plain sentence.').teacher_message).toBe('Just a plain sentence.'); });
});
