import { z } from 'zod';
import type { TeacherTurn } from '../../types';
import { looseParse } from './looseParse';

const nullableString = z.string().nullish().transform((v) => (v && v.trim() ? v : null));
export const TeacherResponseSchema = z.object({
  teacher_message: z.string().trim().min(1).max(3000),
  original_sentence: nullableString,
  corrected_sentence: nullableString,
  explanation: nullableString,
  mistake_category: z.enum(['grammar', 'vocabulary', 'sentence_structure', 'other']).nullish().catch(null).transform((v) => v ?? null),
  vocabulary: z.array(z.string()).catch([]).transform((a) => a.slice(0, 8)),
  next_exercise: nullableString,
  difficulty: z.enum(['beginner', 'elementary', 'intermediate', 'upper_intermediate', 'advanced']).catch('beginner'),
  emotion: z.enum(['happy', 'relaxed', 'surprised', 'neutral']).catch('neutral'),
  suggested_replies: z.array(z.string()).catch([]).transform((a) => a.map((x) => x.trim()).filter(Boolean).slice(0, 3)),
});
export type TeacherResponse = z.infer<typeof TeacherResponseSchema>;

export interface ParseOutcome { turn: TeacherTurn; malformed: boolean }

/** Strips code fences, parses JSON and validates. Malformed output degrades to plain text, never throws on bad JSON. */
export function parseTeacherResponse(raw: string): ParseOutcome {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  try {
    const parsed = TeacherResponseSchema.safeParse(JSON.parse(text));
    if (parsed.success) { const { suggested_replies, ...rest } = parsed.data; return { turn: { ...rest, suggestions: suggested_replies, source: 'ai' }, malformed: false }; }
  } catch { /* fall through */ }
  const { teacher_message, fields } = looseParse(text);
  const val = (k: string) => { const v = fields[k]?.trim(); return v && !/^(null|none|n\/a)$/i.test(v) ? v : null; };
  const list = (k: string) => (val(k) ?? '').replace(/[\[\]"]/g, '').split(/[,|]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
  const cat = val('mistake_category');
  const emo = val('emotion');
  return {
    malformed: true,
    turn: {
      teacher_message: (teacher_message ?? '').slice(0, 500) || 'Sorry, I could not understand the reply. Please try again.',
      original_sentence: val('original_sentence'), corrected_sentence: val('corrected_sentence'), explanation: val('explanation')?.slice(0, 300) ?? null,
      mistake_category: cat && ['grammar', 'vocabulary', 'sentence_structure', 'other'].includes(cat) ? (cat as TeacherTurn['mistake_category']) : null,
      vocabulary: list('vocabulary'), next_exercise: val('next_exercise'), difficulty: 'beginner',
      emotion: emo && ['happy', 'relaxed', 'surprised', 'neutral'].includes(emo) ? (emo as TeacherTurn['emotion']) : 'neutral',
      suggestions: list('suggested_replies'), source: 'ai',
    },
  };
}
