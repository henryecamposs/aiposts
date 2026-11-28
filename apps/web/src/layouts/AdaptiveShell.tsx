// Fecha y hora: 2026-11-28 08:46:00-04:00
// Layout Dual Adaptativo: Desktop (Sidebar colapsable + Topbar) y Móvil /m (Bottom Bar 5 iconos + Bottom Drawer ≡)

import React from 'react';
import {
  Home,
  GitBranch,
  MessageSquare,
  Sparkles,
  Clapperboard,
  CalendarClock,
  Users,
  Share2,
  Settings,
  Menu,
  Sun,
  Moon,
  Plus,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { useAppStore } from '@aiposts/core';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { BottomDrawer, Button, Badge } from '@/components/ui/Primitives';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';
import { useWorkspacesQuery } from '@/hooks/queries/useAppQueries';
import { cn } from '@/lib/cn';

export type AppSectionId =
  | 'dashboard'
  | 'flows'
  | 'inbox'
  | 'create'
  | 'videos'
  | 'queues'
  | 'contacts'
  | 'channels'
  | 'settings';

export const DESKTOP_NAV_ITEMS: Array<{
  id: AppSectionId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Inicio', Icon: Home },
  { id: 'flows', label: 'Respuestas', Icon: GitBranch },
  { id: 'inbox', label: 'Mensajes', Icon: MessageSquare },
  { id: 'create', label: 'Crear', Icon: Sparkles },
  { id: 'videos', label: 'Videos', Icon: Clapperboard },
  { id: 'queues', label: 'Programados', Icon: CalendarClock },
  { id: 'contacts', label: 'Clientes', Icon: Users },
  { id: 'channels', label: 'Redes', Icon: Share2 },
  { id: 'settings', label: 'Ajustes', Icon: Settings },
];

const MOBILE_PRIMARY_TABS: Array<{
  id: AppSectionId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Inicio', Icon: Home },
  { id: 'flows', label: 'Respuestas', Icon: GitBranch },
  { id: 'inbox', label: 'Mensajes', Icon: MessageSquare },
  { id: 'create', label: 'Crear', Icon: Sparkles },
  { id: 'queues', label: 'Programados', Icon: CalendarClock },
];

const MOBILE_DRAWER_ITEMS: Array<{
  id: AppSectionId;
  label: string;
  hint: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'videos', label: 'Videos', hint: 'Videos cortos verticales', Icon: Clapperboard },
  { id: 'contacts', label: 'Clientes', hint: 'Personas y etiquetas', Icon: Users },
  { id: 'channels', label: 'Redes', hint: 'Instagram, WhatsApp y más', Icon: Share2 },
  { id: 'settings', label: 'Ajustes', hint: 'Tu negocio y equipo', Icon: Settings },
];

const SECTION_TITLES: Record<AppSectionId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Inicio', subtitle: 'Resumen rápido de tus mensajes y publicaciones' },
  flows: { title: 'Respuestas Automáticas', subtitle: 'Responde comentarios y mensajes sin estar conectado' },
  inbox: { title: 'Mensajes', subtitle: 'Todos tus chats en un solo lugar' },
  create: { title: 'Crear Publicación', subtitle: 'Escribe tu idea y prepárala en segundos' },
  videos: { title: 'Crear Video', subtitle: 'Videos cortos verticales listos para redes' },
  queues: { title: 'Publicaciones Programadas', subtitle: 'Revisa y aprueba lo que saldrá en tus redes' },
  contacts: { title: 'Clientes', subtitle: 'Personas que te han escrito y sus intereses' },
  channels: { title: 'Tus Redes', subtitle: 'Conecta tus cuentas con un clic' },
  settings: { title: 'Ajustes', subtitle: 'Preferencias de tu negocio y apariencia' },
};

interface AdaptiveShellProps {
  activeSection: AppSectionId;
  onNavigate: (section: AppSectionId) => void;
  children: React.ReactNode;
}

export const AdaptiveShell: React.FC<AdaptiveShellProps> = ({
  activeSection,
  onNavigate,
  children,
}) => {
  const { isMobile, manualMode, setManualMode } = useResponsiveMode();
  const {
    theme,
    toggleTheme,
    activeWorkspaceId,
    setActiveWorkspaceId,
    sidebarCollapsed,
    toggleSidebar,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    logout,
  } = useAppStore();

  const { data: workspaces = [] } = useWorkspacesQuery();
  const currentWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  const headerInfo = SECTION_TITLES[activeSection];

  const handleMobileDrawerNav = (id: AppSectionId) => {
    onNavigate(id);
    setMobileDrawerOpen(false);
  };

  /* ======================= MODO WEB MÓVIL (/m) ======================= */
  if (isMobile) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* Header Móvil Compacto */}
        <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-border px-4 h-14 flex items-center justify-between gap-2">
          <AIPostsLogo variant="compact" size="sm" />
          <div className="flex items-center gap-1.5">
            {workspaces.length > 0 && (
              <div className="relative">
                <select
                  aria-label="Cambiar de negocio"
                  value={activeWorkspaceId}
                  onChange={(e) => setActiveWorkspaceId(e.target.value)}
                  className="appearance-none bg-secondary text-secondary-foreground text-xs font-semibold rounded-full pl-3 pr-7 py-1.5 max-w-[132px] truncate focus:outline-none"
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-secondary-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={toggleTheme} aria-label="Cambiar tema">
              {theme === 'light-smoke' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </Button>
          </div>
        </header>

        {/* Contenido Principal Móvil */}
        <main className="flex-1 px-3.5 pt-4 pb-24 max-w-2xl w-full mx-auto">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold font-display text-foreground leading-tight">{headerInfo.title}</h1>
              <p className="text-xs text-muted-foreground">{headerInfo.subtitle}</p>
            </div>
            {activeSection === 'dashboard' && (
              <Button variant="accent" size="sm" onClick={() => onNavigate('create')}>
                <Plus className="w-4 h-4" />
                <span>Crear</span>
              </Button>
            )}
          </div>
          {children}
        </main>

        {/* Barra Inferior Fija: 5 Iconos Principales + Botón ≡ (Más) */}
        <nav
          aria-label="Navegación móvil"
          className="fixed bottom-0 inset-x-0 z-40 bg-card/98 backdrop-blur-md border-t border-border px-1.5 pt-1.5 pb-safe"
        >
          <div className="grid grid-cols-6 items-center max-w-xl mx-auto">
            {MOBILE_PRIMARY_TABS.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className={cn(
                    'flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl min-h-[48px] transition cursor-pointer',
                    active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span className={cn('p-1.5 rounded-xl transition', active && 'bg-secondary')}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-semibold leading-none truncate max-w-full">{label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl min-h-[48px] transition cursor-pointer',
                mobileDrawerOpen ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
              aria-label="Más opciones"
            >
              <span className={cn('p-1.5 rounded-xl transition', mobileDrawerOpen && 'bg-secondary')}>
                <Menu className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-semibold leading-none">Más</span>
            </button>
          </div>
        </nav>

        {/* Bottom Drawer Nativo (≡) */}
        <BottomDrawer
          open={mobileDrawerOpen}
          title="Más opciones"
          subtitle={currentWorkspace ? `Negocio activo: ${currentWorkspace.name}` : undefined}
          onClose={() => setMobileDrawerOpen(false)}
        >
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            {MOBILE_DRAWER_ITEMS.map(({ id, label, hint, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleMobileDrawerNav(id)}
                  className={cn(
                    'p-3.5 rounded-2xl border text-left transition flex flex-col gap-2 cursor-pointer',
                    active
                      ? 'bg-secondary border-primary/40 text-secondary-foreground'
                      : 'bg-background border-border hover:border-primary/30'
                  )}
                >
                  <span className="w-9 h-9 rounded-xl bg-secondary text-primary flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-foreground">{label}</div>
                    <div className="text-[11px] text-muted-foreground leading-snug">{hint}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-3 border-t border-border">
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-background border border-border">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {theme === 'light-smoke' ? <Sun className="w-4 h-4 text-primary" /> : <Moon className="w-4 h-4 text-primary" />}
                <span>Apariencia</span>
              </div>
              <Button variant="secondary" size="sm" onClick={toggleTheme}>
                {theme === 'light-smoke' ? 'Cambiar a Oscuro' : 'Cambiar a Claro'}
              </Button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setManualMode('desktop');
                  setMobileDrawerOpen(false);
                }}
              >
                <Monitor className="w-4 h-4" />
                <span>Vista Escritorio</span>
              </Button>
              <Button variant="danger" size="sm" onClick={logout}>
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
              </Button>
            </div>
          </div>
        </BottomDrawer>
      </div>
    );
  }

  /* ======================= MODO WEB DESKTOP (/) ======================= */
  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar Izquierda */}
      <aside
        className={cn(
          'sticky top-0 h-screen bg-card border-r border-border flex flex-col transition-all duration-200 shrink-0 z-30',
          sidebarCollapsed ? 'w-[76px]' : 'w-[244px]'
        )}
      >
        <div className={cn('h-16 px-4 flex items-center border-b border-border', sidebarCollapsed ? 'justify-center' : 'justify-between')}>
          <AIPostsLogo variant={sidebarCollapsed ? 'icon' : 'compact'} size="md" />
          {!sidebarCollapsed && (
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleSidebar} aria-label="Contraer menú">
              <PanelLeftClose className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Selector de Negocio / Workspace */}
        {!sidebarCollapsed && workspaces.length > 0 && (
          <div className="px-3 pt-3 pb-2">
            <label className="block text-[11px] font-semibold text-muted-foreground px-1 mb-1">Tu negocio</label>
            <div className="relative">
              <select
                value={activeWorkspaceId}
                onChange={(e) => setActiveWorkspaceId(e.target.value)}
                className="w-full appearance-none bg-background border border-border rounded-xl px-3 py-2 pr-8 text-sm font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}

        {/* Menú Principal */}
        <nav className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto" aria-label="Menú principal">
          {DESKTOP_NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                title={sidebarCollapsed ? label : undefined}
                className={cn(
                  'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer',
                  sidebarCollapsed && 'justify-center px-0',
                  active
                    ? 'bg-secondary text-secondary-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                )}
              >
                <Icon className={cn('w-[18px] h-[18px] shrink-0', active && 'text-primary')} />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Pie Sidebar */}
        <div className="p-3 border-t border-border flex flex-col gap-1.5">
          {sidebarCollapsed && (
            <Button variant="ghost" size="icon" className="mx-auto" onClick={toggleSidebar} aria-label="Expandir menú">
              <PanelLeftOpen className="w-4 h-4" />
            </Button>
          )}
          <button
            type="button"
            onClick={logout}
            className={cn(
              'w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition cursor-pointer',
              sidebarCollapsed && 'justify-center px-0'
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Cerrar sesión</span>}
          </button>
        </div>
      </aside>

      {/* Área de Trabajo */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar Compacta */}
        <header className="sticky top-0 z-20 h-16 bg-card/90 backdrop-blur-md border-b border-border px-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold font-display text-foreground truncate">{headerInfo.title}</h1>
            <p className="text-xs text-muted-foreground truncate">{headerInfo.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {manualMode === 'desktop' && (
              <Button variant="outline" size="sm" onClick={() => setManualMode('mobile')}>
                <Smartphone className="w-4 h-4" />
                <span>Vista Móvil</span>
              </Button>
            )}
            <Button variant="outline" size="icon" onClick={toggleTheme} aria-label="Cambiar entre modo claro y oscuro">
              {theme === 'light-smoke' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </Button>
            <Button variant="accent" size="md" onClick={() => onNavigate('create')}>
              <Plus className="w-4 h-4" />
              <span>Crear Publicación</span>
            </Button>
            {currentWorkspace && (
              <Badge tone="soft" className="hidden xl:inline-flex py-1.5 px-3">
                {currentWorkspace.name}
              </Badge>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
