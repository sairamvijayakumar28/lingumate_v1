import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark';
interface SettingsState {
  theme: Theme; speechRate: number; speechPitch: number; voiceURI: string | null; explainInNative: boolean; soundEffects: boolean;
  aiModel: string; offlineMode: boolean;
  setTheme: (t: Theme) => void; toggleTheme: () => void;
  set: (patch: Partial<Omit<SettingsState, 'set' | 'setTheme' | 'toggleTheme'>>) => void;
}
const initialTheme = (): Theme =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

/** Non-sensitive display/speech preferences only. NEVER put API keys here. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: initialTheme(), speechRate: 0.95, speechPitch: 1, voiceURI: null, explainInNative: false, soundEffects: true, aiModel: '', offlineMode: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
      set: (patch) => set(patch),
    }),
    { name: 'linguamate-display-settings' },
  ),
);
