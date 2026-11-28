// Fecha y hora: 2026-11-28 08:39:30-04:00
// Store global de estado de cliente (Zustand) — agnóstico al DOM

import { create } from 'zustand';
import type { AppUser, DataSourceMode, ThemeMode } from '../types/index.js';
import { MOCK_USER } from '../data/mocks.js';
import { getPlatformStorage } from '../lib/platform.js';

export interface AppClientState {
  theme: ThemeMode;
  dataSource: DataSourceMode;
  allowDataSwitch: boolean;
  isAuthenticated: boolean;
  currentUser: AppUser | null;
  activeWorkspaceId: string;
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDataSource: (mode: DataSourceMode) => void;
  initEnvConfig: (opts: { defaultTheme?: ThemeMode; defaultDataSource?: DataSourceMode; allowDataSwitch?: boolean }) => void;
  loginDemo: (user?: AppUser) => void;
  logout: () => void;
  setActiveWorkspaceId: (workspaceId: string) => void;
  toggleSidebar: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
}

const THEME_STORAGE_KEY = 'aiposts_theme_v1';

export const useAppStore = create<AppClientState>((set, get) => ({
  theme: 'light-smoke',
  dataSource: 'mock',
  allowDataSwitch: true,
  isAuthenticated: true, // Inicia directo en el panel demo; permite cerrar sesión para ver la pantalla de acceso
  currentUser: MOCK_USER,
  activeWorkspaceId: 'ws-aipos',
  sidebarCollapsed: false,
  mobileDrawerOpen: false,

  setTheme: (theme) => {
    getPlatformStorage().setItem(THEME_STORAGE_KEY, theme);
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light-smoke' ? 'dark-smoke' : 'light-smoke';
    getPlatformStorage().setItem(THEME_STORAGE_KEY, next);
    set({ theme: next });
  },

  setDataSource: (dataSource) => set({ dataSource }),

  initEnvConfig: ({ defaultTheme, defaultDataSource, allowDataSwitch }) => {
    const savedTheme = getPlatformStorage().getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    set({
      theme: savedTheme === 'dark-smoke' || savedTheme === 'light-smoke' ? savedTheme : (defaultTheme ?? 'light-smoke'),
      dataSource: defaultDataSource ?? 'mock',
      allowDataSwitch: allowDataSwitch ?? false,
    });
  },

  loginDemo: (user = MOCK_USER) => set({ isAuthenticated: true, currentUser: user }),
  logout: () => set({ isAuthenticated: false, currentUser: null, mobileDrawerOpen: false }),
  setActiveWorkspaceId: (activeWorkspaceId) => set({ activeWorkspaceId }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),
}));
