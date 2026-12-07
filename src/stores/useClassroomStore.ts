import { create } from 'zustand';
import type { ConversationState } from '../services/teaching/ConversationEngine';
import type { TeacherTurn } from '../types';

export interface UiMessage { id: string; role: 'student' | 'teacher'; text: string; source?: 'rule' | 'ai'; createdAt: number }
interface ClassroomState {
  active: boolean; live: boolean; scenarioId: string; conversationId: number | null; convo: ConversationState | null;
  useAI: boolean; messages: UiMessage[]; feedback: TeacherTurn | null; error: string | null; notices: string[];
  patch: (p: Partial<Omit<ClassroomState, 'patch' | 'addMessage' | 'updateMessage' | 'reset'>>) => void;
  addMessage: (m: Omit<UiMessage, 'id' | 'createdAt'>) => string; updateMessage: (id: string, text: string) => void; reset: () => void;
}
const initial = { active: false, live: false, scenarioId: 'self_intro', conversationId: null, convo: null, messages: [] as UiMessage[], feedback: null, error: null, notices: [] as string[] };
export const useClassroomStore = create<ClassroomState>((set, get) => ({
  ...initial, useAI: false,
  patch: (p) => set(p),
  addMessage: (m) => {
    const id = crypto.randomUUID?.() ?? String(Math.random());
    set({ messages: [...get().messages, { ...m, id, createdAt: Date.now() }] });
    return id;
  },
  updateMessage: (id, text) => set({ messages: get().messages.map((m) => (m.id === id ? { ...m, text } : m)) }),
  reset: () => set({ ...initial }),
}));
