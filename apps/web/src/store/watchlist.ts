import { create } from 'zustand';
import type { WatchlistToken } from '@solbrief/shared';

interface WatchlistState {
  tokens: WatchlistToken[];
  setTokens: (tokens: WatchlistToken[]) => void;
  addToken: (token: WatchlistToken) => void;
  removeToken: (tokenAddress: string) => void;
}

export const useWatchlistStore = create<WatchlistState>((set) => ({
  tokens: [],
  setTokens: (tokens) => set({ tokens }),
  addToken: (token) =>
    set((state) => ({ tokens: [...state.tokens, token] })),
  removeToken: (tokenAddress) =>
    set((state) => ({
      tokens: state.tokens.filter((t) => t.tokenAddress !== tokenAddress),
    })),
}));
