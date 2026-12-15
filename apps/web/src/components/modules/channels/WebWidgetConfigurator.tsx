// Fecha y hora: 2026-11-29 07:49:00-04:00
// Configurador de Botón / Widget para Sitios Web: Integra el Bot y Carrito en cualquier sitio web o conecta con WhatsApp, Instagram y Facebook

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Globe,
  Copy,
  CheckCircle2,
  MessageCircle,
  ExternalLink,
  ShoppingCart,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useAppStore,
  webWidgetSchema,
  type WebWidgetFormValues,
} from '@aiposts/core';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui/Primitives';
import {
  useFlowsQuery,
  useProductsQuery,
  useSaveWebWidgetMutation,
  useWebWidgetsQuery,
} from '@/hooks/queries/useAppQueries';

export const WebWidgetConfigurator: React.FC = () => {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const { data: widgets = [] } = useWebWidgetsQuery();
  const { data: flows = [] } = useFlowsQuery();
  const { data: products = [] } = useProductsQuery();
  const saveWidget = useSaveWebWidgetMutation();

  const currentWidget = widgets[0];
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewReply, setPreviewReply] = useState(
    '¡Hola! Puedes ver nuestro catálogo, consultar sucursales o comprar directo desde aquí.'
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<WebWidgetFormValues>({
    resolver: zodResolver(webWidgetSchema),
    defaultValues: {
      name: currentWidget?.name ?? 'Asistente Web y Carrito AIPosts',
      mode: currentWidget?.mode ?? 'hybrid_chat_and_channels',
      assignedBotId: currentWidget?.assignedBotId ?? flows[0]?.id ?? 'flow-bot-compras',
      position: currentWidget?.position ?? 'bottom-right',
      accentColorHex: currentWidget?.accentColorHex ?? '#7C3AED',
      launcherLabel: currentWidget?.launcherLabel ?? '¿Te ayudamos? · Compra aquí',
      welcomeTitle: currentWidget?.welcomeTitle ?? 'Atención en línea 24/7',
      welcomeMessage:
        currentWidget?.welcomeMessage ??
        'Consulta nuestras sucursales, mira el catálogo de productos o compra directo desde este chat.',
      whatsappNumber: currentWidget?.whatsappNumber ?? '+584166278467',
      whatsappPrefill:
        currentWidget?.whatsappPrefill ?? 'Hola, vengo desde su sitio web y quiero información.',
      instagramHandle: currentWidget?.instagramHandle ?? 'aipossuite',
      facebookPageSlug: currentWidget?.facebookPageSlug ?? 'aipossuite',
      active: true,
    },
  });

  const watched = watch();
  const widgetId = currentWidget?.id ?? `wgt_${activeWorkspaceId}`;
  const embedCode = `<script src="https://aiposts.dpana.com.ve/widget.js" data-widget-id="${widgetId}" data-api-url="https://botdpanasoft.dpana.workers.dev" data-mode="${watched.mode}" async></script>`;

  const onSave = async (values: WebWidgetFormValues) => {
    await saveWidget.mutateAsync({
      id: widgetId,
      workspaceId: activeWorkspaceId,
      ...values,
    });
    toast.success('Botón para sitio web actualizado y listo para usar.');
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      toast.success('Código del botón web copiado al portapapeles.');
    } catch {
      toast.info('Copia el código del recuadro para pegarlo en tu sitio web.');
    }
  };

  const assignedBot = flows.find((f) => f.id === watched.assignedBotId) ?? flows[0];

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-2xl bg-secondary text-primary flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold font-display">
                Botón y Widget para Sitios Web (Bot + Carrito + WhatsApp/IG/FB)
              </h2>
              <Badge tone="lime">Listo para incrustar</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Integra tu bot con carrito de compras directo en tu sitio web o conecta en 1 clic con WhatsApp, Instagram y Facebook
            </p>
          </div>
        </div>
        <Button variant="accent" size="sm" onClick={handleCopySnippet}>
          <Copy className="w-3.5 h-3.5" />
          <span>Copiar código Web</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Formulario de Configuración del Botón Web */}
        <form onSubmit={handleSubmit(onSave)} className="lg:col-span-7 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">Modo del botón en tu sitio web</label>
              <select
                {...register('mode')}
                className="w-full rounded-xl bg-background border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="hybrid_chat_and_channels">
                  Híbrido: Chat Bot + Carrito + Botones WhatsApp/IG/FB
                </option>
                <option value="chat_only">Solo Chat del Bot + Carrito en el Sitio Web</option>
                <option value="channels_only">Solo Botones Rápidos (WhatsApp, Instagram, Facebook)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Bot que atenderá en el Sitio Web</label>
              <select
                {...register('assignedBotId')}
                className="w-full rounded-xl bg-background border border-border px-3 py-2 text-xs font-semibold"
              >
                {flows.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">Texto del botón flotante</label>
              <Input {...register('launcherLabel')} />
              {errors.launcherLabel && (
                <p className="text-destructive mt-0.5">{errors.launcherLabel.message}</p>
              )}
            </div>
            <div>
              <label className="block font-semibold mb-1">Título de bienvenida</label>
              <Input {...register('welcomeTitle')} />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Mensaje inicial del asistente web</label>
            <Textarea rows={2} {...register('welcomeMessage')} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">WhatsApp directo</label>
              <Input {...register('whatsappNumber')} placeholder="+584166278467" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Usuario Instagram</label>
              <Input {...register('instagramHandle')} placeholder="aipossuite" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Página Facebook</label>
              <Input {...register('facebookPageSlug')} placeholder="aipossuite" />
            </div>
          </div>

          {/* Código <script> listo para pegar */}
          <div className="p-3 rounded-xl bg-background border border-border space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-primary">
                Pega esta línea antes de `&lt;/body&gt;` en tu sitio web (WordPress, Shopify, HTML, Next.js):
              </span>
              <button
                type="button"
                onClick={handleCopySnippet}
                className="text-primary font-bold hover:underline cursor-pointer"
              >
                Copiar
              </button>
            </div>
            <pre className="text-[11px] font-mono bg-card p-2.5 rounded-lg border border-border overflow-x-auto text-foreground">
              {embedCode}
            </pre>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="accent" size="sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>Guardar Configuración del Botón Web</span>
            </Button>
          </div>
        </form>

        {/* Vista Previa Interactiva Real del Botón y Widget Web */}
        <div className="lg:col-span-5 flex flex-col justify-between p-4 rounded-2xl bg-background border border-border space-y-3">
          <div className="flex items-center justify-between">
            <Badge tone="lila">Vista Previa Interactiva en Vivo</Badge>
            <span className="text-[11px] text-muted-foreground">
              Bot activo: {assignedBot?.name ?? 'Bot Principal'}
            </span>
          </div>

          {previewOpen && (
            <div className="rounded-2xl bg-card border border-primary/40 shadow-lg overflow-hidden space-y-2.5">
              <div className="p-3 bg-primary text-primary-foreground flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold">{watched.welcomeTitle}</div>
                  <div className="text-[10px] opacity-90">{assignedBot?.name} · En línea</div>
                </div>
                <Badge tone="lime">
                  <ShoppingCart className="w-3 h-3 mr-1 inline" />
                  Tienda Activa
                </Badge>
              </div>

              <div className="px-3 py-2 space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-background border border-border">
                  {watched.welcomeMessage}
                </div>

                {/* Botones de Conexión Directa con WhatsApp, Instagram y Facebook */}
                {watched.mode !== 'chat_only' && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase">
                      Conectar por tu red favorita:
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <a
                        href={`https://wa.me/${(watched.whatsappNumber ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(
                          watched.whatsappPrefill ?? 'Hola'
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-secondary text-secondary-foreground text-[11px] font-bold text-center hover:bg-primary hover:text-primary-foreground transition"
                      >
                        WhatsApp <ExternalLink className="w-2.5 h-2.5 inline" />
                      </a>
                      <a
                        href={`https://ig.me/m/${(watched.instagramHandle ?? 'aipossuite').replace('@', '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-secondary text-secondary-foreground text-[11px] font-bold text-center hover:bg-primary hover:text-primary-foreground transition"
                      >
                        Instagram <ExternalLink className="w-2.5 h-2.5 inline" />
                      </a>
                      <a
                        href={`https://m.me/${watched.facebookPageSlug ?? 'aipossuite'}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-secondary text-secondary-foreground text-[11px] font-bold text-center hover:bg-primary hover:text-primary-foreground transition"
                      >
                        Facebook <ExternalLink className="w-2.5 h-2.5 inline" />
                      </a>
                    </div>
                  </div>
                )}

                {/* Chat Web del Bot + Producto rápido */}
                {watched.mode !== 'channels_only' && (
                  <div className="space-y-2 pt-1 border-t border-border">
                    <div className="p-2 rounded-xl bg-secondary text-secondary-foreground text-[11px]">
                      🤖 {previewReply}
                    </div>
                    {products[0] && (
                      <div className="p-2 rounded-xl bg-background border border-border flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold truncate">{products[0].name}</div>
                          <div className="text-[10px] font-mono text-primary">
                            ${products[0].priceUsd.toFixed(2)} · ★ {products[0].rating}
                          </div>
                        </div>
                        <Button
                          variant="accent"
                          size="sm"
                          onClick={() =>
                            setPreviewReply(
                              `🛒 Agregado "${products[0].name}" ($${products[0].priceUsd}) al carrito web. ¿Retiras en sucursal o prefieres delivery?`
                            )
                          }
                        >
                          Comprar
                        </Button>
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewReply(
                            '📍 Contamos con sedes en Caracas (Chacao), Valencia (El Viñedo) y Maracaibo (Las Delicias).'
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold cursor-pointer"
                      >
                        Ver Sucursales
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewReply(
                            `🛍️ Tenemos ${products.length} productos con stock inmediato. Toca Comprar para iniciar tu carrito.`
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold cursor-pointer"
                      >
                        Ver Catálogo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewReply('👩‍💻 Te hemos conectado con un asesor en vivo.')
                        }
                        className="px-2 py-1 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold cursor-pointer"
                      >
                        Hablar con Agente
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Botón Flotante Lanzador */}
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              className="px-4 py-2.5 rounded-full bg-primary text-primary-foreground font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer hover:opacity-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{watched.launcherLabel}</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
};
