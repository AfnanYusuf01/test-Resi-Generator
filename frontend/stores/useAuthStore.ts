import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { decodeToken, removeToken, setToken } from '@/lib/auth';
import type { JWTPayload } from '@/lib/auth';

interface AuthState {
  token: string | null;
  user: JWTPayload | null;
  isAuthenticated: boolean;
  login: (token: string) => void;
  logout: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,

      login: (token: string) => {
        setToken(token);
        const user = decodeToken();
        set({
          token,
          user,
          isAuthenticated: !!user,
        });
      },

      logout: () => {
        removeToken();
        set({
          token: null,
          user: null,
          isAuthenticated: false,
        });
      },

      hydrate: () => {
        const user = decodeToken();
        if (user) {
          set({
            user,
            isAuthenticated: true,
          });
        } else {
          set({
            token: null,
            user: null,
            isAuthenticated: false,
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      // Only persist the token, user will be derived from token on hydration
      partialize: (state) => ({ token: state.token }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrate();
        }
      },
    }
  )
);
