// Fecha y hora: 2026-11-28 11:26:00-04:00
// Módulo Tus Redes: Wizard 1-Clic con Sesión Abierta, Proveedores Seleccionables (WhatsApp Cloud Gratis / BYO / Baileys QR) y Enlace Mágico + QR

import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  KeyRound,
  Link2,
  QrCode,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Unlink,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  baileysConsentSchema,
  buildMetaOAuthUrl,
  CHANNEL_PROVIDER_CATALOG,
  socialByoTokenSchema,
  useAppStore,
  whatsappByoSchema,
  type BaileysConsentInput,
  type BaileysQrSession,
  type ChannelConnectionProvider,
  type ChannelOnboardingLink,
  type SocialByoTokenInput,
  type WhatsAppByoInput,
} from '@aiposts/core';
import { Badge, Button, Card, ChannelBadge, Input, ModalDialog } from '@/components/ui/Primitives';
import { QrCodeSvg } from '@/components/ui/QrCodeSvg';
import { WebWidgetConfigurator } from './WebWidgetConfigurator';
import {
  useChannelsQuery,
  useConnectChannelWithProviderMutation,
  useCreateOnboardingLinkMutation,
  useOnboardingLinksQuery,
  useStartBaileysQrMutation,
  useToggleChannelMutation,
} from '@/hooks/queries/useAppQueries';
import { useBreakpoint } from '@/hooks/responsive/useResponsive';

type SelectableChannel = 'whatsapp' | 'instagram' | 'facebook';

export const ChannelsModule: React.FC = () => {
  const { cardColumns } = useBreakpoint();
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const { data: channels = [] } = useChannelsQuery();
  const { data: onboardingLinks = [] } = useOnboardingLinksQuery();
  const toggleChannel = useToggleChannelMutation();
  const connectWithProvider = useConnectChannelWithProviderMutation();
  const createMagicLink = useCreateOnboardingLinkMutation();
  const startBaileysQr = useStartBaileysQrMutation();

  const [wizardChannel, setWizardChannel] = useState<SelectableChannel | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<ChannelConnectionProvider | null>(null);
  const [baileysSession, setBaileysSession] = useState<BaileysQrSession | null>(null);
  const [showIgProHelp, setShowIgProHelp] = useState(false);
  const [magicModalOpen, setMagicModalOpen] = useState(false);
  const [activeMagicLink, setActiveMagicLink] = useState<ChannelOnboardingLink | null>(null);

  const waByoForm = useForm<WhatsAppByoInput>({
    resolver: zodResolver(whatsappByoSchema),
    defaultValues: {
      accountName: 'WhatsApp Ventas (Prueba Meta)',
      phoneDisplay: import.meta.env.VITE_META_WA_TEST_PHONE_NUMBER || '+58 ',
      phoneNumberId: import.meta.env.VITE_META_WA_TEST_PHONE_ID || '',
      wabaId: import.meta.env.VITE_META_WA_TEST_WABA_ID || '',
      accessToken: '',
    },
  });

  const baileysForm = useForm<BaileysConsentInput>({
    resolver: zodResolver(baileysConsentSchema),
    defaultValues: { accountName: 'WhatsApp Principal (QR)', phoneDisplay: '+58 ', riskConsentAccepted: undefined as unknown as true },
  });

  const socialByoForm = useForm<SocialByoTokenInput>({
    resolver: zodResolver(socialByoTokenSchema),
    defaultValues: { accountName: '', handle: '@', externalAccountId: '', accessToken: '' },
  });

  const providerOptions = useMemo(
    () => (wizardChannel ? CHANNEL_PROVIDER_CATALOG.filter((p) => p.channel === wizardChannel) : []),
    [wizardChannel]
  );

  const currentProviderOption = useMemo(
    () => providerOptions.find((p) => p.id === selectedProvider) ?? providerOptions[0] ?? null,
    [providerOptions, selectedProvider]
  );

  const openWizard = (channel: SelectableChannel) => {
    setWizardChannel(channel);
    const defaultOpt = CHANNEL_PROVIDER_CATALOG.find((p) => p.channel === channel);
    setSelectedProvider(defaultOpt?.id ?? null);
    setBaileysSession(null);
    setShowIgProHelp(false);
  };

  const closeWizard = () => {
    setWizardChannel(null);
    setSelectedProvider(null);
    setBaileysSession(null);
    setShowIgProHelp(false);
  };

  const handleOneClickOfficial = async (channel: SelectableChannel, provider: ChannelConnectionProvider) => {
    const metaAppId = import.meta.env.VITE_META_APP_ID;
    const igAppId = import.meta.env.VITE_META_IG_APP_ID;
    const igConfigId = import.meta.env.VITE_META_IG_CONFIG_ID;
    const fbConfigId = import.meta.env.VITE_META_FB_CONFIG_ID;
    const waConfigId = import.meta.env.VITE_META_WA_CONFIG_ID;
    const publicBase = import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;

    const channelConfigId =
      channel === 'instagram' ? igConfigId : channel === 'whatsapp' ? waConfigId : fbConfigId;

    // Si el App ID real y config_id ya están configurados en .env, abrir el flujo oficial de Meta aprovechando sesión abierta
    if (metaAppId && !metaAppId.includes('PENDIENTE') && (channelConfigId || channel === 'instagram')) {
      const oauthUrl = buildMetaOAuthUrl({
        channel,
        appId: metaAppId,
        igAppId: igAppId || metaAppId,
        configId: channelConfigId,
        redirectUri: `${publicBase.replace(/\/$/, '')}/auth/meta/${channel}/callback`,
        state: `${activeWorkspaceId}:${provider}`,
      });
      window.open(oauthUrl, 'aiposts_meta_connect', 'width=540,height=720,noopener');
      toast.info('Abriendo ventana oficial para autorizar con tu sesión ya abierta.');
      return;
    }

    // En modo demostración / configuración previa: conecta interactivamente para probar flujos al instante
    const defaults: Record<SelectableChannel, { accountName: string; handle: string }> = {
      instagram: { accountName: 'Mi Negocio Instagram', handle: '@minegocio.oficial' },
      whatsapp: { accountName: 'WhatsApp Oficial Ventas', handle: '+58 414-3662876' },
      facebook: { accountName: 'Mi Página de Negocio', handle: 'fb.com/minegocio' },
    };

    await connectWithProvider.mutateAsync({
      workspaceId: activeWorkspaceId,
      channel,
      provider,
      accountName: defaults[channel].accountName,
      handle: defaults[channel].handle,
      coexistenceEnabled: provider === 'whatsapp_cloud_official',
    });

    toast.success(
      channel === 'whatsapp'
        ? '¡WhatsApp conectado! Conservas tu app del celular y las respuestas en 24h son gratis.'
        : `¡Listo! Tu cuenta de ${channel === 'instagram' ? 'Instagram' : 'Facebook'} quedó conectada.`
    );
    closeWizard();
  };

  const handleWaByoSubmit = waByoForm.handleSubmit(async (values) => {
    await connectWithProvider.mutateAsync({
      workspaceId: activeWorkspaceId,
      channel: 'whatsapp',
      provider: 'whatsapp_byo_api',
      accountName: values.accountName,
      handle: values.phoneDisplay,
      externalAccountId: values.phoneNumberId,
      wabaId: values.wabaId,
      accessToken: values.accessToken,
    });
    toast.success(`¡Listo! Conectaste "${values.accountName}" con tu propia cuenta oficial.`);
    waByoForm.reset();
    closeWizard();
  });

  const handleSocialByoSubmit = socialByoForm.handleSubmit(async (values) => {
    if (!wizardChannel || wizardChannel === 'whatsapp') return;
    await connectWithProvider.mutateAsync({
      workspaceId: activeWorkspaceId,
      channel: wizardChannel,
      provider: wizardChannel === 'instagram' ? 'instagram_byo_token' : 'facebook_byo_token',
      accountName: values.accountName,
      handle: values.handle,
      externalAccountId: values.externalAccountId,
      accessToken: values.accessToken,
    });
    toast.success(`¡Listo! "${values.accountName}" quedó conectada y lista para pruebas reales.`);
    socialByoForm.reset();
    closeWizard();
  });

  const handleBaileysStart = baileysForm.handleSubmit(async (values) => {
    const session = await startBaileysQr.mutateAsync(values.riskConsentAccepted);
    setBaileysSession(session);
    toast.warning('Código QR generado con protección anti-bloqueo. Escanéalo desde Dispositivos Vinculados.');
  });

  const handleBaileysConfirmPaired = async () => {
    const values = baileysForm.getValues();
    await connectWithProvider.mutateAsync({
      workspaceId: activeWorkspaceId,
      channel: 'whatsapp',
      provider: 'whatsapp_baileys_qr',
      accountName: values.accountName || 'WhatsApp QR (Experimental)',
      handle: values.phoneDisplay || '+58 412-0000000',
      riskConsentAccepted: true,
    });
    toast.success('WhatsApp por QR conectado con límites de seguridad activos.');
    baileysForm.reset();
    closeWizard();
  };

  const handleGenerateMagicLink = async () => {
    const base = window.location.origin;
    const link = await createMagicLink.mutateAsync({
      allowedChannels: ['instagram', 'whatsapp', 'facebook'],
      publicAppUrl: base,
    });
    setActiveMagicLink(link);
    setMagicModalOpen(true);
    toast.success('Enlace mágico listo para enviar al dueño del negocio.');
  };

  const handleCopyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Enlace copiado al portapapeles.');
    } catch {
      toast.info('Selecciona y copia el enlace manualmente.');
    }
  };

  const handleDisconnect = async (id: string, name: string) => {
    await toggleChannel.mutateAsync(id);
    toast.success(`Desconectaste "${name}".`);
  };

  return (
    <div className="space-y-4">
      {/* Banner principal de conexión rápida + Enlace Mágico QR */}
      <Card padding="md" className="bg-secondary/50 border-primary/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold font-display">
                Conecta tus cuentas en menos de 1 minuto
              </h2>
              <Badge tone="lime">Sesión abierta · 1 Clic</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Elige cómo conectar cada red usando la sesión ya abierta en tu teléfono o PC, o envía un enlace rápido al
              dueño del negocio por WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="accent" size="sm" onClick={handleGenerateMagicLink}>
              <QrCode className="w-4 h-4" />
              <span>Enviar enlace al dueño</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* Accesos directos de conexión rápida por red */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card interactive padding="sm" className="flex items-center justify-between gap-3" onClick={() => openWizard('whatsapp')}>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ChannelBadge channel="whatsapp" />
              <Badge tone="lime">24h Gratis</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Oficial sin perder chats, tu propia API o QR opcional.
            </p>
          </div>
          <Button variant="primary" size="sm">Elegir</Button>
        </Card>

        <Card interactive padding="sm" className="flex items-center justify-between gap-3" onClick={() => openWizard('instagram')}>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ChannelBadge channel="instagram" />
              <Badge tone="soft">Sin Facebook</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Usa tu Instagram ya abierto para DMs y Reels.
            </p>
          </div>
          <Button variant="primary" size="sm">Elegir</Button>
        </Card>

        <Card interactive padding="sm" className="flex items-center justify-between gap-3" onClick={() => openWizard('facebook')}>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ChannelBadge channel="facebook" />
              <Badge tone="soft">1 Clic</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Responde Messenger y publica en tu Página.
            </p>
          </div>
          <Button variant="primary" size="sm">Elegir</Button>
        </Card>
      </div>

      {/* Tarjetas de canales actuales del Workspace */}
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: `repeat(${Math.min(cardColumns, 2)}, minmax(0, 1fr))` }}
      >
        {channels.map((ch) => {
          const connected = ch.status === 'connected';
          const isHighRisk = ch.riskLevel === 'high_risk';
          const selectable = ch.type === 'whatsapp' || ch.type === 'instagram' || ch.type === 'facebook';

          return (
            <Card key={ch.id} interactive className="flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <ChannelBadge channel={ch.type} />
                    {ch.providerLabel && (
                      <Badge tone={isHighRisk ? 'danger' : 'soft'}>{ch.providerLabel}</Badge>
                    )}
                  </div>
                  <h3 className="text-base font-bold font-display truncate">{ch.accountName}</h3>
                  <p className="text-xs text-muted-foreground truncate">
                    {ch.handle} · {ch.followersLabel}
                  </p>
                </div>
                <Badge tone={connected ? (isHighRisk ? 'danger' : 'lime') : 'neutral'}>
                  {connected ? (isHighRisk ? 'QR Activo' : 'Conectado') : 'Sin conectar'}
                </Badge>
              </div>

              {isHighRisk && connected && (
                <div className="rounded-xl bg-destructive/10 border border-destructive/25 px-3 py-2 text-[11px] text-destructive flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Conexión experimental por QR activa bajo permiso de la empresa (límite seguro: máx. 12 msg/min y
                    pausa automática si respondes desde el celular).
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-background border border-border text-muted-foreground inline-flex items-center gap-1.5">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${ch.botAutomationEnabled ? 'text-primary' : 'text-muted-foreground/50'}`} />
                  Respuestas automáticas
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-background border border-border text-muted-foreground inline-flex items-center gap-1.5">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${ch.autoPublishEnabled ? 'text-primary' : 'text-muted-foreground/50'}`} />
                  Publicación programada
                </span>
                {ch.coexistenceEnabled && (
                  <span className="px-2.5 py-1 rounded-lg bg-secondary/60 border border-primary/20 text-foreground inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                    Conserva app móvil
                  </span>
                )}
              </div>

              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">{ch.lastSyncedLabel}</span>
                <div className="flex items-center gap-2">
                  {selectable && (
                    <Button
                      variant={connected ? 'outline' : 'accent'}
                      size="sm"
                      onClick={() => openWizard(ch.type as SelectableChannel)}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{connected ? 'Cambiar modo' : 'Conectar cuenta'}</span>
                    </Button>
                  )}
                  {connected && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDisconnect(ch.id, ch.accountName)}
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Desconectar</span>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Configurador del Botón / Widget para Sitios Web (Bot + Carrito + WhatsApp/IG/FB) */}
      <WebWidgetConfigurator />

      {/* Enlaces mágicos recientes */}
      {onboardingLinks.length > 0 && (
        <Card padding="sm" className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Enlaces rápidos activos para el dueño del negocio
            </h3>
            <Badge tone="soft">{onboardingLinks.length} activo(s)</Badge>
          </div>
          <div className="space-y-2">
            {onboardingLinks.slice(0, 3).map((link) => (
              <div
                key={link.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-background border border-border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{link.magicUrl}</p>
                  <p className="text-[11px] text-muted-foreground">{link.expiresAtLabel}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => handleCopyLink(link.magicUrl)}>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setActiveMagicLink(link);
                      setMagicModalOpen(true);
                    }}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Ver QR</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ================================================================= */}
      {/* MODAL WIZARD SELECTOR DE PROVEEDORES POR CANAL                    */}
      {/* ================================================================= */}
      <ModalDialog
        open={Boolean(wizardChannel)}
        onClose={closeWizard}
        title={
          wizardChannel === 'whatsapp'
            ? 'Conectar WhatsApp'
            : wizardChannel === 'instagram'
              ? 'Conectar Instagram'
              : 'Conectar Facebook'
        }
        subtitle="Elige la forma más práctica para tu negocio. Puedes cambiar de modo cuando quieras."
      >
        <div className="space-y-4 max-h-[68vh] overflow-y-auto pr-1">
          {/* Selector de tarjetas de proveedor */}
          <div className="space-y-2.5">
            {providerOptions.map((opt) => {
              const active = currentProviderOption?.id === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedProvider(opt.id);
                    setBaileysSession(null);
                  }}
                  className={`w-full text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                    active
                      ? opt.riskLevel === 'high_risk'
                        ? 'border-destructive bg-destructive/5 shadow-sm'
                        : 'border-primary bg-secondary/50 shadow-sm'
                      : 'border-border bg-background hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-foreground">{opt.title}</p>
                      <p className="text-xs text-muted-foreground">{opt.subtitle}</p>
                    </div>
                    <Badge tone={opt.badgeTone}>{opt.badgeText}</Badge>
                  </div>
                  <p className="text-[11px] text-primary font-medium mt-2">{opt.freeTierSummary}</p>
                </button>
              );
            })}
          </div>

          {/* PANEL DE ACCIÓN SEGÚN PROVEEDOR SELECCIONADO */}
          {currentProviderOption && (
            <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
              {/* 1. Flujos Oficiales 1-Clic (Sesión Abierta) */}
              {(currentProviderOption.id === 'whatsapp_cloud_official' ||
                currentProviderOption.id === 'instagram_login_direct' ||
                currentProviderOption.id === 'facebook_login_business') && (
                <>
                  <ul className="space-y-1.5 text-xs text-foreground">
                    {currentProviderOption.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {currentProviderOption.id === 'instagram_login_direct' && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setShowIgProHelp((prev) => !prev)}
                        className="text-xs font-semibold text-primary inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>¿Tu Instagram aún es cuenta personal? Ver cómo cambiarlo en 10 seg</span>
                      </button>
                      {showIgProHelp && (
                        <ol className="mt-2 rounded-xl bg-secondary/50 border border-primary/20 p-3 text-xs space-y-1 list-decimal pl-5 text-foreground">
                          <li>Abre Instagram en tu teléfono y ve a tu Perfil → menú (≡).</li>
                          <li>Toca <strong>Tipo de cuenta y herramientas</strong> → <strong>Cambiar a cuenta profesional</strong>.</li>
                          <li>Elige <strong>Empresa</strong> o <strong>Creador</strong> (es 100% gratis) y vuelve aquí.</li>
                        </ol>
                      )}
                    </div>
                  )}

                  <Button
                    variant="accent"
                    size="lg"
                    className="w-full"
                    disabled={connectWithProvider.isPending}
                    onClick={() =>
                      wizardChannel && handleOneClickOfficial(wizardChannel, currentProviderOption.id)
                    }
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {wizardChannel === 'whatsapp'
                        ? 'Conectar WhatsApp en 1 Clic (24h Gratis)'
                        : wizardChannel === 'instagram'
                          ? 'Continuar con mi sesión de Instagram'
                          : 'Continuar con mi sesión de Facebook'}
                    </span>
                  </Button>
                </>
              )}

              {/* 2. WhatsApp con API Propia de la Compañía + Guía de Activación */}
              {currentProviderOption.id === 'whatsapp_byo_api' && (
                <form onSubmit={handleWaByoSubmit} className="space-y-3">
                  <div className="rounded-xl bg-secondary/50 border border-primary/20 p-3 space-y-1 text-xs">
                    <p className="font-bold text-foreground">Guía rápida para activar tu cuenta oficial de WhatsApp:</p>
                    <ol className="list-decimal pl-4 space-y-0.5 text-muted-foreground">
                      <li>Entra a tu panel de empresa en Meta y activa WhatsApp (incluye ventana gratuita de 24h).</li>
                      <li>Copia tu <strong>ID de número</strong>, <strong>ID de cuenta comercial</strong> y tu <strong>Llave de acceso</strong>.</li>
                      <li>Pégalos aquí abajo y toca Guardar: tus respuestas automáticas quedarán activas al instante.</li>
                    </ol>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs font-semibold block mb-1">Nombre de la línea</label>
                      <Input {...waByoForm.register('accountName')} placeholder="Ej. WhatsApp Ventas" />
                      {waByoForm.formState.errors.accountName && (
                        <p className="text-[11px] text-destructive mt-1">{waByoForm.formState.errors.accountName.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Teléfono visible</label>
                      <Input {...waByoForm.register('phoneDisplay')} placeholder="+58 414-0000000" />
                      {waByoForm.formState.errors.phoneDisplay && (
                        <p className="text-[11px] text-destructive mt-1">{waByoForm.formState.errors.phoneDisplay.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">ID de número</label>
                      <Input {...waByoForm.register('phoneNumberId')} placeholder="104829104821..." />
                      {waByoForm.formState.errors.phoneNumberId && (
                        <p className="text-[11px] text-destructive mt-1">{waByoForm.formState.errors.phoneNumberId.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">ID de cuenta comercial</label>
                      <Input {...waByoForm.register('wabaId')} placeholder="991827364512..." />
                      {waByoForm.formState.errors.wabaId && (
                        <p className="text-[11px] text-destructive mt-1">{waByoForm.formState.errors.wabaId.message}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Llave de acceso oficial</label>
                    <Input type="password" {...waByoForm.register('accessToken')} placeholder="EAAG..." />
                    {waByoForm.formState.errors.accessToken && (
                      <p className="text-[11px] text-destructive mt-1">{waByoForm.formState.errors.accessToken.message}</p>
                    )}
                  </div>
                  <Button type="submit" variant="primary" size="lg" className="w-full" disabled={connectWithProvider.isPending}>
                    <KeyRound className="w-4 h-4" />
                    <span>Guardar y conectar mi WhatsApp</span>
                  </Button>
                </form>
              )}

              {/* 3. WhatsApp por Código QR Opcional (Baileys · Alto Riesgo + Consentimiento Obligatorio) */}
              {currentProviderOption.id === 'whatsapp_baileys_qr' && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-destructive/10 border border-destructive/30 p-3 flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1 text-destructive">
                      <p className="font-bold">Proveedor opcional de alto riesgo (Sin WhatsApp Business)</p>
                      <p className="leading-relaxed">{currentProviderOption.warningMessage}</p>
                    </div>
                  </div>

                  {!baileysSession ? (
                    <form onSubmit={handleBaileysStart} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-xs font-semibold block mb-1">Nombre de esta línea</label>
                          <Input {...baileysForm.register('accountName')} placeholder="WhatsApp Tienda" />
                          {baileysForm.formState.errors.accountName && (
                            <p className="text-[11px] text-destructive mt-1">{baileysForm.formState.errors.accountName.message}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-xs font-semibold block mb-1">Número a vincular</label>
                          <Input {...baileysForm.register('phoneDisplay')} placeholder="+58 412-0000000" />
                          {baileysForm.formState.errors.phoneDisplay && (
                            <p className="text-[11px] text-destructive mt-1">{baileysForm.formState.errors.phoneDisplay.message}</p>
                          )}
                        </div>
                      </div>

                      <label className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3 cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4 accent-primary"
                          {...baileysForm.register('riskConsentAccepted')}
                        />
                        <span className="text-xs text-foreground leading-relaxed">
                          Confirmo que mi empresa autoriza conectar esta línea en{' '}
                          <strong>modo experimental por Código QR</strong>, comprendo que existe riesgo de suspensión si
                          se usa para envíos masivos y acepto los límites de protección automática.
                        </span>
                      </label>
                      {baileysForm.formState.errors.riskConsentAccepted && (
                        <p className="text-[11px] text-destructive">
                          {baileysForm.formState.errors.riskConsentAccepted.message}
                        </p>
                      )}

                      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={startBaileysQr.isPending}>
                        <QrCode className="w-4 h-4" />
                        <span>Aceptar y generar Código QR</span>
                      </Button>
                    </form>
                  ) : (
                    <div className="flex flex-col items-center text-center space-y-3 py-2">
                      <QrCodeSvg value={baileysSession.qrPayload} size={184} label="Código QR WhatsApp" />
                      <div className="space-y-1">
                        <p className="text-sm font-bold">Escanea este QR desde tu teléfono</p>
                        <p className="text-xs text-muted-foreground">
                          Abre WhatsApp → Menú (⋮) → <strong>Dispositivos vinculados</strong> → Vincular dispositivo.
                        </p>
                      </div>
                      <div className="w-full rounded-xl bg-secondary/50 p-2.5 text-[11px] text-muted-foreground">
                        Protección activa: pausa humana 2.5–5.5 seg · máx. {baileysSession.antiBanPolicy.maxMessagesPerMinute}{' '}
                        mensajes/min · pausa automática de {baileysSession.antiBanPolicy.autoPauseOnHumanReplyMinutes} min si respondes desde el celular.
                      </div>
                      <Button variant="accent" size="lg" className="w-full" onClick={handleBaileysConfirmPaired}>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Ya lo escaneé · Activar línea</span>
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* 4. Instagram / Facebook con Llave Propia (Pruebas reales inmediatas) */}
              {(currentProviderOption.id === 'instagram_byo_token' ||
                currentProviderOption.id === 'facebook_byo_token') && (
                <form onSubmit={handleSocialByoSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs font-semibold block mb-1">Nombre visible</label>
                      <Input {...socialByoForm.register('accountName')} placeholder="Ej. Mi Tienda Oficial" />
                      {socialByoForm.formState.errors.accountName && (
                        <p className="text-[11px] text-destructive mt-1">{socialByoForm.formState.errors.accountName.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Usuario / Página</label>
                      <Input {...socialByoForm.register('handle')} placeholder="@mitienda" />
                      {socialByoForm.formState.errors.handle && (
                        <p className="text-[11px] text-destructive mt-1">{socialByoForm.formState.errors.handle.message}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">ID de cuenta o página</label>
                    <Input {...socialByoForm.register('externalAccountId')} placeholder="1784140..." />
                    {socialByoForm.formState.errors.externalAccountId && (
                      <p className="text-[11px] text-destructive mt-1">{socialByoForm.formState.errors.externalAccountId.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Llave de acceso</label>
                    <Input type="password" {...socialByoForm.register('accessToken')} placeholder="IGAA... / EAA..." />
                    {socialByoForm.formState.errors.accessToken && (
                      <p className="text-[11px] text-destructive mt-1">{socialByoForm.formState.errors.accessToken.message}</p>
                    )}
                  </div>
                  <Button type="submit" variant="primary" size="lg" className="w-full" disabled={connectWithProvider.isPending}>
                    <KeyRound className="w-4 h-4" />
                    <span>Conectar cuenta ahora</span>
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>
      </ModalDialog>

      {/* ================================================================= */}
      {/* MODAL ENLACE MÁGICO + QR PARA ENVIAR POR WHATSAPP AL COMERCIANTE  */}
      {/* ================================================================= */}
      <ModalDialog
        open={magicModalOpen && Boolean(activeMagicLink)}
        onClose={() => setMagicModalOpen(false)}
        title="Enlace rápido para el dueño del negocio"
        subtitle="Al abrir este enlace en su celular, conectará sus redes usando la sesión que ya tiene abierta."
      >
        {activeMagicLink && (
          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center gap-2 py-2">
              <QrCodeSvg value={activeMagicLink.magicUrl} size={188} label="QR de conexión rápida" />
              <p className="text-xs text-muted-foreground">
                Escanea en persona o envíaselo por WhatsApp · <strong>{activeMagicLink.expiresAtLabel}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Input readOnly value={activeMagicLink.magicUrl} className="text-xs font-mono" />
              <Button variant="outline" size="md" onClick={() => handleCopyLink(activeMagicLink.magicUrl)}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="accent"
                size="lg"
                className="w-full"
                onClick={() => {
                  const text = encodeURIComponent(
                    `Hola! Toca este enlace seguro desde tu celular para conectar las redes de ${activeMagicLink.workspaceName} a AIPosts en 1 minuto: ${activeMagicLink.magicUrl}`
                  );
                  window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener');
                }}
              >
                <Send className="w-4 h-4" />
                <span>Enviar por WhatsApp</span>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                onClick={() => {
                  window.open(`/connect/${activeMagicLink.token}`, '_blank', 'noopener');
                }}
              >
                <ExternalLink className="w-4 h-4" />
                <span>Probar vista cliente</span>
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
