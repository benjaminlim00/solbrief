import { create } from 'zustand';
import type { User, TraderType } from '@solbrief/shared';

interface UserState {
  user: User | null;
  needsOnboarding: boolean;
  setUser: (user: User | null) => void;
  setNeedsOnboarding: (needs: boolean) => void;
  updateTraderType: (traderType: TraderType) => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  needsOnboarding: false,
  setUser: (user) => set({ user }),
  setNeedsOnboarding: (needsOnboarding) => set({ needsOnboarding }),
  updateTraderType: (traderType) =>
    set((state) => ({
      user: state.user ? { ...state.user, traderType } : null,
    })),
}));
