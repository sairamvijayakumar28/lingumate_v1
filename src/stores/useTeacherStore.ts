import { create } from 'zustand';
import type { TeacherState } from '../avatar/AnimationController';

export type Emotion = 'happy' | 'relaxed' | 'surprised' | 'neutral';
interface TeacherStoreState {
  state: TeacherState; emotion: Emotion; speakingText: string; speakToken: number;
  setState: (s: TeacherState) => void; setEmotion: (e: Emotion) => void;
  startSpeaking: (text: string, state?: TeacherState) => void; stopSpeaking: () => void;
}
export const useTeacherStore = create<TeacherStoreState>((set, get) => ({
  state: 'idle', emotion: 'neutral', speakingText: '', speakToken: 0,
  setState: (state) => set({ state }), setEmotion: (emotion) => set({ emotion }),
  startSpeaking: (text, state = 'speaking') => set({ state, speakingText: text, speakToken: get().speakToken + 1 }),
  stopSpeaking: () => set({ state: 'idle', emotion: 'neutral', speakingText: '', speakToken: get().speakToken + 1 }),
}));
