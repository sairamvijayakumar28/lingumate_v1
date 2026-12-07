import { create } from 'zustand';
import { groq, GroqError, ERROR_MESSAGES } from '../services/ai/GroqAIService';
import { clearKey, setKeyInMemory } from '../services/ai/keyVault';
import { useSettingsStore } from './useSettingsStore';

const PREFERRED = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
interface AIState {
  status: 'none' | 'validating' | 'connected' | 'error'; models: string[]; selectedModel: string; error: string | null;
  consent: boolean; // memory only: must be given again each session
  setConsent: (v: boolean) => void; connect: (key: string) => Promise<boolean>; testConnection: () => Promise<boolean>;
  selectModel: (m: string) => void; disconnect: () => void;
}
export const useAIStore = create<AIState>((set, get) => ({
  status: 'none', models: [], selectedModel: useSettingsStore.getState().aiModel, error: null, consent: false,
  setConsent: (consent) => set({ consent }),
  connect: async (key) => {
    if (!get().consent) { set({ status: 'error', error: 'Please accept the privacy notice first.' }); return false; }
    set({ status: 'validating', error: null });
    try {
      const models = await groq.validateKey(key.trim());
      if (!models.length) throw new GroqError('bad_response', 'No chat models were returned for this key.');
      setKeyInMemory(key);
      const saved = get().selectedModel;
      const pick = models.includes(saved) ? saved : PREFERRED.find((m) => models.includes(m)) ?? models[0];
      useSettingsStore.getState().set({ aiModel: pick });
      set({ status: 'connected', models, selectedModel: pick, error: null });
      return true;
    } catch (e) {
      clearKey();
      set({ status: 'error', models: [], error: e instanceof GroqError ? e.message : ERROR_MESSAGES.network });
      return false;
    }
  },
  testConnection: async () => {
    try { return await groq.testConnection(get().selectedModel); }
    catch (e) { set({ error: e instanceof GroqError ? e.message : ERROR_MESSAGES.network }); return false; }
  },
  selectModel: (selectedModel) => { useSettingsStore.getState().set({ aiModel: selectedModel }); set({ selectedModel }); },
  disconnect: () => { groq.cancelRequest(); clearKey(); set({ status: 'none', models: [], error: null }); },
}));
