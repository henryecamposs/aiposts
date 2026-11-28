// Fecha y hora: 2026-11-28 08:37:00-04:00
// Capa de seguridad y permisos RBAC por Workspace (desacoplada del DOM para Web y Expo React Native)

import type { WorkspaceRole } from '../types/index.js';

export type WorkspacePermission =
  | 'workspace:manage'
  | 'channels:connect'
  | 'flows:edit'
  | 'inbox:reply'
  | 'content:create'
  | 'queue:publish'
  | 'contacts:manage';

const ROLE_MATRIX: Record<WorkspaceRole, WorkspacePermission[]> = {
  owner: [
    'workspace:manage',
    'channels:connect',
    'flows:edit',
    'inbox:reply',
    'content:create',
    'queue:publish',
    'contacts:manage',
  ],
  admin: [
    'workspace:manage',
    'channels:connect',
    'flows:edit',
    'inbox:reply',
    'content:create',
    'queue:publish',
    'contacts:manage',
  ],
  agent: ['inbox:reply', 'contacts:manage'],
  editor: ['content:create', 'queue:publish'],
};

export function canPerform(role: WorkspaceRole, permission: WorkspacePermission): boolean {
  return ROLE_MATRIX[role]?.includes(permission) ?? false;
}

export function getRoleDisplayName(role: WorkspaceRole): string {
  switch (role) {
    case 'owner':
      return 'Dueño';
    case 'admin':
      return 'Administrador';
    case 'agent':
      return 'Atención al cliente';
    case 'editor':
      return 'Creador de contenido';
  }
}

export function maskAccountId(raw: string): string {
  if (raw.length <= 6) return '••••••';
  return `${raw.slice(0, 3)}••••${raw.slice(-3)}`;
}
