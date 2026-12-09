// Fecha y hora: 2026-12-08 14:44:30-04:00
// Aplicación principal AIPosts (Dual Theme Smoke + Supabase Auth + Shell Adaptativo Desktop / y Móvil /m + React Query)

import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { useAppStore } from '@aiposts/core';
import { AdaptiveShell, type AppSectionId } from '@/layouts/AdaptiveShell';
import { AuthSecurityLayout } from '@/layouts/AuthSecurityLayout';
import { DashboardModule } from '@/components/modules/dashboard/DashboardModule';
import { FlowsModule } from '@/components/modules/flows/FlowsModule';
import { StoreModule } from '@/components/modules/store/StoreModule';
import { InboxModule } from '@/components/modules/inbox/InboxModule';
import { PublicationsModule } from '@/components/modules/publications/PublicationsModule';
import { PostsStudioModule } from '@/components/modules/studio/PostsStudioModule';
import { ContactsModule } from '@/components/modules/contacts/ContactsModule';
import { ChannelsModule } from '@/components/modules/channels/ChannelsModule';
import { MagicConnectPage } from '@/components/modules/channels/MagicConnectPage';
import { LegalPage } from '@/components/modules/legal/LegalPage';
import { SettingsModule } from '@/components/modules/settings/SettingsModule';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { getDataProvider, getEnvDefaults } from '@/services/data-client';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

const AppWorkspace: React.FC = () => {
  const {
    theme,
    dataSource,
    isAuthenticated,
    authChecked,
    initEnvConfig,
    setAuthSession,
    setAuthChecked,
  } = useAppStore();
  const { isMobile } = useResponsiveMode();
  const [activeSection, setActiveSection] = useState<AppSectionId>('dashboard');

  // Inicializar configuración de entorno y restaurar sesión real de Supabase al arrancar
  useEffect(() => {
    const defaults = getEnvDefaults();
    initEnvConfig(defaults);

    if (defaults.defaultDataSource === 'mock') {
      setAuthChecked(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const provider = getDataProvider(defaults.defaultDataSource);
        const user = await provider.restoreSupabaseSession();
        if (cancelled) return;
        if (user) {
          let wsId = useAppStore.getState().activeWorkspaceId;
          try {
            const workspaces = await provider.listWorkspaces();
            if (!workspaces.some((w) => w.id === wsId) && workspaces[0]) {
              wsId = workspaces[0].id;
            }
          } catch {
            // Se resolverá al cargar workspaces
          }
          setAuthSession(user, wsId);
        } else {
          setAuthSession(null);
        }
      } catch {
        if (!cancelled) setAuthChecked(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initEnvConfig, setAuthSession, setAuthChecked]);

  // Sincronización del tema en <html data-theme="...">
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark-smoke' ? '#14151C' : '#F2F3F7');
    }
  }, [theme]);

  // Detectar rutas públicas (Enlace Mágico /connect/:token y Legales) sin exigir login de AIPosts
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const magicMatch = currentPath.match(/^\/connect\/([^/]+)$/);

  // Sincronización limpia de URL / ↔ /m según modo responsivo (solo en rutas internas)
  useEffect(() => {
    try {
      const path = window.location.pathname;
      if (path.startsWith('/connect/') || path.startsWith('/legal/') || path.startsWith('/auth/')) {
        return;
      }
      if (isMobile && !path.startsWith('/m')) {
        window.history.replaceState(null, '', '/m');
      } else if (!isMobile && path.startsWith('/m')) {
        window.history.replaceState(null, '', '/');
      }
    } catch {
      // fallback silencioso
    }
  }, [isMobile]);

  if (magicMatch) {
    return <MagicConnectPage token={decodeURIComponent(magicMatch[1])} />;
  }

  if (currentPath === '/legal/privacy') {
    return <LegalPage kind="privacy" />;
  }

  if (currentPath === '/legal/terms') {
    return <LegalPage kind="terms" />;
  }

  if (!authChecked && dataSource === 'supabase') {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-3 p-6">
        <AIPostsLogo variant="full" size="lg" />
        <p className="text-xs text-muted-foreground animate-pulse">
          Verificando tu sesión y canales en vivo...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthSecurityLayout />;
  }

  return (
    <AdaptiveShell activeSection={activeSection} onNavigate={setActiveSection}>
      {activeSection === 'dashboard' && <DashboardModule onNavigate={setActiveSection} />}
      {activeSection === 'flows' && <FlowsModule />}
      {activeSection === 'store' && <StoreModule />}
      {activeSection === 'inbox' && <InboxModule onOpenPublications={() => setActiveSection('publications')} />}
      {activeSection === 'publications' && <PublicationsModule />}
      {activeSection === 'posts_studio' && (
        <PostsStudioModule onNavigate={setActiveSection} />
      )}
      {activeSection === 'create' && (
        <PostsStudioModule initialTab="posts" onNavigate={setActiveSection} />
      )}
      {activeSection === 'videos' && (
        <PostsStudioModule initialTab="videos" onNavigate={setActiveSection} />
      )}
      {activeSection === 'queues' && (
        <PostsStudioModule initialTab="queues" onNavigate={setActiveSection} />
      )}
      {activeSection === 'contacts' && <ContactsModule onOpenChat={() => setActiveSection('inbox')} />}
      {activeSection === 'channels' && <ChannelsModule />}
      {activeSection === 'settings' && <SettingsModule />}
    </AdaptiveShell>
  );
};

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <AppWorkspace />
    <Toaster position="top-right" richColors />
  </QueryClientProvider>
);

export default App;
