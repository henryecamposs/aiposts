// Fecha y hora: 2026-11-28 08:48:00-04:00
// Módulo Inicio (Dashboard Ejecutivo + Accesos Rápidos + Próximas Publicaciones + Tus Redes)

import React from 'react';
import {
  MessageSquare,
  CheckCircle2,
  CalendarClock,
  Share2,
  GitBranch,
  Sparkles,
  Clapperboard,
  Send,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, Button, Badge, ChannelBadge } from '@/components/ui/Primitives';
import {
  useChannelsQuery,
  useDashboardSummaryQuery,
  useQueueMutations,
  useQueueQuery,
} from '@/hooks/queries/useAppQueries';
import { useBreakpoint } from '@/hooks/responsive/useResponsive';
import type { AppSectionId } from '@/layouts/AdaptiveShell';

interface DashboardModuleProps {
  onNavigate: (section: AppSectionId) => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({ onNavigate }) => {
  const { kpiColumns } = useBreakpoint();
  const { data: summary } = useDashboardSummaryQuery();
  const { data: channels = [] } = useChannelsQuery();
  const { data: queue = [] } = useQueueQuery();
  const { publishNow } = useQueueMutations();

  const upcoming = queue
    .filter((q) => q.bucket === 'urgent' || q.bucket === 'immediate' || q.bucket === 'scheduled')
    .slice(0, 3);

  const kpis = [
    {
      label: 'Mensajes respondidos',
      value: summary ? summary.automatedMessages24h.toLocaleString('es-VE') : '0',
      pill: `+${summary?.messagesGrowthPercent ?? 0}%`,
      pillTone: 'lime' as const,
      Icon: MessageSquare,
    },
    {
      label: 'Tasa de respuesta',
      value: `${summary?.responseRatePercent ?? 100}%`,
      pill: 'Rápida',
      pillTone: 'soft' as const,
      Icon: CheckCircle2,
    },
    {
      label: 'En cola de salida',
      value: String(summary?.queuedPostsCount ?? upcoming.length),
      pill: 'Listas',
      pillTone: 'soft' as const,
      Icon: CalendarClock,
    },
    {
      label: 'Redes conectadas',
      value: `${summary?.activeChannelsCount ?? channels.filter((c) => c.status === 'connected').length}/${summary?.totalChannelsCount ?? channels.length}`,
      pill: 'Activas',
      pillTone: 'lime' as const,
      Icon: Share2,
    },
  ];

  const handleQuickPublish = async (id: string, title: string) => {
    await publishNow.mutateAsync(id);
    toast.success(`"${title}" se publicó en tus redes.`);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Fila 1: 4 KPI Cards (2 cols móvil -> 4 cols desktop) */}
      <div
        className="grid gap-3 sm:gap-4"
        style={{ gridTemplateColumns: `repeat(${kpiColumns}, minmax(0, 1fr))` }}
      >
        {kpis.map(({ label, value, pill, pillTone, Icon }) => (
          <Card key={label} interactive padding="md" className="flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="w-9 h-9 rounded-xl bg-secondary text-primary flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <Badge tone={pillTone}>{pill}</Badge>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-[28px] font-bold text-foreground leading-none">
                {value}
              </div>
              <div className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 truncate">
                {label}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Fila 2: Barra de Acciones Rápidas (1 clic) */}
      <Card padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold font-display">¿Qué quieres hacer ahora?</h2>
            <p className="text-xs text-muted-foreground">Elige una acción rápida y empieza en segundos</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => onNavigate('flows')}>
              <GitBranch className="w-4 h-4" />
              <span>Nueva respuesta</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onNavigate('create')}>
              <Sparkles className="w-4 h-4" />
              <span>Crear publicación</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onNavigate('videos')}>
              <Clapperboard className="w-4 h-4" />
              <span>Crear video</span>
            </Button>
            <Button variant="accent" size="sm" onClick={() => onNavigate('queues')}>
              <Send className="w-4 h-4" />
              <span>Ver programados</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* Fila 3: Próximas Publicaciones + Tus Redes Conectadas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Próximas en salir */}
        <Card className="lg:col-span-7 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold font-display">Próximas publicaciones</h2>
              <p className="text-xs text-muted-foreground">Saldrán automáticamente en tus redes</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('queues')}>
              <span>Ver todas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          {upcoming.length === 0 ? (
            <div className="rounded-xl bg-background border border-dashed border-border p-6 text-center">
              <p className="text-sm font-semibold">No tienes publicaciones pendientes</p>
              <Button variant="accent" size="sm" className="mt-3" onClick={() => onNavigate('create')}>
                Crear tu primera publicación
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcoming.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-background border border-border flex items-center gap-3 hover:border-primary/40 transition"
                >
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${item.mediaGradient} shrink-0 flex items-center justify-center text-[10px] font-bold text-white shadow-sm`}
                  >
                    {item.kind === 'video' ? 'VIDEO' : item.kind === 'carousel' ? 'FOTOS' : 'POST'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-foreground truncate">{item.title}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {item.channels.map((ch) => (
                        <ChannelBadge key={ch} channel={ch} compact />
                      ))}
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {item.countdownLabel ?? item.scheduledLabel}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="accent"
                    size="sm"
                    className="shrink-0"
                    onClick={() => handleQuickPublish(item.id, item.title)}
                  >
                    Publicar ya
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Tus Redes Conectadas */}
        <Card className="lg:col-span-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold font-display">Tus redes</h2>
              <p className="text-xs text-muted-foreground">Estado de tus cuentas activas</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('channels')}>
              <span>Administrar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="space-y-2.5">
            {channels.map((ch) => {
              const connected = ch.status === 'connected';
              return (
                <div
                  key={ch.id}
                  className="p-3 rounded-xl bg-background border border-border flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <ChannelBadge channel={ch.type} />
                      <span className="text-sm font-bold truncate">{ch.accountName}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {ch.handle} · {ch.followersLabel}
                    </p>
                  </div>
                  <Badge tone={connected ? 'lime' : 'neutral'}>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-accent-foreground' : 'bg-muted-foreground'}`}
                    />
                    {connected ? 'Conectado' : 'Pendiente'}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
};
