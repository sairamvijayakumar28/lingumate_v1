import { LESSONS, type Lesson } from '../../data/lessons';
import { db } from '../../database/db';
import { LessonSession } from './lessonSession';
import { GamificationService } from '../progress/GamificationService';
import { StudentMemoryService } from '../memory/StudentMemoryService';

export { LessonSession, validateAnswer } from './lessonSession';

export const LessonEngine = {
  getLessons: (): Lesson[] => LESSONS,
  getLesson: (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id),
  startLesson(id: string): LessonSession {
    const l = LessonEngine.getLesson(id);
    if (!l) throw new Error(`Unknown lesson: ${id}`);
    return new LessonSession(l);
  },
  async resumeLesson(id: string): Promise<LessonSession> {
    const l = LessonEngine.getLesson(id);
    if (!l) throw new Error(`Unknown lesson: ${id}`);
    const p = await db.lessonProgress.get(id);
    return p && !p.completed ? new LessonSession(l, p.stepIndex, p.correct) : new LessonSession(l);
  },
  async saveProgress(s: LessonSession): Promise<void> {
    const prev = await db.lessonProgress.get(s.lesson.id);
    await db.lessonProgress.put({ lessonId: s.lesson.id, stepIndex: s.index, correct: s.correct, completed: prev?.completed ?? false, score: s.score, updatedAt: Date.now() });
  },
  async completeLesson(s: LessonSession): Promise<{ xp: number; score: number; unlocked: string[] }> {
    const prev = await db.lessonProgress.get(s.lesson.id);
    await db.lessonProgress.put({ lessonId: s.lesson.id, stepIndex: s.index, correct: s.correct, completed: true, score: Math.max(s.score, prev?.score ?? 0), updatedAt: Date.now() });
    const first = !prev?.completed;
    const xp = first ? 20 + s.correct * 5 : s.correct * 2;
    await GamificationService.awardXP(xp);
    if (first) await GamificationService.recordLessonDone();
    for (const stepId of s.wrongStepIds) {
      const step = s.lesson.steps.find((x) => x.id === stepId);
      if (step) await StudentMemoryService.saveMistake({ ruleId: s.lesson.tags[0] ?? 'unknown', category: s.lesson.kind === 'vocabulary' ? 'vocabulary' : 'grammar',
        original: step.prompt, corrected: step.answers[0], explanation: step.explanation, source: 'lesson' });
    }
    if (s.lesson.kind === 'grammar') await GamificationService.checkAchievements({ grammarCorrectDelta: s.correct });
    return { xp, score: s.score, unlocked: await GamificationService.checkAchievements() };
  },
};
