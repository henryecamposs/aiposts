// Fecha y hora: 2026-11-28 11:28:00-04:00
// Vista Pública Mobile-First (/connect/:token) — El dueño del comercio abre el enlace desde su celular y conecta sus redes en 60s

import React, { useState } from 'react';
import { CheckCircle2, Facebook, Instagram, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { buildMetaOAuthUrl } from '@aiposts/core';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import {
  useConnectChannelWithProviderMutation,
  useOnboardingLinkByTokenQuery,
} from '@/hooks/queries/useAppQueries';

export const MagicConnectPage: React.FC<{ token: string }> = ({ token }) => {
  const { data: link, isLoading } = useOnboardingLinkByTokenQuery(token);
  const connectChannel = useConnectChannelWithProviderMutation();
  const [connectedSet, setConnectedSet] = useState<Record<string, boolean>>({});

  const totalConnected = Object.values(connectedSet).filter(Boolean).length;

  const handleQuickConnect = async (channel: 'instagram' | 'whatsapp' | 'facebook') => {
    if (!link) return;

    const metaAppId = import.meta.env.VITE_META_APP_ID;
    const igAppId = import.meta.env.VITE_META_IG_APP_ID;
    const igConfigId = import.meta.env.VITE_META_IG_CONFIG_ID;
    const fbConfigId = import.meta.env.VITE_META_FB_CONFIG_ID;
    const waConfigId = import.meta.env.VITE_META_WA_CONFIG_ID;
    const publicBase = import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;
    const channelConfigId =
      channel === 'instagram' ? igConfigId : channel === 'whatsapp' ? waConfigId : fbConfigId;

    if (metaAppId && !metaAppId.includes('PENDIENTE') && (channelConfigId || channel === 'instagram')) {
      const oauthUrl = buildMetaOAuthUrl({
        channel,
        appId: metaAppId,
        igAppId: igAppId || metaAppId,
        configId: channelConfigId,
        redirectUri: `${publicBase.replace(/\/$/, '')}/auth/meta/${channel}/callback`,
        state: `${link.workspaceId}:${token}`,
      });
      window.location.href = oauthUrl;
      return;
    }

    await connectChannel.mutateAsync({
      workspaceId: link.workspaceId,
      channel,
      provider:
        channel === 'whatsapp'
          ? 'whatsapp_cloud_official'
          : channel === 'instagram'
            ? 'instagram_login_direct'
            : 'facebook_login_business',
      accountName: `${link.workspaceName} (${channel})`,
      handle: channel === 'whatsapp' ? '+58 414-3662876' : `@${link.workspaceName.toLowerCase().replace(/\s+/g, '')}`,
      coexistenceEnabled: channel === 'whatsapp',
    });

    setConnectedSet((prev) => ({ ...prev, [channel]: true }));
    toast.success('¡Conectado con éxito!');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center space-y-2">
          <AIPostsLogo size="md" />
          <Badge tone="lime">Conexión rápida y segura</Badge>
        </div>

        <Card padding="lg" className="space-y-5">
          {isLoading ? (
            <p className="text-sm text-center text-muted-foreground py-6">Cargando tu enlace seguro...</p>
          ) : !link ? (
            <div className="text-center space-y-2 py-4">
              <h1 className="text-lg font-bold font-display">Este enlace venció</h1>
              <p className="text-xs text-muted-foreground">
                Pide un enlace nuevo por WhatsApp para conectar tus cuentas.
              </p>
            </div>
          ) : (
            <>
              <div className="text-center space-y-1.5">
                <h1 className="text-xl font-bold font-display">
                  Conecta las redes de <span className="text-primary">{link.workspaceName}</span>
                </h1>
                <p className="text-xs text-muted-foreground">
                  Toca cada botón usando las sesiones ya abiertas en tu teléfono. No te pediremos contraseñas.
                </p>
              </div>

              <div className="space-y-3">
                {/* Instagram */}
                <button
                  type="button"
                  onClick={() => handleQuickConnect('instagram')}
                  className="w-full min-h-[64px] rounded-2xl border border-border bg-background hover:border-primary/50 px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className="w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center shrink-0">
                      <Instagram className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">Conectar Instagram</p>
                      <p className="text-[11px] text-muted-foreground">Directo · Sin página de Facebook</p>
                    </div>
                  </div>
                  {connectedSet.instagram ? (
                    <Badge tone="lime">Listo ✓</Badge>
                  ) : (
                    <Badge tone="soft">Conectar</Badge>
                  )}
                </button>

                {/* WhatsApp */}
                <button
                  type="button"
                  onClick={() => handleQuickConnect('whatsapp')}
                  className="w-full min-h-[64px] rounded-2xl border border-border bg-background hover:border-primary/50 px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className="w-10 h-10 rounded-xl bg-accent/30 text-foreground flex items-center justify-center shrink-0">
                      <MessageCircle className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">Conectar WhatsApp</p>
                      <p className="text-[11px] text-muted-foreground">Sin perder tus chats · 24h Gratis</p>
                    </div>
                  </div>
                  {connectedSet.whatsapp ? (
                    <Badge tone="lime">Listo ✓</Badge>
                  ) : (
                    <Badge tone="lime">Conectar</Badge>
                  )}
                </button>

                {/* Facebook */}
                <button
                  type="button"
                  onClick={() => handleQuickConnect('facebook')}
                  className="w-full min-h-[64px] rounded-2xl border border-border bg-background hover:border-primary/50 px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className="w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center shrink-0">
                      <Facebook className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">Conectar Facebook</p>
                      <p className="text-[11px] text-muted-foreground">Página y mensajes de Messenger</p>
                    </div>
                  </div>
                  {connectedSet.facebook ? (
                    <Badge tone="lime">Listo ✓</Badge>
                  ) : (
                    <Badge tone="soft">Conectar</Badge>
                  )}
                </button>
              </div>

              {totalConnected > 0 && (
                <div className="rounded-2xl bg-secondary/60 border border-primary/20 p-3.5 text-center space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{totalConnected} de 3 redes conectadas</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Ya puedes cerrar esta ventana o continuar conectando el resto de tus canales.
                  </p>
                  <Button variant="primary" size="sm" onClick={() => (window.location.href = '/')}>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ir al panel principal</span>
                  </Button>
                </div>
              )}

              <div className="pt-2 border-t border-border flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                <span>Operado por DPana Soft C.A. · dpana.com.ve</span>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};
