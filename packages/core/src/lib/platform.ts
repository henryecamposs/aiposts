// Fecha y hora: 2026-11-28 08:37:30-04:00
// Utilidades de zona horaria (America/Caracas UTC-4 por defecto) y puente de almacenamiento agnóstico

export const DEFAULT_TIMEZONE = 'America/Caracas';

export function formatCaracasTime(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('es-VE', {
      timeZone: DEFAULT_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return 'Ahora';
  }
}

export function formatFriendlyDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('es-VE', {
      timeZone: DEFAULT_TIMEZONE,
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return 'Hoy';
  }
}

export interface PlatformStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryFallback = new Map<string, string>();

let activeStorage: PlatformStorage = {
  getItem: (key) => memoryFallback.get(key) ?? null,
  setItem: (key, value) => {
    memoryFallback.set(key, value);
  },
  removeItem: (key) => {
    memoryFallback.delete(key);
  },
};

export function registerPlatformStorage(storage: PlatformStorage): void {
  activeStorage = storage;
}

export function getPlatformStorage(): PlatformStorage {
  return activeStorage;
}
