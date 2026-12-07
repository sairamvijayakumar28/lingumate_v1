import { GroqAIService, GroqError, type StudentContext } from '../src/services/ai/GroqAIService';
import { parseTeacherResponse } from '../src/services/ai/schema';
import { clearKey, setKeyInMemory, hasKey } from '../src/services/ai/keyVault';

const ctx: StudentContext = { level: 'beginner', nativeLanguage: 'Tamil', goal: 'speaking', weakAreas: ['Articles (a / an)'], explainInNative: false };
const json = (body: unknown, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
const good = { teacher_message: 'Nice try! What is your name?', original_sentence: 'I are Ravi', corrected_sentence: 'I am Ravi', explanation: 'Use am with I.',
  mistake_category: 'grammar', vocabulary: ['name'], next_exercise: 'Say your age.', difficulty: 'beginner', emotion: 'happy' };

describe('response validation', () => {
  it('accepts valid JSON, also inside code fences', () => {
    expect(parseTeacherResponse(JSON.stringify(good)).malformed).toBe(false);
    expect(parseTeacherResponse('```json\n' + JSON.stringify(good) + '\n```').turn.corrected_sentence).toBe('I am Ravi');
  });
  it('repairs unknown enum values', () => {
    const t = parseTeacherResponse(JSON.stringify({ ...good, emotion: 'furious', difficulty: 'expert' })).turn;
    expect(t.emotion).toBe('neutral'); expect(t.difficulty).toBe('beginner');
  });
  it('degrades gracefully on malformed output', () => {
    const o = parseTeacherResponse('Sure! Here is some plain text, not JSON.');
    expect(o.malformed).toBe(true); expect(o.turn.teacher_message).toContain('plain text');
  });
});
describe('GroqAIService', () => {
  beforeEach(() => { clearKey(); setKeyInMemory('test-key'); });
  it('returns a validated turn', async () => {
    const svc = new GroqAIService(async () => json({ choices: [{ message: { content: JSON.stringify(good) } }] }));
    const out = await svc.sendMessage('m', ctx, [], 'I are Ravi');
    expect(out.turn.source).toBe('ai'); expect(out.turn.emotion).toBe('happy');
  });
  it('sends only the last few history items and the Authorization header', async () => {
    let seen = null as { body: string; auth: string } | null;
    const svc = new GroqAIService(async (_u, init) => { seen = { body: String(init?.body), auth: (init?.headers as Record<string, string>).Authorization }; return json({ choices: [{ message: { content: JSON.stringify(good) } }] }); });
    const history = Array.from({ length: 20 }, (_, i) => ({ role: 'student' as const, text: `m${i}` }));
    await svc.sendMessage('m', ctx, history, 'hello');
    expect(seen!.auth).toBe('Bearer test-key');
    expect((JSON.parse(seen!.body).messages as unknown[]).length).toBe(2 + 8 + 1);
  });
  it.each([[401, 'unauthorized', ''], [403, 'unauthorized', ''], [429, 'rate_limit', 'slow down'], [429, 'quota_exceeded', 'You exceeded your current quota'], [500, 'server', '']])(
    'maps HTTP %i to %s', async (status, kind, body) => {
      const svc = new GroqAIService(async () => json(body, status));
      await expect(svc.sendMessage('m', ctx, [], 'x')).rejects.toMatchObject({ kind });
    });
  it('maps network failure', async () => {
    const svc = new GroqAIService(async () => { throw new TypeError('Failed to fetch'); });
    await expect(svc.validateKey('k')).rejects.toBeInstanceOf(GroqError);
    await expect(svc.validateKey('k')).rejects.toMatchObject({ kind: 'network' });
  });
  it('lists chat models only', async () => {
    const svc = new GroqAIService(async () => json({ data: [{ id: 'llama-3.3-70b-versatile' }, { id: 'whisper-large-v3' }] }));
    expect(await svc.validateKey('k')).toEqual(['llama-3.3-70b-versatile']);
  });
  it('refuses to call without a key', async () => {
    clearKey(); expect(hasKey()).toBe(false);
    await expect(new GroqAIService(async () => json({})).sendMessage('m', ctx, [], 'x')).rejects.toMatchObject({ kind: 'no_key' });
  });
  it('builds a prompt that asks for JSON and includes the student context', () => {
    const svc = new GroqAIService();
    expect(svc.buildSystemPrompt(ctx)).toMatch(/JSON/); expect(svc.buildStudentContext(ctx)).toContain('Articles');
  });
});
