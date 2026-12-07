import { create } from 'zustand';
import { SpeechStateMachine, type SpeechEvent, type SpeechState } from '../services/speech/speechMachine';
import { BrowserSpeechService } from '../services/speech/BrowserSpeechService';
import { SpeechSynthesisService } from '../services/speech/SpeechSynthesisService';

const machine = new SpeechStateMachine();
interface SpeechStoreState {
  state: SpeechState; interim: string; draft: string; error: string | null;
  recognitionSupported: boolean; synthesisSupported: boolean;
  send: (e: SpeechEvent) => void; setInterim: (t: string) => void; setDraft: (t: string) => void; setError: (m: string | null) => void;
}
export const useSpeechStore = create<SpeechStoreState>((set) => {
  machine.subscribe((state) => set({ state }));
  return {
    state: machine.state, interim: '', draft: '', error: null,
    recognitionSupported: BrowserSpeechService.getCtor() !== null, synthesisSupported: SpeechSynthesisService.isSupported(),
    send: (e) => { machine.send(e); },
    setInterim: (interim) => set({ interim }), setDraft: (draft) => set({ draft }), setError: (error) => set({ error }),
  };
});
