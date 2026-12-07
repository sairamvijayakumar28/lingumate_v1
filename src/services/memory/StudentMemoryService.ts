import { z } from 'zod';
import { db } from '../../database/db';
import { LESSONS } from '../../data/lessons';
import { todayKey } from '../../utils/date';
import type { ConversationRecord, MessageRecord, MistakeRecord, Profile, VocabRecord } from '../../types';

export const ProfileInputSchema = z.object({
  nickname: z.string().trim().min(1, 'Please enter a nickname').max(30, 'Nickname is too long'),
  nativeLanguage: z.string().trim().min(1, 'Choose your native language'),
  level: z.enum(['beginner', 'elementary', 'intermediate', 'upper_intermediate', 'advanced']),
  goal: z.enum(['speaking', 'interviews', 'exams', 'work', 'general']),
  dailyTargetMinutes: z.number().int().min(5).max(120),
  preferredVoiceURI: z.string().nullable(),
});
export type ProfileInput = z.infer<typeof ProfileInputSchema>;

export class MemoryError extends Error {}
const wrap = async <T>(fn: () => Promise<T>): Promise<T> => {
  try { return await fn(); } catch (e) { throw new MemoryError(e instanceof Error ? e.message : 'Storage error'); }
};

const RULE_LABELS: Record<string, string> = {
  sva: 'Subject-verb agreement', past: 'Past tense', articles: 'Articles (a / an)', prepositions: 'Prepositions',
  word_order: 'Question word order', common: 'Common expressions', unknown: 'Other',
};
export const ruleLabel = (id: string) => RULE_LABELS[id] ?? id;

export const StudentMemoryService = {
  validateProfile(input: unknown) {
    const r = ProfileInputSchema.safeParse(input);
    return r.success ? { ok: true as const, data: r.data } : { ok: false as const, errors: r.error.flatten().fieldErrors };
  },
  createProfile: (input: ProfileInput) => wrap(async () => {
    const data = ProfileInputSchema.parse(input);
    const now = Date.now();
    const p: Profile = { id: 'me', targetLanguage: 'English', xp: 0, createdAt: now, updatedAt: now, ...data };
    await db.profiles.put(p);
    return p;
  }),
  getProfile: () => wrap(async () => (await db.profiles.get('me')) ?? null),
  updateProfile: (patch: Partial<Omit<Profile, 'id'>>) => wrap(async () => {
    await db.profiles.update('me', { ...patch, updatedAt: Date.now() });
    return (await db.profiles.get('me')) ?? null;
  }),

  startConversation: (scenarioId: string, mode: 'free' | 'ai') => wrap(() =>
    db.conversations.add({ scenarioId, mode, startedAt: Date.now(), studentMessages: 0 } as ConversationRecord)),
  saveSession: (id: number, patch: Partial<ConversationRecord>) => wrap(() => db.conversations.update(id, patch)),
  getSessions: (limit = 10) => wrap(() => db.conversations.orderBy('startedAt').reverse().limit(limit).toArray()),
  saveMessage: (m: Omit<MessageRecord, 'id' | 'createdAt'>) => wrap(() => db.messages.add({ ...m, createdAt: Date.now() })),

  saveMistake: (m: Omit<MistakeRecord, 'id' | 'createdAt'>) => wrap(() => db.mistakes.add({ ...m, createdAt: Date.now() })),
  getMistakes: (limit = 50) => wrap(() => db.mistakes.orderBy('createdAt').reverse().limit(limit).toArray()),
  calculateMistakeFrequency: () => wrap(async () => {
    const all = await db.mistakes.toArray();
    const freq: Record<string, number> = {};
    for (const m of all) freq[m.ruleId] = (freq[m.ruleId] ?? 0) + 1;
    return freq;
  }),
  identifyWeakAreas: (top = 3) => wrap(async () => {
    const all = await db.mistakes.toArray();
    const freq: Record<string, number> = {};
    for (const m of all) if (m.ruleId !== 'unknown') freq[m.ruleId] = (freq[m.ruleId] ?? 0) + 1;
    return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, top)
      .map(([ruleId, count]) => ({ ruleId, label: ruleLabel(ruleId), count }));
  }),

  saveVocabulary: (word: string) => wrap(async () => {
    const w = word.trim().toLowerCase();
    if (!w) return;
    if (await db.vocabulary.get(w)) return;
    const r: VocabRecord = { word: w, learned: false, addedAt: Date.now(), nextReview: Date.now(), box: 0 };
    await db.vocabulary.put(r);
  }),
  getVocabulary: () => wrap(() => db.vocabulary.toArray()),
  markWordLearned: (word: string, learned = true) => wrap(() => db.vocabulary.update(word.toLowerCase(), { learned })),
  reviewWord: (word: string, remembered: boolean) => wrap(async () => {
    const r = await db.vocabulary.get(word.toLowerCase());
    if (!r) return;
    const box = remembered ? Math.min(r.box + 1, 5) : 0;
    const days = [0, 1, 2, 4, 8, 16][box];
    await db.vocabulary.update(r.word, { box, nextReview: Date.now() + days * 86400000, learned: box >= 4 });
  }),

  updateProficiency: (level: Profile['level']) => StudentMemoryService.updateProfile({ level }),

  recommendLesson: () => wrap(async () => {
    const [weak, progress] = await Promise.all([StudentMemoryService.identifyWeakAreas(1), db.lessonProgress.toArray()]);
    const done = new Set(progress.filter((p) => p.completed).map((p) => p.lessonId));
    if (weak[0]) {
      const l = LESSONS.find((x) => x.tags.includes(weak[0].ruleId) && !done.has(x.id));
      if (l) return l;
    }
    return LESSONS.find((l) => !done.has(l.id)) ?? null;
  }),

  generateSummary: () => wrap(async () => {
    const [p, sessions, mistakes, vocab, done, today] = await Promise.all([
      db.profiles.get('me'), db.conversations.count(), db.mistakes.count(), db.vocabulary.count(),
      db.lessonProgress.filter((x) => x.completed).count(), db.dailyActivity.get(todayKey()),
    ]);
    return `${p?.nickname ?? 'Student'}: ${sessions} sessions, ${done} lessons done, ${vocab} saved words, ${mistakes} recorded mistakes, ${today?.xp ?? 0} XP today.`;
  }),

  exportProgress: () => wrap(async () => {
    const data: Record<string, unknown[]> = {};
    for (const t of db.tables) if (t.name !== 'lessons') data[t.name] = await t.toArray();
    return { app: 'linguamate-ai', version: 2, exportedAt: new Date().toISOString(), data };
  }),
  importProgress: (json: unknown) => wrap(async () => {
    const parsed = z.object({ app: z.literal('linguamate-ai'), version: z.number(), data: z.record(z.array(z.any())) }).parse(json);
    const known = new Set(db.tables.map((t) => t.name));
    await db.transaction('rw', db.tables, async () => {
      for (const [name, rows] of Object.entries(parsed.data)) {
        if (known.has(name) && name !== 'lessons') await db.table(name).bulkPut(rows);
      }
    });
  }),
  deleteAllData: () => wrap(async () => { await Promise.all(db.tables.map((t) => t.clear())); }),
};
