import { SCENARIOS, type Scenario } from '../../data/scenarios';
import { checkGrammar, type GrammarResult } from './GrammarEngine';

export interface ConversationState {
  scenarioId: string; index: number; answers: { question: string; answer: string; words: number; hadMistake: boolean }[]; finished: boolean;
}
export interface AnswerEvaluation { wordCount: number; short: boolean; grammar: GrammarResult; vocabUsed: string[] }

export function selectScenario(id: string): Scenario {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario: ${id}`);
  return s;
}
export function startConversation(id: string): { state: ConversationState; message: string; scenario: Scenario } {
  const scenario = selectScenario(id);
  return { state: { scenarioId: id, index: 0, answers: [], finished: false }, scenario,
    message: `${scenario.startingPrompt} ${scenario.questions[0]}` };
}
export function getNextQuestion(state: ConversationState): string | null {
  const s = selectScenario(state.scenarioId);
  return state.index < s.questions.length ? s.questions[state.index] : null;
}
export function validateAnswer(text: string): { valid: boolean; reason?: string } {
  const words = text.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
  if (!words.length) return { valid: false, reason: 'Please type or say something first.' };
  if (text.length > 500) return { valid: false, reason: 'Please keep your answer under 500 characters.' };
  return { valid: true };
}
export function evaluateAnswer(state: ConversationState, text: string): AnswerEvaluation {
  const scenario = selectScenario(state.scenarioId);
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const lower = text.toLowerCase();
  return { wordCount, short: wordCount < 3, grammar: checkGrammar(text), vocabUsed: scenario.vocabulary.filter((w) => lower.includes(w)) };
}
export function recordAnswer(state: ConversationState, text: string, hadMistake: boolean): ConversationState {
  const scenario = selectScenario(state.scenarioId);
  const question = scenario.questions[state.index] ?? '';
  const answers = [...state.answers, { question, answer: text, words: text.trim().split(/\s+/).length, hadMistake }];
  const index = state.index + 1;
  return { ...state, answers, index, finished: index >= scenario.questions.length };
}
export const calculateProgress = (state: ConversationState): number => {
  const total = selectScenario(state.scenarioId).questions.length;
  return Math.min(1, state.answers.length / total);
};
export function finishConversation(state: ConversationState) {
  const scenario = selectScenario(state.scenarioId);
  const completed = state.answers.length >= scenario.minAnswers;
  const mistakes = state.answers.filter((a) => a.hadMistake).length;
  return { scenarioId: state.scenarioId, completed, mistakes, answered: state.answers.length,
    tip: mistakes ? 'Review the corrections in the Feedback page.' : 'Great work. Try a harder scenario next.' };
}
