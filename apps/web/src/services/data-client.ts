// Fecha y hora: 2026-12-08 14:44:00-04:00
// Fábrica del proveedor de datos en web según .env (VITE_DATA_SOURCE) y estado del store

import {
  createDataProvider,
  useAppStore,
  type DataSourceMode,
  type IDataProvider,
} from '@aiposts/core';

let cachedMode: DataSourceMode | null = null;
let cachedProvider: IDataProvider | null = null;

export function getEnvDefaults(): {
  defaultDataSource: DataSourceMode;
  allowDataSwitch: boolean;
  defaultTheme: 'light-smoke' | 'dark-smoke';
} {
  const rawSource = String(import.meta.env.VITE_DATA_SOURCE ?? 'supabase').toLowerCase();
  const defaultDataSource: DataSourceMode =
    rawSource === 'mock' || rawSource === 'linveo' ? rawSource : 'supabase';
  const allowDataSwitch = String(import.meta.env.VITE_ALLOW_DATA_SWITCH ?? 'true') === 'true';
  const rawTheme = String(import.meta.env.VITE_DEFAULT_THEME ?? 'dark-smoke');
  const defaultTheme = rawTheme === 'light-smoke' ? 'light-smoke' : 'dark-smoke';
  return { defaultDataSource, allowDataSwitch, defaultTheme };
}

export function getDataProvider(forceMode?: DataSourceMode): IDataProvider {
  const mode = forceMode ?? useAppStore.getState().dataSource;
  if (cachedProvider && cachedMode === mode) {
    return cachedProvider;
  }
  cachedMode = mode;
  cachedProvider = createDataProvider({
    mode,
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    botWorkerUrl:
      import.meta.env.VITE_BOT_WORKER_URL || 'https://botdpanasoft.dpana.workers.dev',
    linveoApiUrl: import.meta.env.VITE_LINVEO_API_URL,
  });
  return cachedProvider;
}
