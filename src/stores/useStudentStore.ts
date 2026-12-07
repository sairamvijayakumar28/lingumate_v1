import { create } from 'zustand';
import { StudentMemoryService, type ProfileInput } from '../services/memory/StudentMemoryService';
import type { Profile } from '../types';

interface StudentState {
  profile: Profile | null; status: 'idle' | 'loading' | 'ready' | 'error'; error: string | null;
  load: () => Promise<void>; createProfile: (i: ProfileInput) => Promise<void>; updateProfile: (p: Partial<Omit<Profile, 'id'>>) => Promise<void>;
  reset: () => void;
}
export const useStudentStore = create<StudentState>((set) => ({
  profile: null, status: 'idle', error: null,
  load: async () => {
    set({ status: 'loading', error: null });
    try { set({ profile: await StudentMemoryService.getProfile(), status: 'ready' }); }
    catch (e) { set({ status: 'error', error: e instanceof Error ? e.message : 'Could not open local storage.' }); }
  },
  createProfile: async (i) => { set({ profile: await StudentMemoryService.createProfile(i), status: 'ready' }); },
  updateProfile: async (p) => { set({ profile: await StudentMemoryService.updateProfile(p) }); },
  reset: () => set({ profile: null, status: 'ready' }),
}));
