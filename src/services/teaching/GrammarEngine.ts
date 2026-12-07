import { GRAMMAR_BANK, type GrammarQuestion } from '../../data/grammarBank';
import { GRAMMAR_RULES, type GrammarRule } from './grammarRules';
import { BASE_RE, BY_PAST, BY_THIRD, PAST_RE, THIRD_RE } from './verbs';
import type { MistakeCategory } from '../../types';

export interface GrammarIssue { id: string; ruleId: string; category: MistakeCategory; explanation: string; example: string; confidence: number }
export interface GrammarResult {
  original: string; corrected: string; issues: GrammarIssue[]; isCorrect: boolean; confidence: number; note: string;
}

export const normalizeSpaces = (s: string) => s.replace(/\s+/g, ' ').trim();
const toIssue = (r: GrammarRule): GrammarIssue =>
  ({ id: r.id, ruleId: r.ruleId, category: r.category, explanation: r.explanation, example: r.example, confidence: r.confidence });

function applyRules(sentence: string, rules: GrammarRule[]): { text: string; issues: GrammarIssue[] } {
  let text = normalizeSpaces(sentence);
  const issues: GrammarIssue[] = [];
  for (const r of rules) {
    const next = r.apply(text);
    if (next !== text) { issues.push(toIssue(r)); text = next; }
  }
  return { text, issues };
}
const byRuleId = (id: string) => GRAMMAR_RULES.filter((r) => r.ruleId === id);

/** Curated pattern rules only. This is NOT full language understanding and can miss or mis-flag sentences. */
export function checkGrammar(sentence: string): GrammarResult {
  const original = normalizeSpaces(sentence);
  if (original.split(' ').filter(Boolean).length < 2) {
    return { original, corrected: original, issues: [], isCorrect: true, confidence: 0.3, note: 'Too short for my rules to check.' };
  }
  const { text, issues } = applyRules(original, GRAMMAR_RULES);
  if (!issues.length) {
    return { original, corrected: original, issues, isCorrect: true, confidence: 0.6,
      note: 'I found no mistakes with my built-in rules, but I cannot check everything.' };
  }
  const base = Math.min(...issues.map((i) => i.confidence));
  const confidence = Number((issues.length > 2 ? base * 0.9 : base).toFixed(2));
  return { original, corrected: text, issues, isCorrect: false, confidence,
    note: confidence < 0.8 ? 'This suggestion may not be correct, so please double-check it.' : 'Suggested correction from my built-in grammar rules.' };
}

export const correctPastTense = (s: string) => applyRules(s, GRAMMAR_RULES.filter((r) => r.id === 'past_marker' || r.id === 'aux_then_base')).text;
export const correctPresentTense = (s: string) => applyRules(s, GRAMMAR_RULES.filter((r) => ['sva_third_base', 'sva_plural_third', 'aux_then_base'].includes(r.id))).text;
export const correctFutureTense = (s: string) =>
  normalizeSpaces(s).replace(new RegExp(`\\bwill\\s+(${THIRD_RE}|${PAST_RE})\\b`, 'gi'),
    (_m, v: string) => `will ${(BY_THIRD.get(v.toLowerCase()) ?? BY_PAST.get(v.toLowerCase()))!.base}`);
export const correctSubjectVerbAgreement = (s: string) => applyRules(s, byRuleId('sva')).text;
export const correctArticles = (s: string) => applyRules(s, byRuleId('articles')).text;
export const correctPrepositions = (s: string) => applyRules(s, byRuleId('prepositions')).text;
export const correctWordOrder = (s: string) => applyRules(s, byRuleId('word_order')).text;
export const explainError = (issue: GrammarIssue) => `${issue.explanation} Example: ${issue.example}`;
export const generateExample = (ruleId: string): string => GRAMMAR_RULES.find((r) => r.ruleId === ruleId)?.example ?? 'I practise English every day.';

export function generatePracticeQuestion(ruleId?: string, rng: () => number = Math.random): GrammarQuestion {
  const pool = ruleId ? GRAMMAR_BANK.filter((q) => q.ruleId === ruleId) : GRAMMAR_BANK;
  const list = pool.length ? pool : GRAMMAR_BANK;
  return list[Math.floor(rng() * list.length)];
}
export const sameSentence = (a: string, b: string) => {
  const n = (x: string) => normalizeSpaces(x).toLowerCase().replace(/[.!?]+$/g, '').replace(/[’]/g, "'");
  return n(a) === n(b);
};
export const _internals = { BASE_RE };
