// Fecha y hora: 2026-11-28 08:52:00-04:00
// Módulo Publicaciones Programadas (Colas Urgentes / En minutos / Programados / Borradores / Publicados)

import React, { useState } from 'react';
import {
  Send,
  CheckCircle2,
  Copy,
  Trash2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import type { QueueBucket } from '@aiposts/core';
import { Badge, Button, Card, ChannelBadge } from '@/components/ui/Primitives';
import { useQueueMutations, useQueueQuery } from '@/hooks/queries/useAppQueries';
import { useBreakpoint } from '@/hooks/responsive/useResponsive';
import type { AppSectionId } from '@/layouts/AdaptiveShell';

const BUCKET_TABS: Array<{ id: QueueBucket; label: string }> = [
  { id: 'urgent', label: 'Urgentes' },
  { id: 'immediate', label: 'En minutos' },
  { id: 'scheduled', label: 'Programados' },
  { id: 'repository', label: 'Borradores' },
  { id: 'history', label: 'Publicados' },
];

interface QueuesModuleProps {
  onNavigate: (section: AppSectionId) => void;
}

export const QueuesModule: React.FC<QueuesModuleProps> = ({ onNavigate }) => {
  const { cardColumns } = useBreakpoint();
  const [activeBucket, setActiveBucket] = useState<QueueBucket>('immediate');
  const { data: allItems = [] } = useQueueQuery();
  const { publishNow, approve, clone, remove } = useQueueMutations();

  const items = allItems.filter((i) => i.bucket === activeBucket);
  const nextPending = allItems.find((i) => i.bucket === 'urgent' || i.bucket === 'immediate');

  const countByBucket = (b: QueueBucket) => allItems.filter((i) => i.bucket === b).length;

  const handlePublishNext = async () => {
    if (!nextPending) {
      toast.info('No hay publicaciones pendientes en este momento.');
      return;
    }
    try {
      const res = await publishNow.mutateAsync(nextPending.id);
      toast.success(
        res.permalink
          ? `"${nextPending.title}" publicado en vivo: ${res.permalink}`
          : `"${nextPending.title}" se publicó en tus redes.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo publicar.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Barra de Estado Simple + Publicar Siguiente */}
      <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-accent shrink-0 animate-pulse" />
          <div>
            <div className="text-sm font-bold font-display">Publicación automática encendida</div>
            <p className="text-xs text-muted-foreground">
              {nextPending
                ? `Siguiente salida: "${nextPending.title}" (${nextPending.countdownLabel ?? nextPending.scheduledLabel})`
                : 'Todo al día. Crea una nueva publicación cuando quieras.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => onNavigate('create')}>
            <Sparkles className="w-4 h-4" />
            <span>Crear nueva</span>
          </Button>
          <Button variant="accent" size="sm" onClick={handlePublishNext}>
            <Send className="w-4 h-4" />
            <span>Publicar siguiente</span>
          </Button>
        </div>
      </Card>

      {/* Pestañas de Colas */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {BUCKET_TABS.map((tab) => {
          const active = tab.id === activeBucket;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveBucket(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 shrink-0 cursor-pointer ${
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  active ? 'bg-white/20 text-primary-foreground' : 'bg-secondary text-secondary-foreground'
                }`}
              >
                {countByBucket(tab.id)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grilla Adaptativa de Cards de Publicación */}
      {items.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm font-bold">No hay publicaciones en esta sección</p>
          <p className="text-xs text-muted-foreground">
            Crea una publicación o video corto y agrégalo aquí con un clic.
          </p>
          <Button variant="accent" size="sm" onClick={() => onNavigate('create')}>
            Crear publicación ahora
          </Button>
        </Card>
      ) : (
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${cardColumns}, minmax(0, 1fr))` }}
        >
          {items.map((item) => (
            <Card key={item.id} interactive padding="none" className="overflow-hidden flex flex-col">
              {/* Vista previa superior */}
              <div
                className={`h-32 bg-gradient-to-br ${item.mediaGradient} p-3.5 flex flex-col justify-between text-white relative overflow-hidden`}
              >
                {item.mediaUrl && (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                )}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-black/25 text-[10px] font-bold">
                    {item.mediaPreviewLabel}
                  </span>
                  <Badge
                    tone={
                      item.status === 'ready'
                        ? 'lime'
                        : item.status === 'published'
                        ? 'lila'
                        : 'soft'
                    }
                  >
                    {item.status === 'ready'
                      ? 'Listo'
                      : item.status === 'published'
                      ? 'Publicado'
                      : item.status === 'pending_review'
                      ? 'Por revisar'
                      : 'Guardado'}
                  </Badge>
                </div>
                <div className="relative z-10 text-sm font-bold font-display line-clamp-1 drop-shadow-sm">
                  {item.title}
                </div>
              </div>

              {/* Cuerpo */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {item.caption}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.channels.map((ch) => (
                      <ChannelBadge key={ch} channel={ch} compact />
                    ))}
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{item.publishedAtLabel ?? item.scheduledLabel}</span>
                  </div>
                </div>

                {/* Acciones rápidas 1-clic */}
                <div className="pt-3 border-t border-border flex flex-wrap items-center gap-1.5">
                  {item.status === 'pending_review' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await approve.mutateAsync(item.id);
                        toast.success('Marcado como listo');
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aprobar</span>
                    </Button>
                  )}

                  {item.bucket !== 'history' && (
                    <Button
                      variant="accent"
                      size="sm"
                      disabled={publishNow.isPending}
                      onClick={async () => {
                        try {
                          const res = await publishNow.mutateAsync(item.id);
                          toast.success(
                            res.permalink
                              ? `"${item.title}" publicado en Instagram: ${res.permalink}`
                              : `"${item.title}" publicado.`
                          );
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : 'No se pudo publicar.');
                        }
                      }}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Publicar ya</span>
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await clone.mutateAsync(item.id);
                      toast.success('Copia agregada a "En minutos"');
                    }}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Repetir</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 ml-auto text-muted-foreground hover:text-destructive"
                    aria-label="Eliminar"
                    onClick={async () => {
                      await remove.mutateAsync(item.id);
                      toast.info('Publicación eliminada');
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
