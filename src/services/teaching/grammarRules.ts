import type { MistakeCategory } from '../../types';
import { BASE_RE, BY_BASE, BY_PAST, BY_THIRD, PAST_RE, THIRD_RE } from './verbs';

export interface GrammarRule {
  id: string; ruleId: string; category: MistakeCategory; confidence: number;
  explanation: string; example: string;
  apply: (sentence: string) => string;
}

/** Keep the capital letter of the original word when replacing. */
const matchCase = (orig: string, repl: string) => (orig[0] && orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase() ? repl[0].toUpperCase() + repl.slice(1) : repl);

const PAST_MARKER = /\b(yesterday|last\s+(night|week|month|year|summer|sunday|monday|tuesday|wednesday|thursday|friday|saturday)|(\d+|a|an|two|three|four|five|six|several)\s+(days?|weeks?|months?|years?|hours?)\s+ago)\b/i;
const FUTURE_OR_HABIT = /\b(will|going to|tomorrow|every|usually|always|often)\b/i;
const CONSONANT_SOUND_VOWEL = new Set(['university', 'uniform', 'unit', 'union', 'useful', 'user', 'usual', 'one', 'once', 'european', 'unique', 'utility', 'unicorn']);
const SILENT_H = new Set(['hour', 'honest', 'honor', 'honour', 'heir']);

export const GRAMMAR_RULES: GrammarRule[] = [
  { id: 'i_capital', ruleId: 'common', category: 'grammar', confidence: 0.98,
    explanation: 'The word "I" is always a capital letter.', example: 'I like English.',
    apply: (s) => s.replace(/(^|\s)i(?=\s|'|,|\.|!|\?|$)/g, '$1I') },
  { id: 'myself_intro', ruleId: 'common', category: 'sentence_structure', confidence: 0.9,
    explanation: 'In English we introduce ourselves with "My name is ..." (not "Myself ...").', example: 'My name is Ravi.',
    apply: (s) => s.replace(/^myself\s+([A-Za-z]+)/i, 'My name is $1') },
  { id: 'have_years', ruleId: 'common', category: 'grammar', confidence: 0.9,
    explanation: 'We use "be" (not "have") to talk about age.', example: 'I am 20 years old.',
    apply: (s) => s.replace(/\bI have (\d+) years?( old)?/i, 'I am $1 years old') },
  { id: 'good_name', ruleId: 'common', category: 'vocabulary', confidence: 0.85,
    explanation: '"What is your name?" is the natural question. "Good name" is not needed.', example: 'What is your name?',
    apply: (s) => s.replace(/\bwhat is your good name\b/i, (m) => matchCase(m, 'what is your name')) },
  { id: 'sva_third_base', ruleId: 'sva', category: 'grammar', confidence: 0.9,
    explanation: 'With he, she and it, the present-tense verb takes -s or -es.', example: 'She goes to college.',
    apply: (s) => s.replace(new RegExp(`(^|\\b(?:and|but|because|when|if|that|so)\\s+)(he|she|it)\\s+(${BASE_RE})\\b`, 'gi'),
      (_m, pre: string, subj: string, verb: string) => `${pre}${subj} ${BY_BASE.get(verb.toLowerCase())!.third}`)
      .replace(new RegExp(`\\b(he|she)\\s+(${BASE_RE})\\b`, 'gi'), (m, subj: string, verb: string) =>
        `${subj} ${BY_BASE.get(verb.toLowerCase())!.third}` || m) },
  { id: 'sva_plural_third', ruleId: 'sva', category: 'grammar', confidence: 0.9,
    explanation: 'With I, you, we and they, the verb has no -s.', example: 'They play football.',
    apply: (s) => s.replace(new RegExp(`\\b(I|you|we|they)\\s+(${THIRD_RE})\\b`, 'gi'),
      (_m, subj: string, verb: string) => `${subj} ${BY_THIRD.get(verb.toLowerCase())!.base}`) },
  { id: 'be_agreement', ruleId: 'sva', category: 'grammar', confidence: 0.92,
    explanation: 'Use the correct form of "be": I am, he/she/it is, we/you/they are (was/were in the past).', example: 'He is my friend.',
    apply: (s) => s
      .replace(/\b(he|she|it)\s+are\b/gi, '$1 is')
      .replace(/\bI\s+(is|are)\b/g, 'I am')
      .replace(/\b(they|we|you)\s+is\b/gi, '$1 are')
      .replace(/\b(they|we|you)\s+was\b/gi, '$1 were') },
  { id: 'dont_doesnt', ruleId: 'sva', category: 'grammar', confidence: 0.93,
    explanation: 'Use doesn\'t with he/she/it and don\'t with I/you/we/they.', example: 'He doesn\'t like tea.',
    apply: (s) => s.replace(/\b(he|she|it)\s+don't\b/gi, '$1 doesn\'t').replace(/\b(I|you|we|they)\s+doesn't\b/gi, '$1 don\'t') },
  { id: 'aux_then_base', ruleId: 'sva', category: 'grammar', confidence: 0.85,
    explanation: 'After do/does/did and modal verbs, use the base verb (no -s, no past form).', example: 'She doesn\'t know.',
    apply: (s) => s
      .replace(new RegExp(`\\b(doesn't|does not|don't|do not|can|will|should)\\s+(${THIRD_RE})\\b`, 'gi'),
        (_m, aux: string, v: string) => `${aux} ${BY_THIRD.get(v.toLowerCase())!.base}`)
      .replace(new RegExp(`\\b(did|didn't|did not)\\s+(${PAST_RE})\\b`, 'gi'),
        (_m, aux: string, v: string) => `${aux} ${BY_PAST.get(v.toLowerCase())!.base}`) },
  { id: 'past_marker', ruleId: 'past', category: 'grammar', confidence: 0.82,
    explanation: 'When the action finished in the past (yesterday, last week, ago), use the past form of the verb.', example: 'I went home yesterday.',
    apply: (s) => (!PAST_MARKER.test(s) || FUTURE_OR_HABIT.test(s)) ? s
      : s.replace(new RegExp(`\\b(I|you|we|they|he|she|it)\\s+(${BASE_RE}|${THIRD_RE})\\b`, 'gi'),
        (_m, subj: string, verb: string) => {
          const v = verb.toLowerCase();
          const f = BY_BASE.get(v) ?? BY_THIRD.get(v)!;
          return `${subj} ${f.past}`;
        }) },
  { id: 'articles_an_a', ruleId: 'articles', category: 'grammar', confidence: 0.88,
    explanation: 'Use "an" before a vowel sound and "a" before a consonant sound.', example: 'an apple, a book, a university, an hour.',
    apply: (s) => s.replace(/\b(a|an)\s+([a-z]+)\b/gi, (m, art: string, word: string) => {
      if (word.length > 1 && word === word.toUpperCase()) return m; // acronym such as MBA
      const w = word.toLowerCase();
      const vowelStart = /^[aeiou]/.test(w);
      const needsAn = SILENT_H.has(w) || (vowelStart && !CONSONANT_SOUND_VOWEL.has(w));
      const want = needsAn ? 'an' : 'a';
      return art.toLowerCase() === want ? m : `${matchCase(art, want)} ${word}`;
    }) },
  { id: 'prep_fixes', ruleId: 'prepositions', category: 'grammar', confidence: 0.86,
    explanation: 'Some verbs and adjectives take no preposition or a fixed one (discuss something, interested in, married to, listen to).', example: 'We discussed the plan.',
    apply: (s) => s
      .replace(/\b(discuss(?:ed|es|ing)?)\s+about\b/gi, '$1')
      .replace(/\b(reach(?:ed|es|ing)?)\s+to\b/gi, '$1')
      .replace(/\binterested\s+(on|at|about)\b/gi, 'interested in')
      .replace(/\bmarried\s+with\b/gi, 'married to')
      .replace(/\bdepend(s|ed)?\s+of\b/gi, 'depend$1 on')
      .replace(/\blisten(s|ed|ing)?\s+(music|songs?|radio)\b/gi, 'listen$1 to $2')
      .replace(/\bangry\s+on\b/gi, 'angry with')
      .replace(/\bexplain(s|ed)?\s+me\b/gi, 'explain$1 to me')
      .replace(/\bI am agree\b/gi, 'I agree') },
  { id: 'comparative', ruleId: 'common', category: 'grammar', confidence: 0.9,
    explanation: 'Do not use "more" with a word that already ends in -er.', example: 'This is better.',
    apply: (s) => s.replace(/\bmore\s+(better|easier|faster|bigger|smaller|cheaper)\b/gi, '$1') },
  { id: 'wh_aux_swap', ruleId: 'word_order', category: 'sentence_structure', confidence: 0.8,
    explanation: 'In questions, the helping verb comes before the subject: What are you doing?', example: 'Where are you going?',
    apply: (s) => s.replace(/^(what|where|when|why|how|who)\s+(you|he|she|they|we|I)\s+(are|is|am|can|will|do|does|did)\b/i,
      (_m, wh: string, subj: string, aux: string) => `${wh} ${aux} ${subj}`) },
  { id: 'wh_do_insert', ruleId: 'word_order', category: 'sentence_structure', confidence: 0.75,
    explanation: 'Questions about habits need do/does: Where do you live?', example: 'Where do you live?',
    apply: (s) => s.replace(new RegExp(`^(what|where|when|why|how)\\s+(you|they|we|I|he|she)\\s+(${BASE_RE})\\b`, 'i'),
      (_m, wh: string, subj: string, verb: string) => `${wh} ${/^(he|she)$/i.test(subj) ? 'does' : 'do'} ${subj} ${verb}`) },
];
