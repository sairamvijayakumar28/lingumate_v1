import { addDays } from '../../utils/date';

export const calculateLevel = (xp: number): number => Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
export const xpForLevel = (level: number): number => 50 * (level - 1) * (level - 1);

/** Consecutive active days ending today (or yesterday if today has no activity yet). */
export function calculateStreak(activeDates: string[], today: string): number {
  const set = new Set(activeDates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  if (!set.has(cursor)) return 0;
  let streak = 0;
  while (set.has(cursor)) { streak++; cursor = addDays(cursor, -1); }
  return streak;
}

export interface AchievementDef { id: string; title: string; description: string }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_conversation', title: 'First Conversation', description: 'Send your first message to the teacher.' },
  { id: 'first_10_words', title: 'First 10 Words', description: 'Save 10 vocabulary words.' },
  { id: 'grammar_beginner', title: 'Grammar Beginner', description: 'Answer 5 grammar exercises correctly.' },
  { id: 'seven_day_streak', title: 'Seven-Day Streak', description: 'Practise 7 days in a row.' },
  { id: 'confident_speaker', title: 'Confident Speaker', description: 'Send 25 messages to the teacher.' },
  { id: 'interview_practice', title: 'Interview Practice', description: 'Finish the interview scenario.' },
];

export interface AchievementStats {
  studentMessages: number; savedWords: number; grammarCorrect: number; streak: number; interviewDone: boolean;
}
export function evaluateAchievements(s: AchievementStats): string[] {
  const ids: string[] = [];
  if (s.studentMessages >= 1) ids.push('first_conversation');
  if (s.savedWords >= 10) ids.push('first_10_words');
  if (s.grammarCorrect >= 5) ids.push('grammar_beginner');
  if (s.streak >= 7) ids.push('seven_day_streak');
  if (s.studentMessages >= 25) ids.push('confident_speaker');
  if (s.interviewDone) ids.push('interview_practice');
  return ids;
}

export interface DailyChallenge { id: string; title: string; xp: number; metric: 'messages' | 'lessons' | 'words' | 'xp'; goal: number }
const CHALLENGES: Omit<DailyChallenge, 'id'>[] = [
  { title: 'Send 5 messages to the teacher', xp: 30, metric: 'messages', goal: 5 },
  { title: 'Finish one lesson', xp: 40, metric: 'lessons', goal: 1 },
  { title: 'Save 3 new words', xp: 25, metric: 'words', goal: 3 },
  { title: 'Earn 50 XP today', xp: 35, metric: 'xp', goal: 50 },
];
export function getDailyChallengeFor(date: string): DailyChallenge {
  const n = date.split('-').reduce((a, p) => a + Number(p), 0);
  const i = n % CHALLENGES.length;
  return { id: `${date}:${i}`, ...CHALLENGES[i] };
}
