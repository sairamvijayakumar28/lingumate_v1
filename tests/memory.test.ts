import { StudentMemoryService } from '../src/services/memory/StudentMemoryService';
import { GamificationService } from '../src/services/progress/GamificationService';
import { LessonEngine } from '../src/services/teaching/LessonEngine';
import { db } from '../src/database/db';

const input = { nickname: 'Ravi', nativeLanguage: 'Tamil', level: 'beginner' as const, goal: 'speaking' as const, dailyTargetMinutes: 10, preferredVoiceURI: null };
beforeEach(async () => { await StudentMemoryService.deleteAllData(); });

describe('StudentMemoryService', () => {
  it('validates and persists a profile', async () => {
    expect(StudentMemoryService.validateProfile({ ...input, nickname: '' }).ok).toBe(false);
    await StudentMemoryService.createProfile(input);
    expect((await StudentMemoryService.getProfile())?.nickname).toBe('Ravi');
  });
  it('finds weak areas from mistakes', async () => {
    const m = { category: 'grammar' as const, original: 'a', corrected: 'b', explanation: '', source: 'rule' as const };
    await StudentMemoryService.saveMistake({ ...m, ruleId: 'articles' }); await StudentMemoryService.saveMistake({ ...m, ruleId: 'articles' }); await StudentMemoryService.saveMistake({ ...m, ruleId: 'sva' });
    const weak = await StudentMemoryService.identifyWeakAreas();
    expect(weak[0]).toMatchObject({ ruleId: 'articles', count: 2 });
    expect((await StudentMemoryService.recommendLesson())?.id).toBe('articles');
  });
  it('saves vocabulary once and tracks review', async () => {
    await StudentMemoryService.saveVocabulary('Happy'); await StudentMemoryService.saveVocabulary('happy');
    expect(await StudentMemoryService.getVocabulary()).toHaveLength(1);
    await StudentMemoryService.markWordLearned('happy');
    expect((await StudentMemoryService.getVocabulary())[0].learned).toBe(true);
  });
  it('exports without secrets and imports back', async () => {
    await StudentMemoryService.createProfile(input);
    const exp = await StudentMemoryService.exportProgress();
    expect(JSON.stringify(exp).toLowerCase()).not.toContain('apikey');
    await StudentMemoryService.deleteAllData(); expect(await StudentMemoryService.getProfile()).toBeNull();
    await StudentMemoryService.importProgress(exp); expect((await StudentMemoryService.getProfile())?.nickname).toBe('Ravi');
    await expect(StudentMemoryService.importProgress({ nope: true })).rejects.toThrow();
  });
  it('deleteAllData clears everything', async () => {
    await StudentMemoryService.createProfile(input); await StudentMemoryService.saveVocabulary('big');
    await StudentMemoryService.deleteAllData();
    expect(await db.vocabulary.count()).toBe(0); expect(await db.profiles.count()).toBe(0);
  });
});
describe('GamificationService', () => {
  beforeEach(async () => { await StudentMemoryService.createProfile(input); });
  it('awards XP, levels up and tracks streak', async () => {
    const r = await GamificationService.awardXP(60);
    expect(r).toMatchObject({ xp: 60, level: 2, leveledUp: true });
    expect(await GamificationService.getStreak()).toBe(1);
  });
  it('never duplicates an achievement reward', async () => {
    expect(await GamificationService.unlockAchievement('first_conversation')).toBe(true);
    expect(await GamificationService.unlockAchievement('first_conversation')).toBe(false);
    expect((await StudentMemoryService.getProfile())?.xp).toBe(50);
  });
  it('unlocks achievements from real activity', async () => {
    await GamificationService.recordMessage();
    expect(await GamificationService.checkAchievements()).toContain('First Conversation');
    expect(await GamificationService.checkAchievements()).toEqual([]);
  });
  it('lesson completion saves progress and mistakes, awards XP once', async () => {
    const s = LessonEngine.startLesson('present-simple');
    s.submitAnswer('go'); s.next();
    while (!s.isFinished()) { s.submitAnswer(s.getCurrentStep()!.answers[0]); s.next(); }
    const first = await LessonEngine.completeLesson(s);
    expect(first.xp).toBeGreaterThan(0);
    expect((await db.lessonProgress.get('present-simple'))?.completed).toBe(true);
    expect(await db.mistakes.count()).toBe(1);
    const again = await LessonEngine.completeLesson(s);
    expect(again.xp).toBeLessThan(first.xp);
  });
});
