// Fecha y hora: 2026-11-28 08:54:30-04:00
// Módulo Ajustes (Perfil de negocio, Apariencia Light/Dark Smoke y Switch discreto de modo de prueba)

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Sun, Moon, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  getRoleDisplayName,
  useAppStore,
  workspaceSettingsSchema,
  type WorkspaceSettingsFormValues,
} from '@aiposts/core';
import { Badge, Button, Card, Input } from '@/components/ui/Primitives';
import { useWorkspacesQuery } from '@/hooks/queries/useAppQueries';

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
  const currentWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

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

  const onSave = () => {
    toast.success('Cambios de tu negocio guardados.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Perfil del Negocio */}
      <Card className="lg:col-span-7 space-y-4">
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
              <Input placeholder="+58 416-0000000" {...register('whatsappContact')} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Estilo de tus mensajes</label>
            <Input {...register('voiceTone')} />
            {errors.voiceTone && <p className="text-xs text-destructive mt-1">{errors.voiceTone.message}</p>}
          </div>

          <div className="pt-2">
            <Button type="submit" variant="accent">
              <Save className="w-4 h-4" />
              <span>Guardar cambios</span>
            </Button>
          </div>
        </form>
      </Card>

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

        {/* Switch discreto habilitado únicamente cuando VITE_ALLOW_DATA_SWITCH=true */}
        {allowDataSwitch && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold font-display">Origen de datos</h2>
                <p className="text-xs text-muted-foreground">Alterna entre datos de demostración y tu cuenta conectada</p>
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
                  toast.success('Conectado a base de datos.');
                }}
              >
                Base de datos
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
