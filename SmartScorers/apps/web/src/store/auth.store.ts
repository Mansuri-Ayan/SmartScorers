import type { AuthSessionPayload, AuthUserProfile } from "@smartscorers/shared";
import { create } from "zustand";

interface AuthState {
  accessToken: string | null;
  user: AuthUserProfile | null;
  isInitialized: boolean;
  setSession: (session: AuthSessionPayload) => void;
  setUser: (user: AuthUserProfile) => void;
  clearAuth: () => void;
  markInitialized: () => void;
}

/** In-memory auth session store; access token is never written to web storage. */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isInitialized: false,
  setSession: (session) =>
    set({
      accessToken: session.accessToken,
      user: session.user,
      isInitialized: true,
    }),
  setUser: (user) => set({ user }),
  clearAuth: () =>
    set({
      accessToken: null,
      user: null,
      isInitialized: true,
    }),
  markInitialized: () => set({ isInitialized: true }),
}));
