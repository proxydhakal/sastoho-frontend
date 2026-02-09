import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { sessionManager } from '../lib/sessionManager';

interface User {
  id: number;
  email: string;
  full_name: string;
  is_superuser: boolean;
  role: string;
  phone_number?: string;
  profile_image?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: (user) => {
        // Don't clear session here - let Login component handle it after merge
        // Session will be cleared after cart merge completes
        set({ user, isAuthenticated: true });
      },
      logout: () => {
        // Clear guest session on logout
        sessionManager.clearSession();
        set({ user: null, isAuthenticated: false });
      },
      updateUser: (user) => set({ user }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: !!state.user }),
    }
  )
);
