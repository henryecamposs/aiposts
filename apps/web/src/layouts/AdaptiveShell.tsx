// Fecha y hora: 2026-11-29 07:39:30-04:00
// Layout Dual Adaptativo: Desktop (Sidebar colapsable + Topbar) y Móvil /m (Bottom Bar + Bottom Drawer ≡) con Bots, Tienda y Suscripción

import React, { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Home,
  GitBranch,
  ShoppingBag,
  MessageSquare,
  Sparkles,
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
  ShieldCheck,
  LayoutGrid,
} from 'lucide-react';
import { useAppStore } from '@aiposts/core';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { BottomDrawer, Button, Badge } from '@/components/ui/Primitives';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';
import { useSubscriptionQuery, useWorkspacesQuery } from '@/hooks/queries/useAppQueries';
import { getDataProvider } from '@/services/data-client';
import { cn } from '@/lib/cn';

export type AppSectionId =
  | 'dashboard'
  | 'flows'
  | 'store'
  | 'inbox'
  | 'publications'
  | 'posts_studio'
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
    { id: 'flows', label: 'Bots', Icon: GitBranch },
    { id: 'store', label: 'Tienda', Icon: ShoppingBag },
    { id: 'inbox', label: 'Mensajes', Icon: MessageSquare },
    { id: 'publications', label: 'Publicaciones', Icon: LayoutGrid },
    { id: 'posts_studio', label: 'Posts Studio', Icon: Sparkles },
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
    { id: 'flows', label: 'Bots', Icon: GitBranch },
    { id: 'store', label: 'Tienda', Icon: ShoppingBag },
    { id: 'inbox', label: 'Mensajes', Icon: MessageSquare },
    { id: 'contacts', label: 'Clientes', Icon: Users },
  ];

const MOBILE_DRAWER_ITEMS: Array<{
  id: AppSectionId;
  label: string;
  hint: string;
  Icon: React.FC<{ className?: string }>;
}> = [
    { id: 'publications', label: 'Publicaciones FB & IG', hint: 'Métricas, ranking y comentarios en modal', Icon: LayoutGrid },
    { id: 'posts_studio', label: 'Posts Studio', hint: 'Posts IA, Videos Reels y Colas', Icon: Sparkles },
    { id: 'channels', label: 'Redes y Widget Web', hint: 'Instagram, WhatsApp y botón web', Icon: Share2 },
    { id: 'settings', label: 'Ajustes y Suscripción', hint: 'Tu negocio, equipo y plan', Icon: Settings },
  ];

const SECTION_TITLES: Record<AppSectionId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Inicio', subtitle: 'Resumen rápido de tus bots, ventas, mensajes y publicaciones' },
  flows: {
    title: 'Bots Inteligentes',
    subtitle: 'Automatiza respuestas, catálogo de productos, pedidos y atención con IA',
  },
  store: {
    title: 'Tienda, Catálogo y Pedidos',
    subtitle: 'Gestiona tus productos, sucursales, métodos de pago y ventas',
  },
  inbox: { title: 'Mensajes y Agentes', subtitle: 'Todos tus chats omnicanal y derivaciones a agentes humanos' },
  publications: {
    title: 'Publicaciones Facebook & Instagram',
    subtitle: 'Analíticas por red, ranking por interacción y gestión unificada de comentarios y DM',
  },
  posts_studio: {
    title: 'Posts Studio (Creación & Programación)',
    subtitle: 'Crea publicaciones con IA, videos cortos verticales y gestiona tus colas de publicación',
  },
  create: { title: 'Crear Publicación', subtitle: 'Escribe tu idea y prepárala en segundos' },
  videos: { title: 'Crear Video', subtitle: 'Videos cortos verticales listos para redes' },
  queues: { title: 'Publicaciones Programadas', subtitle: 'Revisa y aprueba lo que saldrá en tus redes' },
  contacts: {
    title: 'Clientes y Ventas',
    subtitle: 'Cataloga clientes, revisa compras, agrega notas y analiza estadísticas',
  },
  channels: {
    title: 'Tus Redes y Botón Web',
    subtitle: 'Conecta WhatsApp, Instagram, Facebook y crea el Widget para tu sitio web',
  },
  settings: { title: 'Ajustes y Suscripción', subtitle: 'Preferencias de tu negocio, plan y apariencia' },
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

  const queryClient = useQueryClient();
  const { data: workspaces = [] } = useWorkspacesQuery();
  const { data: subscription } = useSubscriptionQuery();
  const currentWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  const headerInfo = SECTION_TITLES[activeSection];

  useEffect(() => {
    if (workspaces.length > 0 && !workspaces.some((w) => w.id === activeWorkspaceId)) {
      setActiveWorkspaceId(workspaces[0].id);
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspaceId]);

  const handleLogout = async () => {
    try {
      await getDataProvider().signOut();
    } catch {
      // continuar cerrando sesión local
    }
    queryClient.clear();
    logout();
  };

  const handleMobileDrawerNav = (id: AppSectionId) => {
    onNavigate(id);
    setMobileDrawerOpen(false);
  };

  /* ======================= MODO WEB MÓVIL (/m) ======================= */
  if (isMobile) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <header className="sticky top-0 z-30 bg-secondary/95 backdrop-blur-md border-b border-border px-4 h-14 flex items-center justify-between gap-2">
          <AIPostsLogo variant="compact" size="sm" />
          <div className="flex items-center gap-1.5">
            {workspaces.length > 0 && (
              <div className="relative">
                <select
                  aria-label="Cambiar de negocio"
                  value={activeWorkspaceId}
                  onChange={(e) => setActiveWorkspaceId(e.target.value)}
                  className="appearance-none bg-background/90 text-foreground text-xs font-semibold rounded-full pl-3 pr-7 py-1.5 max-w-[132px] truncate focus:outline-none border border-border shadow-2xs"
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}
            <Button variant="ghost" size="icon" className="h-9 w-9 text-secondary-foreground hover:bg-primary/10" onClick={toggleTheme} aria-label="Cambiar tema">
              {theme === 'light-smoke' ? <Moon className="w-4 h-4 text-primary" /> : <Sun className="w-4 h-4 text-primary" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 px-3.5 pt-4 pb-24 max-w-2xl w-full mx-auto">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold font-display text-primary leading-tight">{headerInfo.title}</h1>
              <p className="text-xs text-secondary-foreground/75">{headerInfo.subtitle}</p>
            </div>
            {activeSection === 'dashboard' && (
              <Button variant="accent" size="sm" onClick={() => onNavigate('flows')}>
                <Plus className="w-4 h-4" />
                <span>Bots</span>
              </Button>
            )}
          </div>
          {children}
        </main>

        <nav
          aria-label="Navegación móvil"
          className="fixed bottom-0 inset-x-0 z-40 bg-secondary/95 backdrop-blur-md border-t border-border px-1.5 pt-1.5 pb-safe"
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
                    active ? 'text-primary font-bold' : 'text-secondary-foreground/70 hover:text-secondary-foreground'
                  )}
                >
                  <span className={cn('p-1.5 rounded-xl transition', active ? 'bg-primary text-primary-foreground shadow-xs' : 'text-primary')}>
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
                mobileDrawerOpen ? 'text-primary font-bold' : 'text-secondary-foreground/70 hover:text-secondary-foreground'
              )}
              aria-label="Más opciones"
            >
              <span className={cn('p-1.5 rounded-xl transition', mobileDrawerOpen ? 'bg-primary text-primary-foreground shadow-xs' : 'text-primary')}>
                <Menu className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-semibold leading-none">Más</span>
            </button>
          </div>
        </nav>

        <BottomDrawer
          open={mobileDrawerOpen}
          title="Más módulos y herramientas"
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
              <Button variant="danger" size="sm" onClick={handleLogout}>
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
    <div className="min-h-screen bg-background text-foreground flex items-stretch">
      <aside
        className={cn(
          'self-stretch min-h-screen bg-secondary border-r border-border flex flex-col transition-all duration-200 shrink-0 z-30',
          sidebarCollapsed ? 'w-[64px]' : 'w-[196px]'
        )}
      >
        <div className={cn('h-16 px-3 flex items-center border-b border-border', sidebarCollapsed ? 'justify-center' : 'justify-between')}>
          <AIPostsLogo variant={sidebarCollapsed ? 'icon' : 'compact'} size="sm" />
          {!sidebarCollapsed && (
            <Button variant="ghost" size="icon" className="h-7 w-7 text-secondary-foreground hover:bg-primary/10" onClick={toggleSidebar} aria-label="Contraer menú">
              <PanelLeftClose className="w-4 h-4" />
            </Button>
          )}
        </div>

        {!sidebarCollapsed && workspaces.length > 0 && (
          <div className="px-2.5 pt-2.5 pb-2 space-y-1.5">
            <label className="block text-[10px] font-bold text-secondary-foreground/75 px-1 uppercase tracking-wider">Tu negocio</label>
            <div className="relative">
              <select
                value={activeWorkspaceId}
                onChange={(e) => setActiveWorkspaceId(e.target.value)}
                className="w-full appearance-none bg-background/90 border border-border rounded-xl px-2.5 py-1.5 pr-7 text-xs font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer truncate shadow-2xs"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {subscription && (
              <div className="px-2 py-1.5 rounded-xl bg-background/80 border border-border/80 text-foreground flex items-center justify-between text-[11px] font-semibold shadow-2xs">
                <span className="inline-flex items-center gap-1 truncate font-bold text-primary">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                  Plan {subscription.planTier.toUpperCase()}
                </span>
                <span className="font-mono text-[10px] text-accent font-bold">● Activo</span>
              </div>
            )}
          </div>
        )}

        <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto" aria-label="Menú principal">
          {DESKTOP_NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                title={sidebarCollapsed ? label : undefined}
                className={cn(
                  'w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition cursor-pointer',
                  sidebarCollapsed && 'justify-center px-0',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25 font-bold'
                    : 'text-secondary-foreground/80 hover:bg-primary/15 hover:text-secondary-foreground'
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-primary-foreground' : 'text-primary')} />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border flex flex-col gap-1.5 sticky bottom-0 bg-secondary z-10">
          {sidebarCollapsed && (
            <Button variant="ghost" size="icon" className="mx-auto text-secondary-foreground hover:bg-primary/10" onClick={toggleSidebar} aria-label="Expandir menú">
              <PanelLeftOpen className="w-4 h-4" />
            </Button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              'w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-secondary-foreground/75 hover:text-destructive hover:bg-destructive/10 transition cursor-pointer',
              sidebarCollapsed && 'justify-center px-0'
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Cerrar sesión</span>}
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-secondary/95 backdrop-blur-md border-b border-border px-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold font-display text-primary truncate">{headerInfo.title}</h1>
            <p className="text-xs text-secondary-foreground/75 truncate">{headerInfo.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {manualMode === 'desktop' && (
              <Button
                variant="outline"
                size="sm"
                className="bg-background/80 border-border text-foreground hover:bg-background"
                onClick={() => setManualMode('mobile')}
              >
                <Smartphone className="w-4 h-4 text-primary" />
                <span>Vista Móvil</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="bg-background/80 border-border text-foreground hover:bg-background"
              onClick={toggleTheme}
              aria-label="Cambiar entre modo claro y oscuro"
            >
              {theme === 'light-smoke' ? <Moon className="w-4 h-4 text-primary" /> : <Sun className="w-4 h-4 text-primary" />}
            </Button>
            <Button variant="accent" size="md" onClick={() => onNavigate('flows')} className="font-bold shadow-sm">
              <GitBranch className="w-4 h-4" />
              <span>Programar Bot</span>
            </Button>
            {currentWorkspace && (
              <Badge tone="soft" className="hidden xl:inline-flex py-1.5 px-3 bg-background/80 border border-border text-primary font-bold">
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
