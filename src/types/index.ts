export type EnglishLevel = 'beginner' | 'elementary' | 'intermediate' | 'upper_intermediate' | 'advanced';
export type MistakeCategory = 'grammar' | 'vocabulary' | 'sentence_structure' | 'other';
export type LearningGoal = 'speaking' | 'interviews' | 'exams' | 'work' | 'general';

export interface Profile {
  id: 'me';
  nickname: string;
  nativeLanguage: string;
  targetLanguage: 'English';
  level: EnglishLevel;
  goal: LearningGoal;
  dailyTargetMinutes: number;
  preferredVoiceURI: string | null;
  xp: number;
  createdAt: number;
  updatedAt: number;
}
export interface MistakeRecord {
  id?: number;
  ruleId: string;
  category: MistakeCategory;
  original: string;
  corrected: string;
  explanation: string;
  source: 'rule' | 'ai' | 'lesson';
  createdAt: number;
}
export interface MessageRecord { id?: number; conversationId: number; role: 'student' | 'teacher'; text: string; createdAt: number }
export interface ConversationRecord { id?: number; scenarioId: string; mode: 'free' | 'ai'; startedAt: number; endedAt?: number; studentMessages: number }
export interface VocabRecord { word: string; learned: boolean; addedAt: number; nextReview: number; box: number }
export interface LessonProgressRecord { lessonId: string; stepIndex: number; correct: number; completed: boolean; score: number; updatedAt: number }
export interface AchievementRecord { id: string; unlockedAt: number }
export interface DailyActivity { date: string; xp: number; messages: number; lessons: number }
export interface SettingRecord { key: string; value: unknown }
export interface LessonRecord { id: string; title: string; data: unknown; cachedAt: number }

export interface TeacherTurn {
  teacher_message: string;
  original_sentence: string | null;
  corrected_sentence: string | null;
  explanation: string | null;
  mistake_category: MistakeCategory | null;
  vocabulary: string[];
  next_exercise: string | null;
  difficulty: EnglishLevel;
  emotion: 'happy' | 'relaxed' | 'surprised' | 'neutral';
  source: 'rule' | 'ai';
  confidence?: number;
  ruleId?: string;
  suggestions?: string[];
}
