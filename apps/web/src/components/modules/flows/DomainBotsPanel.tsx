// Fecha y hora: 2026-12-14 23:59:00-04:00 (America/Caracas)
// Panel de Bots Multi-Dominio y Origen Web (EsMasBarato, AIPOS, dPana Soft, YaEstaa, AIPosts y dominios futuros)

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Bot,
  CheckCircle2,
  Copy,
  Edit3,
  Globe,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { AutomationFlow, DomainBadgeTone, DomainBotRoute } from '@aiposts/core';
import {
  Badge,
  Button,
  Card,
  Input,
  ModalDialog,
  SystemOriginBadge,
  Textarea,
} from '@/components/ui/Primitives';
import {
  useDeleteDomainBotRouteMutation,
  useDomainBotRoutesQuery,
  useSaveDomainBotRouteMutation,
} from '@/hooks/queries/useAppQueries';

const domainBotSchema = z.object({
  systemKey: z
    .string()
    .min(2, 'Usa al menos 2 caracteres (ej. esmasbarato)')
    .regex(/^[a-z0-9_-]+$/i, 'Solo letras, números, guiones y guion bajo'),
  displayName: z.string().min(2, 'Ingresa un nombre visible'),
  description: z.string().optional(),
  domainPatternsText: z.string().min(3, 'Indica al menos un dominio (ej. *.esmasbarato.com)'),
  detectionKeywordsText: z.string().optional(),
  ragFilterKeywordsText: z.string().optional(),
  flowId: z.string().optional(),
  systemPrompt: z.string().min(10, 'Define las instrucciones del bot para este sistema'),
  badgeTone: z.enum(['lime', 'lila', 'amber', 'emerald', 'sky', 'rose']),
  metaTemplateName: z.string().optional(),
  metaTemplateLang: z.string().min(2),
  dailyOutboundLimit: z.coerce.number().int().min(1).max(100000),
  isActive: z.boolean(),
  isDefault: z.boolean(),
});

type DomainBotFormValues = z.infer<typeof domainBotSchema>;

function splitCsv(raw?: string): string[] {
  return String(raw || '')
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

interface DomainBotsPanelProps {
  flows: AutomationFlow[];
}

export const DomainBotsPanel: React.FC<DomainBotsPanelProps> = ({ flows }) => {
  const { data: routes = [], isLoading } = useDomainBotRoutesQuery();
  const saveRoute = useSaveDomainBotRouteMutation();
  const deleteRoute = useDeleteDomainBotRouteMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DomainBotFormValues>({
    resolver: zodResolver(domainBotSchema),
    defaultValues: {
      systemKey: '',
      displayName: '',
      description: '',
      domainPatternsText: '',
      detectionKeywordsText: '',
      ragFilterKeywordsText: '',
      flowId: '',
      systemPrompt: '',
      badgeTone: 'lila',
      metaTemplateName: '',
      metaTemplateLang: 'es',
      dailyOutboundLimit: 200,
      isActive: true,
      isDefault: false,
    },
  });

  const openCreateModal = () => {
    setEditingKey(null);
    reset({
      systemKey: '',
      displayName: '',
      description: '',
      domainPatternsText: '',
      detectionKeywordsText: '',
      ragFilterKeywordsText: '',
      flowId: '',
      systemPrompt:
        'Eres el asesor oficial de este sistema de dPana Soft. Responde claro, amigable y usando la base de conocimiento RAG.',
      badgeTone: 'lila',
      metaTemplateName: '',
      metaTemplateLang: 'es',
      dailyOutboundLimit: 200,
      isActive: true,
      isDefault: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (route: DomainBotRoute) => {
    setEditingKey(route.systemKey);
    reset({
      systemKey: route.systemKey,
      displayName: route.displayName,
      description: route.description,
      domainPatternsText: route.domainPatterns.join(', '),
      detectionKeywordsText: route.detectionKeywords.join(', '),
      ragFilterKeywordsText: route.ragFilterKeywords.join(', '),
      flowId: route.flowId ?? '',
      systemPrompt: route.systemPrompt,
      badgeTone: route.badgeTone,
      metaTemplateName: route.metaTemplateName ?? '',
      metaTemplateLang: route.metaTemplateLang || 'es',
      dailyOutboundLimit: route.dailyOutboundLimit || 200,
      isActive: route.isActive,
      isDefault: route.isDefault,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: DomainBotFormValues) => {
    try {
      await saveRoute.mutateAsync({
        systemKey: values.systemKey.trim().toLowerCase(),
        displayName: values.displayName.trim(),
        description: values.description?.trim() || '',
        domainPatterns: splitCsv(values.domainPatternsText),
        detectionKeywords: splitCsv(values.detectionKeywordsText),
        ragFilterKeywords: splitCsv(values.ragFilterKeywordsText),
        flowId: values.flowId?.trim() || null,
        systemPrompt: values.systemPrompt.trim(),
        badgeTone: values.badgeTone as DomainBadgeTone,
        metaTemplateName: values.metaTemplateName?.trim() || null,
        metaTemplateLang: values.metaTemplateLang.trim() || 'es',
        dailyOutboundLimit: Number(values.dailyOutboundLimit) || 200,
        isActive: values.isActive,
        isDefault: values.isDefault,
      });
      toast.success(`Bot de dominio "${values.displayName}" guardado correctamente.`);
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar el bot de dominio.');
    }
  };

  const handleDelete = async (route: DomainBotRoute) => {
    try {
      await deleteRoute.mutateAsync(route.systemKey);
      toast.success(`Bot "${route.displayName}" eliminado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo eliminar el bot.');
    }
  };

  const universalScript = `<script src="https://aiposts.dpana.com.ve/widget.js" data-widget-id="wgt_auto_domain" data-api-url="https://botdpanasoft.dpana.workers.dev" async></script>`;

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold font-display">
              Enrutador Multi-Dominio de Bots y Calificación por Sistema
            </h2>
            <Badge tone="lime">{routes.length} sistemas</Badge>
          </div>
          <p className="text-xs text-muted-foreground max-w-3xl">
            Detecta automáticamente el origen del usuario (por dominio web wildcard como{' '}
            <code className="text-foreground">*.esmasbarato.com</code>, envío saliente desde enCatia o
            palabras clave en WhatsApp/IG/FB), etiqueta la conversación en Mensajes y activa el bot y RAG
            correspondiente.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void navigator.clipboard?.writeText(universalScript);
              toast.success('Script universal multi-dominio copiado al portapapeles.');
            }}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copiar Script Universal</span>
          </Button>
          <Button variant="accent" size="sm" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            <span>Nuevo Bot por Dominio</span>
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <Card className="text-xs text-muted-foreground">Cargando bots por dominio...</Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {routes.map((route) => {
            const linkedFlow = flows.find((f) => f.id === route.flowId);
            return (
              <Card key={route.systemKey} interactive className="flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SystemOriginBadge label={route.displayName} tone={route.badgeTone} />
                        {route.isDefault && <Badge tone="lila">Por defecto</Badge>}
                        {!route.isActive && <Badge tone="neutral">Pausado</Badge>}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        clave: {route.systemKey}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Editar ${route.displayName}`}
                        onClick={() => openEditModal(route)}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </Button>
                      {!route.isDefault && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          aria-label={`Eliminar ${route.displayName}`}
                          onClick={() => void handleDelete(route)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {route.description && (
                    <p className="text-xs text-muted-foreground leading-relaxed">{route.description}</p>
                  )}

                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Dominios / Rutas detectadas
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {route.domainPatterns.map((pat) => (
                        <span
                          key={pat}
                          className="px-2 py-0.5 rounded-md bg-background border border-border text-[11px] font-mono text-foreground"
                        >
                          {pat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="p-2 rounded-xl bg-background border border-border">
                      <div className="text-muted-foreground flex items-center gap-1">
                        <Bot className="w-3 h-3 text-primary" /> Flujo vinculado
                      </div>
                      <div className="font-semibold truncate mt-0.5">
                        {linkedFlow?.name ?? 'IA + RAG Directo'}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-background border border-border">
                      <div className="text-muted-foreground flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-accent" /> Anti-Ban / Meta
                      </div>
                      <div className="font-semibold truncate mt-0.5">
                        {route.dailyOutboundLimit}/día ·{' '}
                        {route.metaTemplateName ? route.metaTemplateName : 'Sin plantilla Meta'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted-foreground truncate">
                    RAG: {route.ragFilterKeywords.slice(0, 4).join(', ') || 'Global'}
                  </span>
                  <Button variant="secondary" size="sm" onClick={() => openEditModal(route)}>
                    <Sparkles className="w-3 h-3" />
                    <span>Configurar</span>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingKey ? `Configurar Bot de Dominio (${editingKey})` : 'Nuevo Bot por Dominio'}
        subtitle="Define los dominios wildcard, el flujo/prompt IA, el filtro RAG y la plantilla Meta saliente anti-ban."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Clave del Sistema (slug)</label>
              <Input
                {...register('systemKey')}
                disabled={Boolean(editingKey)}
                placeholder="esmasbarato"
              />
              {errors.systemKey && <p className="text-destructive mt-0.5">{errors.systemKey.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Nombre Visible (Etiqueta CRM)</label>
              <Input {...register('displayName')} placeholder="EsMasBarato / enCatia" />
              {errors.displayName && (
                <p className="text-destructive mt-0.5">{errors.displayName.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Descripción</label>
            <Input
              {...register('description')}
              placeholder="Atención comercial y activación de comercios..."
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">
              Dominios / Rutas (separados por coma — soporta wildcard <code>*.dominio.com</code>)
            </label>
            <Input
              {...register('domainPatternsText')}
              placeholder="*.esmasbarato.com, esmasbarato.com, encatia.esmasbarato.com"
            />
            {errors.domainPatternsText && (
              <p className="text-destructive mt-0.5">{errors.domainPatternsText.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Palabras clave de detección (WA/IG/FB)</label>
              <Input
                {...register('detectionKeywordsText')}
                placeholder="esmasbarato, encatia, catia, cashea, qpones"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Palabras clave para priorizar RAG</label>
              <Input
                {...register('ragFilterKeywordsText')}
                placeholder="esmasbarato, qpones, directorio, cashea"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Flujo de Bot vinculado (opcional)</label>
              <select
                {...register('flowId')}
                className="w-full h-10 rounded-xl bg-background border border-border px-3 text-xs font-semibold"
              >
                <option value="">IA + RAG directo (sin flujo fijo)</option>
                {flows.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Color de etiqueta en Mensajes</label>
              <select
                {...register('badgeTone')}
                className="w-full h-10 rounded-xl bg-background border border-border px-3 text-xs font-semibold"
              >
                <option value="lime">Lima (EsMasBarato)</option>
                <option value="sky">Azul Cielo (AIPOS)</option>
                <option value="lila">Lila (dPana Soft)</option>
                <option value="amber">Ámbar (YaEstaa)</option>
                <option value="emerald">Esmeralda (AIPosts)</option>
                <option value="rose">Rosa (Personalizado)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">System Prompt del Bot para este Sistema</label>
            <Textarea rows={4} {...register('systemPrompt')} />
            {errors.systemPrompt && (
              <p className="text-destructive mt-0.5">{errors.systemPrompt.message}</p>
            )}
          </div>

          <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
            <div className="font-bold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-accent" />
              Envío Saliente WhatsApp Cloud API (Plantilla Meta + Anti-Ban)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">Plantilla Meta (fuera de 24h)</label>
                <Input
                  {...register('metaTemplateName')}
                  placeholder="ej. encatia_invitacion_v1"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Idioma plantilla</label>
                <Input {...register('metaTemplateLang')} placeholder="es" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Tope diario anti-ban</label>
                <Input type="number" {...register('dailyOutboundLimit')} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" {...register('isActive')} />
                <span>Bot activo</span>
              </label>
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" {...register('isDefault')} />
                <span>Sistema por defecto</span>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent" size="sm" disabled={isSubmitting}>
                <CheckCircle2 className="w-4 h-4" />
                <span>Guardar Bot</span>
              </Button>
            </div>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
