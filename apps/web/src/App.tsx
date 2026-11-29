// Fecha y hora: 2026-11-28 08:55:00-04:00
// Aplicación principal AIPosts (Dual Theme Smoke + Shell Adaptativo Desktop / y Móvil /m + React Query)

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
import { PostsStudioModule } from '@/components/modules/studio/PostsStudioModule';
import { ContactsModule } from '@/components/modules/contacts/ContactsModule';
import { ChannelsModule } from '@/components/modules/channels/ChannelsModule';
import { MagicConnectPage } from '@/components/modules/channels/MagicConnectPage';
import { LegalPage } from '@/components/modules/legal/LegalPage';
import { SettingsModule } from '@/components/modules/settings/SettingsModule';
import { getEnvDefaults } from '@/services/data-client';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const AppWorkspace: React.FC = () => {
  const { theme, isAuthenticated, initEnvConfig } = useAppStore();
  const { isMobile } = useResponsiveMode();
  const [activeSection, setActiveSection] = useState<AppSectionId>('dashboard');

  useEffect(() => {
    initEnvConfig(getEnvDefaults());
  }, [initEnvConfig]);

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

  if (!isAuthenticated) {
    return <AuthSecurityLayout />;
  }

  return (
    <AdaptiveShell activeSection={activeSection} onNavigate={setActiveSection}>
      {activeSection === 'dashboard' && <DashboardModule onNavigate={setActiveSection} />}
      {activeSection === 'flows' && <FlowsModule />}
      {activeSection === 'store' && <StoreModule />}
      {activeSection === 'inbox' && <InboxModule />}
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
