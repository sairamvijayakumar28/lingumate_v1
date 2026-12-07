# Development checklist

Status key: [x] written, [v] verified by running it, [ ] not done.
Everything below was written in a sandbox with no network, so nothing that needs npm packages has been run. See "Verified" for what was.

## Verified (run with tsx in the sandbox)
- [v] Grammar rules: 15 bank sentences + 3 extra patterns corrected; 12 valid sentences not flagged
- [v] Sentence analyzer, conversation engine, rule-based teacher, lesson session scoring
- [v] Speech state machine, ExpressionController, LipSync mapping, BlinkController, AnimationController, GazeController
- [v] Syntax check of every .ts/.tsx file (TypeScript parser)

## NOT verified yet (you must run)
- [ ] `npm install`, `npm run typecheck`, `npm test`, `npm run build`
- [ ] `npm run e2e` (needs `npx playwright install` first)
- [ ] Live hands-free conversation loop on real devices
- [ ] 3D teacher rendering, arm rest pose, camera framing, lip-sync look (needs a browser)
- [ ] Browser speech recognition and synthesis on real devices
- [ ] Groq key validation and chat with a real key
- [ ] PWA install and offline behaviour (production build only)
- [ ] Android build

## Phases
- [x] 1 Foundation  - [x] 2 Onboarding  - [x] 3 Dashboard  - [x] 4 Free teaching engine  - [x] 5 Browser speech
- [x] 6 Groq BYOK  - [x] 7 VRM integration  - [x] 8 Teacher behaviour  - [x] 9 Personalization  - [x] 10 Gamification
- [x] 11 Offline/PWA  - [~] 12 Quality (tests written, not run)  - [~] 13 Release (docs and configs written; Android not built)

## Revision 2
- [x] Sidebar + bottom-tab navigation, /more page, Learn tabs, live talk screen with captions and mic orb
- [x] 2D avatar and 2D toggle removed
- [x] Fixed: stale speech callbacks resetting the teacher, overlapping utterances, long-text cut-off, effect cleanup type errors, conditional hook in Classroom
- [x] Tests are no longer part of `npm run build` typecheck (use `npm run typecheck:tests`)

## Revision 3
- [x] Duolingo-style design system (chunky buttons, green/blue palette, rounded cards), lesson path home, full-screen lesson player with check/continue sheet, stats bar, sound effects
- [x] AI conversation: personas, streamed replies spoken sentence by sentence, AI-opened conversations, suggested replies, free conversation topic
- [v] ReplyExtractor streaming logic checked with tsx at several chunk sizes
- [ ] All UI and the live AI conversation still need testing in a real browser with a real Groq key

## Revision 4 (bug-fix pass + more lessons)
- [x] FIXED: button styles were built from `btn-${variant}` so Tailwind would have removed them in the production build; now literal class names + safelist
- [x] FIXED: the student's message was sent to the AI twice (history + final turn)
- [x] FIXED: after interrupting the teacher the avatar's mouth kept moving; double mic start while the permission prompt was open; stale permission result after cancel
- [x] FIXED: GazeController type (VRM `lookAt.target` is optional); lesson page state when switching lessons
- [x] 33 lessons / 219 exercises in 4 units, 93 vocabulary words, 40 grammar practice sentences; new exercise types: word order, listening, speaking
- [v] All lesson data self-validated with tsx (every answer is solvable, ids unique, options contain the answer); all 40 grammar practice sentences are corrected by the engine
- [v] Whole project type-checked with the real TypeScript compiler against hand-written library stubs (no errors in project code; the stubs cannot check three.js / VRM / Dexie / React types)

## Revision 5 (from a user screenshot)
- [x] FIXED: when a model ignored the JSON format, the whole raw text (with "original_sentence: ..." labels) was shown and read aloud. Now only the teacher_message part is used (looseParse), and JSON mode is requested for streaming too (retried without it if Groq answers 400)
- [x] Prompt now includes an example reply, a word limit for explanations, and max_tokens raised so replies are not cut off
- [x] 3D stage: camera is framed from the head bone, lights follow the three-vrm recommendation, the model file is checked before loading (clear message if missing), slow-load notice after 20 s, console log, and an on-screen status line with ?debug=1
- [ ] The blank/white 3D stage seen in the screenshot could not be reproduced here; please test and send the console output if it persists
