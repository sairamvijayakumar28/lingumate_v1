import Dexie, { type Table } from 'dexie';
import type {
  AchievementRecord, ConversationRecord, DailyActivity, LessonProgressRecord, LessonRecord,
  MessageRecord, MistakeRecord, Profile, SettingRecord, VocabRecord,
} from '../types';

/** NEVER store API keys in this database. */
export class LinguaDB extends Dexie {
  profiles!: Table<Profile, string>;
  lessons!: Table<LessonRecord, string>;
  lessonProgress!: Table<LessonProgressRecord, string>;
  conversations!: Table<ConversationRecord, number>;
  messages!: Table<MessageRecord, number>;
  mistakes!: Table<MistakeRecord, number>;
  vocabulary!: Table<VocabRecord, string>;
  achievements!: Table<AchievementRecord, string>;
  dailyActivity!: Table<DailyActivity, string>;
  settings!: Table<SettingRecord, string>;

  constructor(name = 'linguamate') {
    super(name);
    this.version(1).stores({
      profiles: 'id',
      lessons: 'id',
      lessonProgress: 'lessonId',
      conversations: '++id, scenarioId, startedAt',
      messages: '++id, conversationId, createdAt',
      mistakes: '++id, category, createdAt',
      vocabulary: 'word, learned, nextReview',
      achievements: 'id',
      dailyActivity: 'date',
      settings: 'key',
    });
    // v2: index mistakes by ruleId; backfill old rows.
    this.version(2)
      .stores({ mistakes: '++id, category, ruleId, createdAt' })
      .upgrade((tx) =>
        tx.table('mistakes').toCollection().modify((m: Partial<MistakeRecord>) => {
          if (!m.ruleId) m.ruleId = 'unknown';
        }),
      );
  }
}
export const db = new LinguaDB();

export async function isStorageAvailable(): Promise<boolean> {
  try { await db.open(); return true; } catch { return false; }
}
