// Fecha y hora: 2026-11-28 08:46:30-04:00
// Pantalla de Acceso y Selección de Negocio (Dual Smoke + RHF + Zod)

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Sun, Moon, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  INITIAL_WORKSPACES,
  loginSchema,
  useAppStore,
  type LoginFormValues,
} from '@aiposts/core';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { Button, Card, Input, Badge } from '@/components/ui/Primitives';

export const AuthSecurityLayout: React.FC = () => {
  const { theme, toggleTheme, loginDemo, activeWorkspaceId, setActiveWorkspaceId } = useAppStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'henry@aiposts.app',
      password: '••••••••',
    },
  });

  const onSubmit = () => {
    loginDemo();
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4">
        <Button variant="outline" size="sm" onClick={toggleTheme}>
          {theme === 'light-smoke' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          <span>{theme === 'light-smoke' ? 'Modo Oscuro' : 'Modo Claro'}</span>
        </Button>
      </div>

      <Card className="w-full max-w-md" padding="lg">
        <div className="flex flex-col items-center text-center mb-6">
          <AIPostsLogo variant="full" size="lg" className="mb-3" />
          <h1 className="text-xl font-bold font-display">Bienvenido a tu centro de redes</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Responde mensajes, crea contenido y programa tus redes en minutos.
          </p>
        </div>

        {/* Selector rápido de Negocio */}
        <div className="mb-5">
          <p className="text-xs font-semibold text-muted-foreground mb-2">Elige con qué negocio entrar</p>
          <div className="grid grid-cols-2 gap-2.5">
            {INITIAL_WORKSPACES.map((ws) => {
              const selected = ws.id === activeWorkspaceId;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => setActiveWorkspaceId(ws.id)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    selected
                      ? 'bg-secondary border-primary text-secondary-foreground'
                      : 'bg-background border-border hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold truncate">{ws.name}</span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                  </div>
                  <span className="text-[11px] text-muted-foreground block truncate mt-0.5">{ws.category}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Correo electrónico</label>
            <Input type="email" placeholder="tu@negocio.com" {...register('email')} />
            {errors.email && <p className="text-xs text-destructive mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Contraseña</label>
            <Input type="password" placeholder="Tu contraseña" {...register('password')} />
            {errors.password && <p className="text-xs text-destructive mt-1">{errors.password.message}</p>}
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full mt-2">
            <span>Entrar a mi cuenta</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="mt-5 pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
          <span>Acceso protegido</span>
          <Badge tone="soft">Listo para usar</Badge>
        </div>
      </Card>
    </div>
  );
};
