import { getKeyForRequest } from './keyVault';
import { parseTeacherResponse, type ParseOutcome } from './schema';
import type { EnglishLevel } from '../../types';

export const GROQ_BASE = 'https://api.groq.com/openai/v1';
export type GroqErrorKind = 'unauthorized' | 'rate_limit' | 'quota_exceeded' | 'network' | 'timeout' | 'cancelled' | 'server' | 'bad_response' | 'no_key';

export class GroqError extends Error {
  constructor(public kind: GroqErrorKind, message: string, public status?: number) { super(message); }
}
export const ERROR_MESSAGES: Record<GroqErrorKind, string> = {
  unauthorized: 'Your Groq API key was rejected. Check the key and try again.',
  rate_limit: 'Groq says you are sending requests too quickly. Wait a moment and try again.',
  quota_exceeded: 'Your Groq usage limit or quota has been reached.',
  network: 'Could not reach Groq. Check your internet connection.',
  timeout: 'Groq took too long to reply. Try again.', cancelled: 'Request cancelled.',
  server: 'Groq had a server problem. Try again later.', bad_response: 'Groq sent an unexpected reply.', no_key: 'No API key is set.',
};

export interface StudentContext {
  level: EnglishLevel; nativeLanguage: string; goal: string; weakAreas: string[]; scenarioTitle?: string; objective?: string; persona?: { name: string; role: string }; explainInNative: boolean;
}
export interface ChatMsg { role: 'system' | 'user' | 'assistant'; content: string }
export interface HistoryItem { role: 'student' | 'teacher'; text: string }

const MAX_HISTORY = 8;
const TIMEOUT_MS = 25000;
const NON_CHAT = /whisper|guard|tts|playai|embed|orpheus/i;

export class GroqAIService {
  private controller: AbortController | null = null;
  constructor(private fetchImpl: typeof fetch = (...a) => fetch(...a)) {}

  buildSystemPrompt(ctx: StudentContext): string {
    const who = ctx.persona ? `You are ${ctx.persona.name}, ${ctx.persona.role}.` : 'You are LinguaMate, a friendly, patient English teacher for Indian learners.';
    return `${who}
You are having a SPOKEN English conversation with an Indian learner, and you are also their patient English coach. Never mention that you are an AI model.
HOW YOU SPEAK: like a real person on a voice call. 1 to 3 short sentences (about 35 words at most). First react naturally to what they said, then ask exactly ONE follow-up question. Use simple words that match their level. No lists, no markdown, no emojis, no stage directions.
CORRECTIONS: Only correct a real mistake, and only the single most important one per turn. Do not stop the flow: repeat the correct form naturally inside your reply, and put the full correction in the structured fields (they are shown on screen, not spoken). Be warm and encouraging; never shame the student.
If the student is stuck, writes very little, or mixes in their own language, gently rephrase more simply and give suggested_replies.
suggested_replies: 2 or 3 short, natural things the student could say next, at their level (empty array when not needed).
${ctx.explainInNative ? `Write explanation in simple English and also in ${ctx.nativeLanguage}.` : 'Write explanation in simple English (1 or 2 sentences).'}
Remember the recurring weaknesses in the student context. Do not invent personal facts about the student.
Keep explanation under 25 words. Return JSON ONLY (no text before or after it), with teacher_message as the FIRST key. Keys: teacher_message (exactly what you say aloud, plain text), original_sentence, corrected_sentence, explanation, mistake_category (grammar | vocabulary | sentence_structure | other | null), vocabulary (array of strings), next_exercise, difficulty (beginner | elementary | intermediate | upper_intermediate | advanced), emotion (happy | relaxed | surprised | neutral), suggested_replies (array of strings). Use null for fields that do not apply.
Example of a valid reply: {"teacher_message":"Nice! I love cricket too. Which team do you support?","original_sentence":null,"corrected_sentence":null,"explanation":null,"mistake_category":null,"vocabulary":[],"next_exercise":null,"difficulty":"beginner","emotion":"happy","suggested_replies":["I support CSK.","I do not watch cricket."]}`;
  }
  buildStudentContext(ctx: StudentContext): string {
    return `Student context: level ${ctx.level}; native language ${ctx.nativeLanguage}; goal ${ctx.goal}.` +
      (ctx.weakAreas.length ? ` Recurring weak areas: ${ctx.weakAreas.join(', ')}.` : '') +
      (ctx.scenarioTitle ? ` Topic: ${ctx.scenarioTitle}${ctx.objective ? ` (${ctx.objective})` : ''}.` : '');
  }
  buildMessageHistory(history: HistoryItem[]): ChatMsg[] {
    return history.slice(-MAX_HISTORY).map((h) => ({ role: h.role === 'student' ? 'user' : 'assistant', content: h.text.slice(0, 800) }));
  }
  createRequest(path: string, init: RequestInit & { key?: string }): { url: string; init: RequestInit } {
    const key = init.key ?? getKeyForRequest();
    if (!key) throw new GroqError('no_key', ERROR_MESSAGES.no_key);
    const { key: _k, ...rest } = init;
    return { url: `${GROQ_BASE}${path}`, init: { ...rest, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } } };
  }

  private async http(path: string, init: RequestInit & { key?: string }, timeoutMs = TIMEOUT_MS): Promise<Response> {
    const { url, init: req } = this.createRequest(path, init);
    const controller = new AbortController();
    this.controller = controller;
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
    try {
      const res = await this.fetchImpl(url, { ...req, signal: controller.signal });
      if (!res.ok) throw await this.handleHttpError(res);
      return res;
    } catch (e) {
      if (e instanceof GroqError) throw e;
      if ((e as Error).name === 'AbortError') throw new GroqError(timedOut ? 'timeout' : 'cancelled', ERROR_MESSAGES[timedOut ? 'timeout' : 'cancelled']);
      throw new GroqError('network', ERROR_MESSAGES.network);
    } finally { clearTimeout(timer); if (this.controller === controller) this.controller = null; }
  }
  cancelRequest() { this.controller?.abort(); }

  async handleHttpError(res: Response): Promise<GroqError> {
    let body = '';
    try { body = await res.text(); } catch { /* ignore */ }
    const quota = /quota|billing|exceeded your current/i.test(body);
    if (res.status === 401 || res.status === 403) return this.handleUnauthorized(res.status);
    if (res.status === 429) return quota ? this.handleQuotaExceeded() : this.handleRateLimit();
    if (res.status >= 500) return new GroqError('server', ERROR_MESSAGES.server, res.status);
    return new GroqError('bad_response', `Groq error ${res.status}. ${body.slice(0, 160)}`, res.status);
  }
  handleUnauthorized(status = 401) { return new GroqError('unauthorized', ERROR_MESSAGES.unauthorized, status); }
  handleRateLimit() { return new GroqError('rate_limit', ERROR_MESSAGES.rate_limit, 429); }
  handleQuotaExceeded() { return new GroqError('quota_exceeded', ERROR_MESSAGES.quota_exceeded, 429); }
  handleNetworkError() { return new GroqError('network', ERROR_MESSAGES.network); }

  /** Lists chat-capable models available to this key (also validates the key). */
  async validateKey(key: string): Promise<string[]> {
    const res = await this.http('/models', { method: 'GET', key }, 12000);
    const json = (await res.json()) as { data?: { id: string }[] };
    return (json.data ?? []).map((m) => m.id).filter((id) => !NON_CHAT.test(id)).sort();
  }
  async testConnection(model: string): Promise<boolean> {
    const res = await this.http('/chat/completions', { method: 'POST', body: JSON.stringify({ model, max_tokens: 5, messages: [{ role: 'user', content: 'Reply with OK' }] }) }, 15000);
    const json = (await res.json()) as { choices?: unknown[] };
    return Array.isArray(json.choices) && json.choices.length > 0;
  }

  private body(model: string, ctx: StudentContext, history: HistoryItem[], userText: string, stream: boolean, json = true) {
    const messages: ChatMsg[] = [
      { role: 'system', content: this.buildSystemPrompt(ctx) }, { role: 'system', content: this.buildStudentContext(ctx) },
      ...this.buildMessageHistory(history), { role: 'user', content: userText.slice(0, 800) },
    ];
    return JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 600, stream, ...(json ? { response_format: { type: 'json_object' } } : {}) });
  }
  async sendMessage(model: string, ctx: StudentContext, history: HistoryItem[], userText: string): Promise<ParseOutcome> {
    const res = await this.http('/chat/completions', { method: 'POST', body: this.body(model, ctx, history, userText, false) });
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new GroqError('bad_response', ERROR_MESSAGES.bad_response);
    return this.parseResponse(content);
  }
  /** Streams tokens (for progress display) then validates the complete JSON. */
  async streamMessage(model: string, ctx: StudentContext, history: HistoryItem[], userText: string, onToken: (t: string) => void): Promise<ParseOutcome> {
    try { return await this.streamOnce(model, ctx, history, userText, onToken, true); }
    catch (e) { if (e instanceof GroqError && e.kind === 'bad_response' && e.status === 400) return this.streamOnce(model, ctx, history, userText, onToken, false); throw e; } // this model may not allow JSON mode while streaming
  }
  private async streamOnce(model: string, ctx: StudentContext, history: HistoryItem[], userText: string, onToken: (t: string) => void, json: boolean): Promise<ParseOutcome> {
    const res = await this.http('/chat/completions', { method: 'POST', body: this.body(model, ctx, history, userText, true, json) });
    if (!res.body) throw new GroqError('bad_response', ERROR_MESSAGES.bad_response);
    const reader = res.body.getReader(); const dec = new TextDecoder();
    let buf = '', full = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop() ?? '';
      for (const line of lines) {
        const t = line.trim();
        if (!t.startsWith('data:')) continue;
        const data = t.slice(5).trim();
        if (data === '[DONE]') continue;
        try { const tok = (JSON.parse(data) as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta?.content; if (tok) { full += tok; onToken(tok); } } catch { /* partial line */ }
      }
    }
    if (!full) throw new GroqError('bad_response', ERROR_MESSAGES.bad_response);
    return this.parseResponse(full);
  }
  parseResponse(raw: string): ParseOutcome { return parseTeacherResponse(raw); }
  validateResponse(raw: string): boolean { return !parseTeacherResponse(raw).malformed; }
}
export const groq = new GroqAIService();
