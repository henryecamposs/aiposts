// Fecha y hora: 2026-12-08 14:46:30-04:00
// Módulo Ajustes (Perfil de negocio real en Supabase, Creación de Empresas Multi-Tenant, Apariencia Light/Dark Smoke)

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Sun, Moon, Save, ShieldCheck, Building2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  getRoleDisplayName,
  useAppStore,
  workspaceSettingsSchema,
  type WorkspaceSettingsFormValues,
} from '@aiposts/core';
import { Badge, Button, Card, Input } from '@/components/ui/Primitives';
import {
  useCreateWorkspaceMutation,
  useUpdateWorkspaceMutation,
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
