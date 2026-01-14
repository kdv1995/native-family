import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Profile, SyncStatus } from './types';

type AppState = {
  session: Session | null;
  profile: Profile | null;
  householdId: string | null;
  householdName: string | null;
  syncStatus: SyncStatus;
  outboxLength: number;
  isOnline: boolean;
  introCompleted: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setHousehold: (householdId: string | null, householdName?: string | null) => void;
  setSyncStatus: (status: SyncStatus) => void;
  setOutboxLength: (length: number) => void;
  setIsOnline: (isOnline: boolean) => void;
  setIntroCompleted: (done: boolean) => void;
  reset: () => void;
};

const storage = createJSONStorage(() => AsyncStorage);

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      session: null,
      profile: null,
      householdId: null,
      householdName: null,
      syncStatus: 'idle',
      outboxLength: 0,
      isOnline: true,
      introCompleted: false,
      setSession: (session) => set({ session }),
      setProfile: (profile) => set({ profile }),
      setHousehold: (householdId, householdName = null) => set({ householdId, householdName }),
      setSyncStatus: (syncStatus) => set({ syncStatus }),
      setOutboxLength: (outboxLength) => set({ outboxLength }),
      setIsOnline: (isOnline) => set({ isOnline }),
      setIntroCompleted: (introCompleted) => set({ introCompleted }),
      reset: () =>
        set({
          session: null,
          profile: null,
          householdId: null,
          householdName: null,
          syncStatus: 'idle',
          outboxLength: 0,
          introCompleted: false,
        }),
    }),
    {
      name: 'family-app-store',
      storage,
      partialize: (state) => ({
        householdId: state.householdId,
        householdName: state.householdName,
        profile: state.profile,
        introCompleted: state.introCompleted,
      }),
    }
  )
);
