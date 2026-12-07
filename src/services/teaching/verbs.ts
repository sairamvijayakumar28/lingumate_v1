export interface VerbForms { base: string; third: string; past: string }
const rows: [string, string, string][] = [
  ['go', 'goes', 'went'], ['do', 'does', 'did'], ['have', 'has', 'had'], ['eat', 'eats', 'ate'], ['see', 'sees', 'saw'],
  ['buy', 'buys', 'bought'], ['come', 'comes', 'came'], ['take', 'takes', 'took'], ['make', 'makes', 'made'],
  ['get', 'gets', 'got'], ['give', 'gives', 'gave'], ['say', 'says', 'said'], ['meet', 'meets', 'met'],
  ['write', 'writes', 'wrote'], ['know', 'knows', 'knew'], ['think', 'thinks', 'thought'], ['speak', 'speaks', 'spoke'],
  ['read', 'reads', 'read'], ['drink', 'drinks', 'drank'], ['sleep', 'sleeps', 'slept'], ['run', 'runs', 'ran'],
  ['play', 'plays', 'played'], ['watch', 'watches', 'watched'], ['visit', 'visits', 'visited'], ['walk', 'walks', 'walked'],
  ['talk', 'talks', 'talked'], ['call', 'calls', 'called'], ['help', 'helps', 'helped'], ['work', 'works', 'worked'],
  ['study', 'studies', 'studied'], ['want', 'wants', 'wanted'], ['need', 'needs', 'needed'], ['like', 'likes', 'liked'],
  ['love', 'loves', 'loved'], ['enjoy', 'enjoys', 'enjoyed'], ['start', 'starts', 'started'], ['finish', 'finishes', 'finished'],
  ['learn', 'learns', 'learned'], ['cook', 'cooks', 'cooked'], ['live', 'lives', 'lived'], ['stay', 'stays', 'stayed'],
  ['ask', 'asks', 'asked'], ['clean', 'cleans', 'cleaned'], ['travel', 'travels', 'travelled'], ['reach', 'reaches', 'reached'],
];
export const VERBS: VerbForms[] = rows.map(([base, third, past]) => ({ base, third, past }));
export const BY_BASE = new Map(VERBS.map((v) => [v.base, v]));
export const BY_THIRD = new Map(VERBS.map((v) => [v.third, v]));
export const BY_PAST = new Map(VERBS.filter((v) => v.past !== v.base).map((v) => [v.past, v]));
export const BASE_RE = VERBS.map((v) => v.base).join('|');
export const THIRD_RE = VERBS.map((v) => v.third).join('|');
export const PAST_RE = VERBS.filter((v) => v.past !== v.base).map((v) => v.past).join('|');
