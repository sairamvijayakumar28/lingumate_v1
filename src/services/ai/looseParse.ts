const KEYS = ['teacher_message', 'original_sentence', 'corrected_sentence', 'explanation', 'mistake_category', 'vocabulary', 'next_exercise', 'difficulty', 'emotion', 'suggested_replies'];
export interface LooseReply { teacher_message: string | null; fields: Record<string, string> }

const clean = (s: string) => s.trim().replace(/^["'\s]+/, '').replace(/["',\s]+$/, '').trim();

/**
 * Some models ignore "JSON only" and answer like "teacher_message: ... explanation: ...".
 * This splits such text on the known field names so that only the spoken part is used as the reply.
 */
export function looseParse(raw: string): LooseReply {
  const text = raw.replace(/```(?:json)?/gi, '').replace(/[{}]/g, ' ').replace(/\s+/g, ' ').trim();
  const re = new RegExp(`"?\\b(${KEYS.join('|')})"?\\s*[:=]\\s*`, 'gi');
  const hits: { key: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) hits.push({ key: m[1].toLowerCase(), start: m.index, end: m.index + m[0].length });
  const fields: Record<string, string> = {};
  hits.forEach((h, i) => { if (!(h.key in fields)) fields[h.key] = clean(text.slice(h.end, hits[i + 1] ? hits[i + 1].start : text.length)); });
  const prefix = hits.length ? text.slice(0, hits[0].start) : text;
  return { teacher_message: clean(fields.teacher_message ?? '') || clean(prefix) || null, fields };
}
