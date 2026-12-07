import { db } from '../../database/db';
import { StudentMemoryService } from '../memory/StudentMemoryService';
import { todayKey } from '../../utils/date';
import {
  ACHIEVEMENTS, calculateLevel, calculateStreak, evaluateAchievements, getDailyChallengeFor, type AchievementDef,
} from './progressMath';
import { addDays } from '../../utils/date';

const bump = async (field: 'xp' | 'messages' | 'lessons', n: number) => {
  const key = todayKey();
  const row = (await db.dailyActivity.get(key)) ?? { date: key, xp: 0, messages: 0, lessons: 0 };
  row[field] += n;
  await db.dailyActivity.put(row);
};

export const GamificationService = {
  calculateLevel,
  async awardXP(amount: number): Promise<{ xp: number; level: number; leveledUp: boolean }> {
    const p = await db.profiles.get('me');
    if (!p || amount <= 0) return { xp: p?.xp ?? 0, level: calculateLevel(p?.xp ?? 0), leveledUp: false };
    const before = calculateLevel(p.xp);
    const xp = p.xp + amount;
    await db.profiles.update('me', { xp, updatedAt: Date.now() });
    await bump('xp', amount);
    const level = calculateLevel(xp);
    return { xp, level, leveledUp: level > before };
  },
  recordMessage: () => bump('messages', 1),
  recordLessonDone: () => bump('lessons', 1),
  async getStreak(): Promise<number> {
    const rows = await db.dailyActivity.toArray();
    const active = rows.filter((r) => r.xp > 0 || r.messages > 0 || r.lessons > 0).map((r) => r.date);
    return calculateStreak(active, todayKey());
  },
  updateStreak: () => GamificationService.getStreak(),
  async getAchievements(): Promise<(AchievementDef & { unlockedAt: number | null })[]> {
    const rows = await db.achievements.toArray();
    const map = new Map(rows.map((r) => [r.id, r.unlockedAt]));
    return ACHIEVEMENTS.map((a) => ({ ...a, unlockedAt: map.get(a.id) ?? null }));
  },
  /** Idempotent: returns true only the first time. */
  async unlockAchievement(id: string): Promise<boolean> {
    if (!ACHIEVEMENTS.some((a) => a.id === id)) return false;
    return db.transaction('rw', db.achievements, db.profiles, db.dailyActivity, async () => {
      if (await db.achievements.get(id)) return false;
      await db.achievements.put({ id, unlockedAt: Date.now() });
      return true;
    }).then(async (isNew) => { if (isNew) await GamificationService.awardXP(50); return isNew; });
  },
  /** Checks stats and unlocks any newly earned achievements; returns their titles. */
  async checkAchievements(extra: { interviewDone?: boolean; grammarCorrectDelta?: number } = {}): Promise<string[]> {
    if (extra.interviewDone) await db.settings.put({ key: 'interviewDone', value: true });
    if (extra.grammarCorrectDelta) {
      const cur = ((await db.settings.get('grammarCorrect'))?.value as number) ?? 0;
      await db.settings.put({ key: 'grammarCorrect', value: cur + extra.grammarCorrectDelta });
    }
    const [days, vocab, gc, iv, streak] = await Promise.all([
      db.dailyActivity.toArray(), StudentMemoryService.getVocabulary(), db.settings.get('grammarCorrect'),
      db.settings.get('interviewDone'), GamificationService.getStreak(),
    ]);
    const ids = evaluateAchievements({
      studentMessages: days.reduce((a, d) => a + d.messages, 0), savedWords: vocab.length,
      grammarCorrect: (gc?.value as number) ?? 0, streak, interviewDone: Boolean(iv?.value),
    });
    const unlocked: string[] = [];
    for (const id of ids) if (await GamificationService.unlockAchievement(id)) unlocked.push(ACHIEVEMENTS.find((a) => a.id === id)!.title);
    await GamificationService.checkDailyChallenge();
    return unlocked;
  },
  /** Progress is measured from real activity; it cannot be marked done manually. */
  async getDailyChallenge() {
    const c = getDailyChallengeFor(todayKey());
    const row = await db.dailyActivity.get(todayKey());
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const words = await db.vocabulary.filter((v) => v.addedAt >= start.getTime()).count();
    const progress = c.metric === 'words' ? words : (row?.[c.metric] ?? 0);
    const done = Boolean((await db.settings.get(`challenge:${c.id}`))?.value);
    return { ...c, progress: Math.min(progress, c.goal), done };
  },
  async checkDailyChallenge(): Promise<boolean> {
    const c = await GamificationService.getDailyChallenge();
    if (c.done || c.progress < c.goal) return false;
    await db.settings.put({ key: `challenge:${c.id}`, value: true });
    await GamificationService.awardXP(c.xp);
    return true;
  },
  async calculateWeeklyProgress(): Promise<{ date: string; xp: number }[]> {
    const today = todayKey();
    const rows = new Map((await db.dailyActivity.toArray()).map((r) => [r.date, r.xp]));
    return Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i - 6); return { date: d, xp: rows.get(d) ?? 0 }; });
  },
};
