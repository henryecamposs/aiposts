// Fecha y hora: 2026-12-08 14:46:30-04:00
// Módulo Ajustes (Perfil de negocio real en Supabase, Creación de Empresas Multi-Tenant, Apariencia Light/Dark Smoke)

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Sun, Moon, Save, ShieldCheck, Building2, Plus, Bot, KeyRound, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  BUSINESS_AI_TEMPLATES,
  GENERIC_DEFAULT_SYSTEM_PROMPT,
  getRoleDisplayName,
  useAppStore,
  workspaceAiSettingsSchema,
  workspaceSettingsSchema,
  type AiBusinessTemplateId,
  type WorkspaceAiSettingsFormValues,
  type WorkspaceSettingsFormValues,
} from '@aiposts/core';
import { Badge, Button, Card, ChannelBrandIcon, Input, Textarea } from '@/components/ui/Primitives';
import {
  useCreateWorkspaceMutation,
  useSaveWorkspaceAiConfigMutation,
  useUpdateWorkspaceMutation,
  useWorkspaceAiConfigQuery,
  useWorkspacesQuery,
} from '@/hooks/queries/useAppQueries';

export const SettingsModule: React.FC = () => {
  const {
    theme,
    setTheme,
    activeWorkspaceId,
    dataSource,
    setDataSource,
    allowDataSwitch,
  } = useAppStore();
  const { data: workspaces = [] } = useWorkspacesQuery();
  const updateWorkspace = useUpdateWorkspaceMutation();
  const createWorkspace = useCreateWorkspaceMutation();
  const currentWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyCategory, setNewCompanyCategory] = useState('Comercio y Servicios');
  const [newCompanyWhatsapp, setNewCompanyWhatsapp] = useState('');
  const [promptTab, setPromptTab] = useState<'generic' | 'whatsapp' | 'instagram' | 'facebook'>('generic');

  const { data: aiConfig } = useWorkspaceAiConfigQuery();
  const saveAiConfig = useSaveWorkspaceAiConfigMutation();

  const aiForm = useForm<WorkspaceAiSettingsFormValues>({
    resolver: zodResolver(workspaceAiSettingsSchema),
    values: {
      providerMode: aiConfig?.providerMode ?? 'aipos_api',
      autoReplyEnabled: aiConfig?.autoReplyEnabled ?? true,
      modelName: aiConfig?.modelName ?? 'aipos-text',
      apiKey: '',
      businessTemplate: aiConfig?.businessTemplate ?? 'generic',
      genericSystemPrompt: aiConfig?.genericSystemPrompt ?? GENERIC_DEFAULT_SYSTEM_PROMPT,
      whatsappPrompt: aiConfig?.channelPrompts?.whatsapp ?? '',
      instagramPrompt: aiConfig?.channelPrompts?.instagram ?? '',
      facebookPrompt: aiConfig?.channelPrompts?.facebook ?? '',
    },
  });

  const activeProviderMode = aiForm.watch('providerMode');

  const handleApplyTemplate = (templateId: AiBusinessTemplateId) => {
    const tpl = BUSINESS_AI_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    aiForm.setValue('businessTemplate', tpl.id);
    if (promptTab === 'generic') {
      aiForm.setValue('genericSystemPrompt', tpl.systemPrompt);
    } else if (promptTab === 'whatsapp') {
      aiForm.setValue('whatsappPrompt', tpl.systemPrompt);
    } else if (promptTab === 'instagram') {
      aiForm.setValue('instagramPrompt', tpl.systemPrompt);
    } else {
      aiForm.setValue('facebookPrompt', tpl.systemPrompt);
    }
    toast.success(`Plantilla "${tpl.label}" cargada en el prompt activo.`);
  };

  const onSaveAi = async (values: WorkspaceAiSettingsFormValues) => {
    try {
      await saveAiConfig.mutateAsync({
        workspaceId: activeWorkspaceId,
        providerMode: values.providerMode,
        autoReplyEnabled: values.autoReplyEnabled,
        modelName:
          values.providerMode === 'aipos_api'
            ? 'aipos-text'
            : values.modelName.trim() || (values.providerMode === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'),
        apiKey: values.apiKey?.trim() || undefined,
        businessTemplate: values.businessTemplate,
        genericSystemPrompt: values.genericSystemPrompt.trim(),
        channelPrompts: {
          whatsapp: values.whatsappPrompt?.trim() || undefined,
          instagram: values.instagramPrompt?.trim() || undefined,
          facebook: values.facebookPrompt?.trim() || undefined,
        },
      });
      aiForm.setValue('apiKey', '');
      toast.success('Configuración de IA y System Prompts por canal guardados.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la configuración IA.');
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<WorkspaceSettingsFormValues>({
    resolver: zodResolver(workspaceSettingsSchema),
    values: {
      name: currentWorkspace?.name ?? 'Mi Negocio',
      category: currentWorkspace?.category ?? 'Comercio',
      voiceTone: currentWorkspace?.brandKit.voiceTone ?? 'Cercano y claro',
      whatsappContact: currentWorkspace?.brandKit.whatsappContact ?? '',
    },
  });

  const onSave = async (values: WorkspaceSettingsFormValues) => {
    try {
      await updateWorkspace.mutateAsync(values);
      toast.success('Cambios de tu negocio guardados.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName.trim()) {
      toast.error('Escribe el nombre de la nueva empresa.');
      return;
    }
    try {
      const created = await createWorkspace.mutateAsync({
        name: newCompanyName.trim(),
        category: newCompanyCategory.trim() || 'Empresa',
        whatsappContact: newCompanyWhatsapp.trim() || undefined,
      });
      setNewCompanyName('');
      setNewCompanyWhatsapp('');
      toast.success(`Empresa "${created.name}" creada y activada.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo crear la empresa.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Perfil del Negocio */}
      <div className="lg:col-span-7 space-y-4">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-display">Datos de tu negocio</h2>
              <p className="text-xs text-muted-foreground">Personaliza cómo te presentamos ante tus clientes</p>
            </div>
            {currentWorkspace && (
              <Badge tone="soft">
                <ShieldCheck className="w-3.5 h-3.5" />
                {getRoleDisplayName(currentWorkspace.role)}
              </Badge>
            )}
          </div>

          <form onSubmit={handleSubmit(onSave)} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Nombre del negocio</label>
              <Input {...register('name')} />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Rubro o actividad</label>
                <Input {...register('category')} />
                {errors.category && <p className="text-xs text-destructive mt-1">{errors.category.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">WhatsApp de contacto</label>
                <Input placeholder="+58 416-6278467" {...register('whatsappContact')} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Estilo de tus mensajes</label>
              <Input {...register('voiceTone')} />
              {errors.voiceTone && <p className="text-xs text-destructive mt-1">{errors.voiceTone.message}</p>}
            </div>

            <div className="pt-2">
              <Button type="submit" variant="accent" disabled={updateWorkspace.isPending}>
                <Save className="w-4 h-4" />
                <span>{updateWorkspace.isPending ? 'Guardando...' : 'Guardar cambios'}</span>
              </Button>
            </div>
          </form>
        </Card>

        {/* Configuración de IA Dual + System Prompts por Canal + Plantillas de Negocio */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold font-display flex items-center gap-2">
                <Bot className="w-4 h-4 text-primary" /> Asistente IA Dual y Prompts por Canal
              </h2>
              <p className="text-xs text-muted-foreground">
                Usa <b>aipos-api</b> o conecta tu propia API Key de <b>Gemini / ChatGPT</b> para responder chats con &ldquo;Asistente activo&rdquo;
              </p>
            </div>
            <Badge tone={aiForm.watch('autoReplyEnabled') ? 'lime' : 'neutral'}>
              {aiForm.watch('autoReplyEnabled') ? 'IA Automática Activa' : 'Solo Manual'}
            </Badge>
          </div>

          <form onSubmit={aiForm.handleSubmit(onSaveAi)} className="space-y-4">
            {/* Switch respuesta automática en chats con Asistente activo */}
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-background border border-border cursor-pointer">
              <div>
                <div className="text-xs font-bold">Permitir respuesta automática IA en chats activos</div>
                <div className="text-[11px] text-muted-foreground">
                  Cuando un chat específico tiene &ldquo;Asistente activo&rdquo;, la IA responde automáticamente según el canal.
                </div>
              </div>
              <input
                type="checkbox"
                className="w-4 h-4 accent-primary cursor-pointer"
                {...aiForm.register('autoReplyEnabled')}
              />
            </label>

            {/* Selector 2 Opciones: aipos-api vs API Key propia */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'aipos_api', title: 'IA aipos-api', desc: 'Incluida y lista sin API Key' },
                  { id: 'gemini', title: 'API Key Gemini', desc: 'Google AI (gemini-2.5-flash)' },
                  { id: 'openai', title: 'API Key ChatGPT', desc: 'OpenAI (gpt-4o-mini / gpt-4o)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    aiForm.setValue('providerMode', opt.id);
                    aiForm.setValue(
                      'modelName',
                      opt.id === 'aipos_api' ? 'aipos-text' : opt.id === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'
                    );
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    activeProviderMode === opt.id
                      ? 'bg-secondary border-primary text-secondary-foreground'
                      : 'bg-background border-border hover:border-primary/40'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.title}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>

            {activeProviderMode !== 'aipos_api' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-background border border-border">
                <div>
                  <label className="text-xs font-semibold mb-1 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-primary" />
                    API Key ({activeProviderMode === 'gemini' ? 'Google Gemini' : 'OpenAI ChatGPT'})
                  </label>
                  <Input
                    type="password"
                    placeholder={
                      aiConfig?.hasCustomApiKey
                        ? `Guardada (${aiConfig.maskedApiKey}) — deja vacío para conservar`
                        : 'Pega tu clave secreta aquí...'
                    }
                    {...aiForm.register('apiKey')}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Modelo IA</label>
                  <Input
                    placeholder={activeProviderMode === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
                    {...aiForm.register('modelName')}
                  />
                </div>
              </div>
            )}

            {/* Selector de Plantillas por Modelo de Negocio */}
            <div className="space-y-2">
              <label className="text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary" /> Plantillas por modelo de negocio (1 clic)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {BUSINESS_AI_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl.id)}
                    title={tpl.description}
                    className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold text-left transition cursor-pointer ${
                      aiForm.watch('businessTemplate') === tpl.id
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:border-primary/40'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* System Prompt Genérico + Overrides por Canal */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'generic', label: 'Genérico (Todos los canales)' },
                    { id: 'whatsapp', label: 'WhatsApp' },
                    { id: 'instagram', label: 'Instagram' },
                    { id: 'facebook', label: 'Facebook' },
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setPromptTab(ch.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      promptTab === ch.id
                        ? 'bg-secondary text-secondary-foreground border border-primary/40'
                        : 'bg-background text-muted-foreground border border-border'
                    }`}
                  >
                    {ch.id !== 'generic' && <ChannelBrandIcon channel={ch.id} className="w-3.5 h-3.5" />}
                    <span>{ch.label}</span>
                  </button>
                ))}
              </div>

              {promptTab === 'generic' && (
                <div>
                  <Textarea
                    rows={4}
                    placeholder="Instrucciones generales de comportamiento de la IA..."
                    {...aiForm.register('genericSystemPrompt')}
                  />
                  {aiForm.formState.errors.genericSystemPrompt && (
                    <p className="text-xs text-destructive mt-1">
                      {aiForm.formState.errors.genericSystemPrompt.message}
                    </p>
                  )}
                </div>
              )}
              {promptTab === 'whatsapp' && (
                <Textarea
                  rows={4}
                  placeholder="Opcional: System Prompt específico para WhatsApp (si queda vacío usa el Genérico)..."
                  {...aiForm.register('whatsappPrompt')}
                />
              )}
              {promptTab === 'instagram' && (
                <Textarea
                  rows={4}
                  placeholder="Opcional: System Prompt específico para Instagram DM y comentarios (si queda vacío usa el Genérico)..."
                  {...aiForm.register('instagramPrompt')}
                />
              )}
              {promptTab === 'facebook' && (
                <Textarea
                  rows={4}
                  placeholder="Opcional: System Prompt específico para Facebook Messenger (si queda vacío usa el Genérico)..."
                  {...aiForm.register('facebookPrompt')}
                />
              )}
            </div>

            <Button type="submit" variant="accent" disabled={saveAiConfig.isPending}>
              <Save className="w-4 h-4" />
              <span>{saveAiConfig.isPending ? 'Guardando configuración IA...' : 'Guardar configuración IA'}</span>
            </Button>
          </form>
        </Card>

        {/* Alta de Nueva Empresa / Cliente Multi-Tenant */}
        <Card className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-display flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" /> Agregar nueva empresa / cliente
              </h2>
              <p className="text-xs text-muted-foreground">
                Crea un workspace aislado con sus propios canales, chats de WhatsApp, catálogo y bots
              </p>
            </div>
            <Badge tone="lime">{workspaces.length} activas</Badge>
          </div>

          <form onSubmit={handleCreateCompany} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Input
              value={newCompanyName}
              onChange={(e) => setNewCompanyName(e.target.value)}
              placeholder="Nombre empresa (ej. Cliente VIP)"
            />
            <Input
              value={newCompanyCategory}
              onChange={(e) => setNewCompanyCategory(e.target.value)}
              placeholder="Rubro"
            />
            <Input
              value={newCompanyWhatsapp}
              onChange={(e) => setNewCompanyWhatsapp(e.target.value)}
              placeholder="WhatsApp (+58...)"
            />
            <div className="sm:col-span-3">
              <Button type="submit" variant="secondary" size="sm" disabled={createWorkspace.isPending}>
                <Plus className="w-4 h-4" />
                <span>{createWorkspace.isPending ? 'Creando...' : 'Crear y cambiar a esta empresa'}</span>
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Apariencia & Preferencias */}
      <div className="lg:col-span-5 space-y-4">
        <Card className="space-y-3.5">
          <div>
            <h2 className="text-base font-bold font-display">Apariencia</h2>
            <p className="text-xs text-muted-foreground">Elige el fondo que te resulte más cómodo</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('light-smoke')}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                theme === 'light-smoke'
                  ? 'bg-secondary border-primary text-secondary-foreground'
                  : 'bg-background border-border'
              }`}
            >
              <Sun className="w-5 h-5 text-primary mb-2" />
              <div className="text-sm font-bold">Claro</div>
              <div className="text-[11px] text-muted-foreground">Limpio y luminoso</div>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark-smoke')}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                theme === 'dark-smoke'
                  ? 'bg-secondary border-primary text-secondary-foreground'
                  : 'bg-background border-border'
              }`}
            >
              <Moon className="w-5 h-5 text-primary mb-2" />
              <div className="text-sm font-bold">Oscuro</div>
              <div className="text-[11px] text-muted-foreground">Descansa la vista</div>
            </button>
          </div>
        </Card>

        {allowDataSwitch && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold font-display">Origen de datos</h2>
                <p className="text-xs text-muted-foreground">
                  Alterna entre datos de demostración y tu cuenta conectada en vivo
                </p>
              </div>
              <Badge tone={dataSource === 'mock' ? 'soft' : 'lime'}>
                {dataSource === 'mock' ? 'Demostración' : 'En vivo'}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={dataSource === 'mock' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setDataSource('mock');
                  toast.info('Usando datos de demostración.');
                }}
              >
                Demostración
              </Button>
              <Button
                variant={dataSource === 'supabase' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setDataSource('supabase');
                  toast.success('Modo En Vivo activado.');
                }}
              >
                Modo En Vivo
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
