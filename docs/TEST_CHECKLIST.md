# Manual test checklist

Run `npm run dev`, then tick each item on desktop Chrome and on a mid-range Android phone.

- [ ] Landing page links work; theme toggle works; layout fine at 360px width
- [ ] Onboarding validates an empty nickname; creates profile; lands on dashboard; reload keeps profile
- [ ] Dashboard shows XP, streak, goal bar, recommendation
- [ ] Lessons: complete a lesson, XP rises, lesson shows Done; leave mid-lesson and resume
- [ ] Grammar: wrong answer shows explanation and appears in Feedback
- [ ] Vocabulary: save 10 words -> "First 10 Words" achievement; flashcard review works
- [ ] Roleplay: Practise opens Classroom with that scenario
- [ ] Classroom (Free mode): start, type answer with a mistake (e.g. "She go to school"), see correction + feedback panel, hear voice
- [ ] Mic button: permission prompt only after click; interim text shows; deny permission -> clear message, typing still works
- [ ] Unsupported browser (e.g. Firefox): mic hidden with message, typing works
- [ ] 3D teacher loads, blinks, mouth moves while speaking, expression changes on correct/incorrect, arms hang naturally (adjust ARM_DOWN in AnimationController.ts if not)
- [ ] With WebGL disabled or the model file missing, a clear message and a "Try again" button appear (there is no 2D avatar)
- [ ] Live conversation: press Start, allow mic, speak a sentence; it auto-sends after you pause, teacher replies aloud, mic reopens by itself
- [ ] Tap the orb while the teacher talks: she stops and listens (barge-in); tap while listening: live pauses
- [ ] Stay silent for ~15 s: live mode pauses with a message instead of looping forever
- [ ] Mic denied: live turns off, typing still works
- [ ] Long teacher replies are spoken fully (sentence chunking)
- [ ] Navigation: sidebar on desktop, bottom tabs on phone (Home, Learn, Talk, Progress, More); Learn tabs switch Lessons/Grammar/Vocabulary/Roleplay
- [ ] API settings: cannot connect without consent; bad key -> clear error; good key -> model list; Test connection; Remove key; reload -> key gone
- [ ] Personal AI chat reply is validated; correction saved to Feedback
- [ ] Offline (DevTools > Network > Offline): banner appears; lessons/grammar/vocabulary work; AI toggle disabled
- [ ] Production build: install prompt appears; app opens offline after first load
- [ ] Privacy: export downloads JSON without a key; import restores; delete wipes everything
- [ ] Keyboard only: all controls reachable, visible focus; "reduce motion" OS setting calms the teacher

## Revision 3 (Duolingo-style UI and conversation)
- [ ] Home shows the lesson path (zigzag nodes, "Start" bubble on the next lesson, gold check when done); stats (streak, XP, level) show top-right / in the mobile header
- [ ] Lesson: pick an option, press Check, hear a sound, see the green/red sheet, press Continue; the progress bar fills; the finish screen shows XP, accuracy and streak
- [ ] Settings > Sound effects switch works
- [ ] Personal AI: connect a key, choose "Personal AI" on the Talk screen, start: the teacher opens the conversation in character (e.g. Ms. Priya for Interview)
- [ ] The teacher starts speaking while the reply is still arriving (first sentence), replies are 1-3 short sentences and end with one question
- [ ] Corrections appear in the Correction card (not read aloud) and the correct form is used naturally in her reply
- [ ] Suggested-reply chips appear when you are stuck; tapping one sends it
- [ ] Wrong key / offline / quota: a clear message appears and that reply uses Free mode
- [ ] "Free conversation" topic works in both modes

## Revision 4
- [ ] Production build (`npm run build && npm run preview`): buttons are green/white/blue with the chunky style (not plain text)
- [ ] Home path shows 4 units; Lessons page lists 33 lessons grouped by unit
- [ ] Word-order lesson (e.g. Greetings): tap words to build the sentence, tap a placed word to remove it
- [ ] Listening exercise: the sentence plays automatically; Listen and Slow buttons work; typing is checked ignoring case and punctuation
- [ ] Speaking exercise: tap mic, say the sentence; "You said" appears; "I can't speak now" switches to typing
- [ ] AI mode: the history sent to Groq does not repeat your last message (check the Network tab, request body)

## Revision 5
- [ ] Open /classroom?debug=1 and press F12 > Console: you should see "[LinguaMate 3D] model loaded: head y=... camera z=..." and the teacher's head and shoulders in view
- [ ] AI mode with a small model: replies never show labels like "original_sentence:"; the teacher speaks only the reply
