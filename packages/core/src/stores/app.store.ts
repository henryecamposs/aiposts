// Fecha y hora: 2026-12-08 14:42:00-04:00
// Store global de estado de cliente (Zustand) — agnóstico al DOM (Soporta Producción Supabase y Modo Demo)

import { create } from 'zustand';
import type { AppUser, DataSourceMode, ThemeMode } from '../types/index.js';
import { MOCK_USER } from '../data/mocks.js';
import { getPlatformStorage } from '../lib/platform.js';

export interface AppClientState {
  theme: ThemeMode;
  dataSource: DataSourceMode;
  allowDataSwitch: boolean;
  isAuthenticated: boolean;
  authChecked: boolean;
  currentUser: AppUser | null;
  activeWorkspaceId: string;
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  pendingPublicationId: string | null;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDataSource: (mode: DataSourceMode) => void;
  initEnvConfig: (opts: {
    defaultTheme?: ThemeMode;
    defaultDataSource?: DataSourceMode;
    allowDataSwitch?: boolean;
  }) => void;
  setAuthSession: (user: AppUser | null, workspaceId?: string) => void;
  setAuthChecked: (checked: boolean) => void;
  loginDemo: (user?: AppUser) => void;
  logout: () => void;
  setActiveWorkspaceId: (workspaceId: string) => void;
  toggleSidebar: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setPendingPublicationId: (postId: string | null) => void;
}

const THEME_STORAGE_KEY = 'aiposts_theme_v1';
const WORKSPACE_STORAGE_KEY = 'aiposts_active_ws_v2';

export const useAppStore = create<AppClientState>((set, get) => ({
  theme: 'dark-smoke',
  dataSource: 'supabase',
  allowDataSwitch: true,
  isAuthenticated: false,
  authChecked: false,
  currentUser: null,
  activeWorkspaceId: '',
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  pendingPublicationId: null,

  setTheme: (theme) => {
    getPlatformStorage().setItem(THEME_STORAGE_KEY, theme);
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light-smoke' ? 'dark-smoke' : 'light-smoke';
    getPlatformStorage().setItem(THEME_STORAGE_KEY, next);
    set({ theme: next });
  },

  setDataSource: (dataSource) => {
    if (dataSource === 'mock') {
      set({
        dataSource,
        isAuthenticated: true,
        authChecked: true,
        currentUser: get().currentUser ?? MOCK_USER,
        activeWorkspaceId: 'ws-aipos',
      });
    } else {
      set({ dataSource, activeWorkspaceId: '' });
    }
  },

  initEnvConfig: ({ defaultTheme, defaultDataSource, allowDataSwitch }) => {
    const savedTheme = getPlatformStorage().getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    const savedWs = getPlatformStorage().getItem(WORKSPACE_STORAGE_KEY) ?? '';
    const mode = defaultDataSource ?? 'supabase';
    if (mode === 'mock') {
      set({
        theme: savedTheme === 'dark-smoke' || savedTheme === 'light-smoke' ? savedTheme : (defaultTheme ?? 'dark-smoke'),
        dataSource: 'mock',
        allowDataSwitch: allowDataSwitch ?? true,
        isAuthenticated: true,
        authChecked: true,
        currentUser: MOCK_USER,
        activeWorkspaceId: 'ws-aipos',
      });
      return;
    }
    set({
      theme: savedTheme === 'dark-smoke' || savedTheme === 'light-smoke' ? savedTheme : (defaultTheme ?? 'dark-smoke'),
      dataSource: mode,
      allowDataSwitch: allowDataSwitch ?? false,
      activeWorkspaceId: savedWs,
    });
  },

  setAuthSession: (user, workspaceId) =>
    set((state) => ({
      isAuthenticated: Boolean(user),
      authChecked: true,
      currentUser: user,
      activeWorkspaceId: workspaceId ?? state.activeWorkspaceId,
    })),

  setAuthChecked: (authChecked) => set({ authChecked }),

  loginDemo: (user = MOCK_USER) =>
    set({
      dataSource: 'mock',
      isAuthenticated: true,
      authChecked: true,
      currentUser: user,
      activeWorkspaceId: 'ws-aipos',
    }),

  logout: () => {
    getPlatformStorage().removeItem(WORKSPACE_STORAGE_KEY);
    set({
      isAuthenticated: false,
      authChecked: true,
      currentUser: null,
      activeWorkspaceId: '',
      mobileDrawerOpen: false,
    });
  },

  setActiveWorkspaceId: (activeWorkspaceId) => {
    if (activeWorkspaceId) {
      getPlatformStorage().setItem(WORKSPACE_STORAGE_KEY, activeWorkspaceId);
    }
    set({ activeWorkspaceId });
  },

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),
  setPendingPublicationId: (pendingPublicationId) => set({ pendingPublicationId }),
}));
