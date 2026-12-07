# Architecture

React 18 + TypeScript + Vite + Tailwind 3. No backend.

```
src/
  app/ routes.ts            navigation items
  components/{common,layout,classroom,avatar}
  pages/                    one file per route
  stores/                   Zustand: settings (persisted, non-sensitive), student, progress, classroom, speech, teacher, ai
  services/
    teaching/               grammarRules -> GrammarEngine, SentenceAnalyzer, Conversation/Lesson/Vocabulary engines, RuleBasedTeachingEngine
    speech/                 BrowserSpeechService, SpeechSynthesisService, speechMachine (state machine)
    ai/                     GroqAIService (fetch), schema (Zod), keyVault (in-memory key)
    memory/                 StudentMemoryService (Dexie)
    progress/               progressMath (pure), GamificationService
  avatar/                   Expression/Blink/Gaze/LipSync/Animation controllers (pure, unit-tested; no three.js import)
  components/avatar/Teacher3D.tsx   loads public/models/aiteacher.vrm, lazy-loaded
  database/db.ts            Dexie schema v1 -> v2 migration
public/ sw.js manifest.webmanifest icons models/
```

Key decisions
- Free mode is rule-based templates and curated grammar rules. It is labelled as such in the UI and never called AI.
- Personal AI: direct `fetch` to `api.groq.com/openai/v1` with the user's key. Key lives only in `keyVault.ts` (module memory). Responses are validated with Zod; malformed JSON degrades to plain text.
- Live conversation loop (hooks/useClassroom.ts): listen -> auto-send on pause -> think -> speak -> listen. The mic is never open while the teacher speaks. Tapping the orb interrupts (barge-in). Teacher speech is split into sentences to avoid Chrome cutting off long text.
- Real-conversation AI: the system prompt makes the model speak like a person (1-3 short sentences, one follow-up question, one recast correction per turn) in a persona per scenario (data/personas.ts). Replies are streamed; ReplyExtractor pulls `teacher_message` out of the growing JSON and the speech service speaks each finished sentence immediately (beginStream). The AI opens the conversation in character. `suggested_replies` become tappable chips. Streaming requests omit JSON mode (not guaranteed with streaming) and rely on the validating parser; on a 400 the app retries without streaming.
- There is no 2D avatar: if 3D cannot start, the UI shows an explanation and a retry button.
- Speech flow is driven by `speechMachine` (idle, requesting_permission, listening, processing, thinking, speaking, error). Text input is always available.
- The avatar controllers talk to the VRM through small interfaces, so they are testable without WebGL. `Teacher3D` pauses rendering when hidden/off-screen and disposes GPU resources on unmount.
- Lip-sync is estimated from vowels and text length. It is not phoneme-accurate.
- IndexedDB (Dexie) holds student data. localStorage holds only theme, speech settings and the chosen model id.
