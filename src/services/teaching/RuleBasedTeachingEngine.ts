import type { EnglishLevel, TeacherTurn } from '../../types';
import { selectScenario, evaluateAnswer, getNextQuestion, recordAnswer, validateAnswer, finishConversation, type ConversationState } from './ConversationEngine';
import { explainError } from './GrammarEngine';

const PRAISE = ['Nice answer!', 'Well done!', 'Good, I understand you.', 'That is a clear sentence.', 'Great effort!'];

/** Rule-based teacher. It is NOT an LLM: replies come from fixed templates and curated grammar rules. */
export function respond(text: string, state: ConversationState, level: EnglishLevel = 'beginner'): { turn: TeacherTurn; state: ConversationState } {
  const base: TeacherTurn = { teacher_message: '', original_sentence: null, corrected_sentence: null, explanation: null, mistake_category: null,
    vocabulary: [], next_exercise: null, difficulty: level, emotion: 'neutral', source: 'rule' };
  const v = validateAnswer(text);
  if (!v.valid) return { turn: { ...base, teacher_message: v.reason ?? 'Please try again.' }, state };

  const scenario = selectScenario(state.scenarioId);
  const ev = evaluateAnswer(state, text);
  const hadMistake = !ev.grammar.isCorrect;
  const next = recordAnswer(state, text, hadMistake);
  const question = getNextQuestion(next);
  const parts: string[] = [];
  const turn: TeacherTurn = { ...base, vocabulary: scenario.vocabulary.slice(0, 3), confidence: ev.grammar.confidence };

  if (hadMistake) {
    const first = ev.grammar.issues[0];
    parts.push(`Good try! A better way to say it: "${ev.grammar.corrected}".`, explainError(first), ev.grammar.note);
    Object.assign(turn, { original_sentence: ev.grammar.original, corrected_sentence: ev.grammar.corrected, explanation: explainError(first),
      mistake_category: first.category, ruleId: first.ruleId, emotion: 'relaxed' as const });
  } else {
    parts.push(PRAISE[state.answers.length % PRAISE.length]);
    if (ev.short) parts.push('Try to add more details next time.');
    turn.emotion = 'happy';
  }
  if (question) { parts.push(question); turn.next_exercise = question; }
  else { const f = finishConversation(next); parts.push(`That is the end of this practice. ${f.tip}`); turn.emotion = 'happy'; }
  turn.teacher_message = parts.join(' ');
  return { turn, state: next };
}
