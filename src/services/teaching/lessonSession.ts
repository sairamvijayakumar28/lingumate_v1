import type { Lesson, LessonStep } from '../../data/lessons';

const norm = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/[.!?,]+/g, '').replace(/\s+/g, ' ').trim();
const wordsOf = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);

/** Speaking exercises: pass when at least 75% of the expected words were recognised. */
export function validateSpeech(expected: string, heard: string): boolean {
  const e = wordsOf(expected), h = new Set(wordsOf(heard));
  return e.length > 0 && e.filter((w) => h.has(w)).length / e.length >= 0.75;
}
export const validateAnswer = (step: LessonStep, input: string): boolean =>
  step.type === 'speak' ? validateSpeech(step.answers[0], input) : step.answers.some((a) => norm(a) === norm(input));

/** Deterministic shuffle (same order every render) that never returns the solved order. */
export function shuffleWords(words: string[], seed: string): string[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (let attempt = 0; attempt < 8; attempt++) {
    const a = [...words];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (words.length < 2 || a.join(' ') !== words.join(' ')) return a;
  }
  return [...words].reverse();
}

export class LessonSession {
  index: number; correct = 0; wrongStepIds: string[] = []; answeredCurrent = false;
  constructor(public lesson: Lesson, startIndex = 0, correct = 0) { this.index = Math.min(startIndex, lesson.steps.length); this.correct = correct; }
  getCurrentStep(): LessonStep | null { return this.lesson.steps[this.index] ?? null; }
  isFinished() { return this.index >= this.lesson.steps.length; }
  submitAnswer(input: string): { correct: boolean; explanation: string; expected: string } | null {
    const step = this.getCurrentStep();
    if (!step || this.answeredCurrent) return null;
    const ok = validateAnswer(step, input);
    this.answeredCurrent = true;
    if (ok) this.correct++; else this.wrongStepIds.push(step.id);
    return { correct: ok, explanation: step.explanation, expected: step.answers[0] };
  }
  next() { if (this.answeredCurrent) { this.index++; this.answeredCurrent = false; } }
  get score() { return this.lesson.steps.length ? Math.round((this.correct / this.lesson.steps.length) * 100) : 0; }
}
