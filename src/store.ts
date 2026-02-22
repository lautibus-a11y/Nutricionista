import { create } from 'zustand';

interface UserState {
  user: any | null;
  role: 'nutritionist' | 'patient' | null;
  setUser: (user: any, role: 'nutritionist' | 'patient' | null) => void;
  logout: () => void;
}

export const useAuthStore = create<UserState>((set) => ({
  user: null,
  role: null,
  setUser: (user, role) => set({ user, role }),
  logout: () => set({ user: null, role: null }),
}));

interface AppState {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  isDarkMode: false,
  toggleDarkMode: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
}));
