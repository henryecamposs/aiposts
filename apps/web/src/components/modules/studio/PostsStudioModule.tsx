// Fecha y hora: 2026-11-29 08:44:00-04:00
// Módulo Posts Studio: Unifica la creación de Publicaciones con IA, Videos Cortos (Reels con HyperFrames) y Gestión de Colas Programadas en un solo módulo con sub-pestañas

import React, { useState } from 'react';
import {
  Sparkles,
  Clapperboard,
  CalendarClock,
  Layers,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { CreateContentModule } from '@/components/modules/create/CreateContentModule';
import { QueuesModule } from '@/components/modules/queues/QueuesModule';
import { useQueueQuery } from '@/hooks/queries/useAppQueries';
import type { AppSectionId } from '@/layouts/AdaptiveShell';

export type StudioSubTab = 'posts' | 'videos' | 'queues';

interface PostsStudioModuleProps {
  initialTab?: StudioSubTab;
  onNavigate?: (section: AppSectionId) => void;
}

export const PostsStudioModule: React.FC<PostsStudioModuleProps> = ({
  initialTab = 'posts',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<StudioSubTab>(initialTab);
  const { data: queueItems = [] } = useQueueQuery();

  const pendingCount = queueItems.filter(
    (item) => item.bucket === 'urgent' || item.bucket === 'immediate' || item.bucket === 'scheduled'
  ).length;

  return (
    <div className="space-y-4">
      {/* Barra de Sub-Pestañas Superior de Posts Studio */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Sub-Pestaña 1: Crear Publicaciones IA */}
          <button
            type="button"
            onClick={() => setActiveTab('posts')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'posts'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Crear Publicación (IA)</span>
          </button>

          {/* Sub-Pestaña 2: Crear Videos Cortos / Reels */}
          <button
            type="button"
            onClick={() => setActiveTab('videos')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'videos'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            <Clapperboard className="w-4 h-4" />
            <span>Crear Video (Reels)</span>
          </button>

          {/* Sub-Pestaña 3: Publicaciones Programadas y Colas */}
          <button
            type="button"
            onClick={() => setActiveTab('queues')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'queues'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>Programados y Colas</span>
            {pendingCount > 0 && (
              <Badge tone={activeTab === 'queues' ? 'lime' : 'soft'} className="ml-1 text-[10px] px-1.5 py-0">
                {pendingCount}
              </Badge>
            )}
          </button>
        </div>

        {/* Indicador contextual sutil */}
        <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground">
          <Layers className="w-3.5 h-3.5 text-primary" />
          <span>
            {activeTab === 'posts' && 'Generador multi-formato con imágenes e IA'}
            {activeTab === 'videos' && 'Videos verticales 9:16 con HyperFrames'}
            {activeTab === 'queues' && 'Flujo de aprobación y sincronización en redes'}
          </span>
        </div>
      </Card>

      {/* Contenido según la sub-pestaña activa */}
      {activeTab === 'posts' && (
        <CreateContentModule
          initialKind="post"
          onQueued={() => setActiveTab('queues')}
        />
      )}

      {activeTab === 'videos' && (
        <CreateContentModule
          initialKind="video"
          onQueued={() => setActiveTab('queues')}
        />
      )}

      {activeTab === 'queues' && (
        <QueuesModule
          onNavigate={(targetSection) => {
            if (targetSection === 'create') {
              setActiveTab('posts');
            } else if (targetSection === 'videos') {
              setActiveTab('videos');
            } else if (onNavigate) {
              onNavigate(targetSection);
            }
          }}
        />
      )}
    </div>
  );
};
