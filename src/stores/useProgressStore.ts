import { create } from 'zustand';
import { db } from '../database/db';
import { GamificationService } from '../services/progress/GamificationService';
import { StudentMemoryService } from '../services/memory/StudentMemoryService';
import { calculateVocabularyProgress } from '../services/teaching/VocabularyEngine';
import { calculateLevel } from '../services/progress/progressMath';
import { todayKey } from '../utils/date';
import type { ConversationRecord } from '../types';
import type { Lesson } from '../data/lessons';

interface ProgressState {
  loading: boolean; xp: number; level: number; streak: number; todayXp: number; completedLessons: number; completedIds: string[];
  vocab: { saved: number; learned: number; percent: number }; weakAreas: { ruleId: string; label: string; count: number }[];
  recent: ConversationRecord[]; weekly: { date: string; xp: number }[]; recommended: Lesson | null;
  refresh: () => Promise<void>;
}
export const useProgressStore = create<ProgressState>((set) => ({
  loading: false, xp: 0, level: 1, streak: 0, todayXp: 0, completedLessons: 0, completedIds: [], vocab: { saved: 0, learned: 0, percent: 0 },
  weakAreas: [], recent: [], weekly: [], recommended: null,
  refresh: async () => {
    set({ loading: true });
    try {
      const [p, streak, today, doneRows, vocab, weak, recent, weekly, rec] = await Promise.all([
        StudentMemoryService.getProfile(), GamificationService.getStreak(), db.dailyActivity.get(todayKey()),
        db.lessonProgress.filter((x) => x.completed).toArray(), calculateVocabularyProgress(),
        StudentMemoryService.identifyWeakAreas(), StudentMemoryService.getSessions(5),
        GamificationService.calculateWeeklyProgress(), StudentMemoryService.recommendLesson(),
      ]);
      set({ xp: p?.xp ?? 0, level: calculateLevel(p?.xp ?? 0), streak, todayXp: today?.xp ?? 0, completedLessons: doneRows.length, completedIds: doneRows.map((r) => r.lessonId), vocab,
        weakAreas: weak, recent, weekly, recommended: rec, loading: false });
    } catch { set({ loading: false }); }
  },
}));
