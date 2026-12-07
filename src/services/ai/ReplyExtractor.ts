import { looseParse } from './looseParse';

/**
 * Reads the streamed JSON token by token and pulls out the "teacher_message" string as it grows,
 * emitting each finished sentence so the teacher can start speaking before the full reply arrives.
 */
export class ReplyExtractor {
  private raw = ''; private emitted = 0; private any = false; private done = false; private lastText = '';
  constructor(private onSentence: (s: string) => void, private onText?: (full: string) => void) {}

  private decode(): { text: string; closed: boolean } | null {
    const m = /"teacher_message"\s*:\s*"/.exec(this.raw);
    if (!m) return null;
    let i = m.index + m[0].length, out = '';
    while (i < this.raw.length) {
      const c = this.raw[i];
      if (c === '"') return { text: out, closed: true };
      if (c === '\\') {
        const n = this.raw[i + 1];
        if (n === undefined) break;
        if (n === 'u') { const h = this.raw.slice(i + 2, i + 6); if (h.length < 4) break; out += String.fromCharCode(parseInt(h, 16)); i += 6; continue; }
        out += n === 'n' || n === 't' ? ' ' : n; i += 2; continue;
      }
      out += c; i++;
    }
    return { text: out, closed: false };
  }
  private emit(s: string) { const t = s.trim(); if (t) { this.any = true; this.onSentence(t); } }

  push(token: string) {
    if (this.done) return;
    this.raw += token;
    const d = this.decode();
    if (!d) return;
    this.lastText = d.text; this.onText?.(d.text);
    let pending = d.text.slice(this.emitted);
    for (;;) {
      const m = /[.!?]+["')]*\s+/.exec(pending);
      if (!m) break;
      const end = m.index + m[0].length;
      this.emit(pending.slice(0, end)); this.emitted += end; pending = pending.slice(end);
    }
    if (d.closed) { this.emit(pending); this.emitted = d.text.length; this.done = true; }
  }
  /** Call when the stream ends: flushes whatever is left (also handles a reply that was not JSON). */
  finish() {
    if (this.done) return;
    this.done = true;
    if (this.decode() === null) { const t = (looseParse(this.raw).teacher_message ?? '').slice(0, 500); if (t) { this.onText?.(t); this.emit(t); } return; } // not JSON: speak only the reply part
    this.emit(this.lastText.slice(this.emitted));
  }
  hasEmitted() { return this.any; }
}
