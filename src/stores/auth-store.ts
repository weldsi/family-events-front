import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { normalizeAuthUser } from '@/lib/me-mapper';
import type { AuthUser } from '@/types/user';

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  setSession: (payload: { accessToken: string; refreshToken: string; user: AuthUser }) => void;
  updateTokens: (accessToken: string, refreshToken: string) => void;
  syncAuthUser: (user: AuthUser) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: (payload) =>
        set({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
          user: normalizeAuthUser(payload.user),
        }),
      updateTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      syncAuthUser: (user) => set({ user: normalizeAuthUser(user) }),
      clear: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    {
      name: 'family-events-auth',
      partialize: (state) => ({
        refreshToken: state.refreshToken,
        user: state.user,
      }),
      merge: (persisted, current) => {
        const merged = { ...current, ...(persisted as Partial<AuthState>) };
        if (merged.user) {
          merged.user = normalizeAuthUser(merged.user);
        }
        return merged;
      },
    },
  ),
);
