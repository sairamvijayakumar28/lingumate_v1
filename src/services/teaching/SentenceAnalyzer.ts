import { checkGrammar, normalizeSpaces, type GrammarIssue } from './GrammarEngine';
import { PAST_RE } from './verbs';

export type Tense = 'past' | 'present' | 'future' | 'unknown';
export interface SentenceAnalysis {
  normalized: string; tokens: string[]; tense: Tense; isQuestion: boolean; isNegation: boolean;
  agreementIssues: GrammarIssue[]; articleIssues: GrammarIssue[]; prepositionIssues: GrammarIssue[]; confidence: number;
}

export const normalizeSentence = (s: string) => normalizeSpaces(s);
export const tokenizeSentence = (s: string): string[] => normalizeSentence(s).match(/[A-Za-z]+(?:'[A-Za-z]+)?|\d+|[.,!?]/g) ?? [];

export function detectTense(sentence: string): Tense {
  const t = tokenizeSentence(sentence).map((x) => x.toLowerCase());
  if (!t.some((x) => /[a-z]/.test(x))) return 'unknown';
  const text = t.join(' ');
  if (/\b(will|shall|going to)\b/.test(text) || t.some((x) => x.endsWith("'ll"))) return 'future';
  if (/\b(was|were|did|had|yesterday|ago|last)\b/.test(text) || new RegExp(`\\b(${PAST_RE})\\b`).test(text) || t.some((x) => /[a-z]{3,}ed$/.test(x))) return 'past';
  return 'present';
}
export function detectQuestion(sentence: string): boolean {
  const s = normalizeSentence(sentence).toLowerCase();
  return s.endsWith('?') || /^(what|where|when|why|how|who|which|do|does|did|is|are|am|can|could|will|would|should)\b/.test(s);
}
export const detectNegation = (sentence: string): boolean =>
  tokenizeSentence(sentence).some((x) => /^(not|never|no|nobody|nothing)$/i.test(x) || /n't$/i.test(x));

const issuesFor = (sentence: string, ruleId: string) => checkGrammar(sentence).issues.filter((i) => i.ruleId === ruleId);
export const detectSubjectVerbAgreement = (s: string) => issuesFor(s, 'sva');
export const detectArticleErrors = (s: string) => issuesFor(s, 'articles');
export const detectPrepositionErrors = (s: string) => issuesFor(s, 'prepositions');

export function calculateConfidence(tokens: string[]): number {
  const words = tokens.filter((t) => /[A-Za-z0-9]/.test(t)).length;
  if (words < 3) return 0.4;
  return Number(Math.min(0.9, 0.5 + words * 0.04).toFixed(2));
}

export function analyzeSentence(sentence: string): SentenceAnalysis {
  const normalized = normalizeSentence(sentence);
  const tokens = tokenizeSentence(normalized);
  return {
    normalized, tokens, tense: detectTense(normalized), isQuestion: detectQuestion(normalized), isNegation: detectNegation(normalized),
    agreementIssues: detectSubjectVerbAgreement(normalized), articleIssues: detectArticleErrors(normalized),
    prepositionIssues: detectPrepositionErrors(normalized), confidence: calculateConfidence(tokens),
  };
}
