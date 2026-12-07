import { VOCABULARY, type VocabEntry } from '../../data/vocabulary';
import { StudentMemoryService } from '../memory/StudentMemoryService';
import { todayKey } from '../../utils/date';

export const searchWord = (q: string): VocabEntry[] => {
  const s = q.trim().toLowerCase();
  return s ? VOCABULARY.filter((v) => v.word.includes(s) || v.synonyms.some((x) => x.includes(s))) : [];
};
const find = (w: string) => VOCABULARY.find((v) => v.word === w.trim().toLowerCase());
export const getMeaning = (w: string) => find(w)?.meaning ?? null;
export const getExample = (w: string) => find(w)?.example ?? null;
export const getSynonyms = (w: string) => find(w)?.synonyms ?? [];
export const getAntonyms = (w: string) => find(w)?.antonyms ?? [];
export const saveWord = (w: string) => StudentMemoryService.saveVocabulary(w);
export const markLearned = (w: string, learned = true) => StudentMemoryService.markWordLearned(w, learned);

/** Same 5 words for everyone on a given day. */
export function getDailyWords(date: string = todayKey(), count = 5): VocabEntry[] {
  const seed = date.split('-').reduce((a, p) => a * 31 + Number(p), 7);
  return Array.from({ length: count }, (_, i) => VOCABULARY[(seed + i * 7) % VOCABULARY.length]);
}
export async function reviewWords(): Promise<VocabEntry[]> {
  const now = Date.now();
  const due = (await StudentMemoryService.getVocabulary()).filter((r) => !r.learned && r.nextReview <= now);
  return due.map((r) => find(r.word)).filter((x): x is VocabEntry => Boolean(x));
}
export async function calculateVocabularyProgress() {
  const all = await StudentMemoryService.getVocabulary();
  const learned = all.filter((r) => r.learned).length;
  return { saved: all.length, learned, percent: all.length ? Math.round((learned / all.length) * 100) : 0 };
}
