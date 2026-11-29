// Fecha y hora: 2026-11-29 07:39:00-04:00
// Pantalla de Acceso Segura: Supabase Auth (PKCE + persistSession) + Suscripción + Conectividad OAuth Cifrada con Instagram/Meta

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Sun, Moon, ArrowRight, CheckCircle2, ShieldCheck, Lock, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  INITIAL_SUBSCRIPTIONS,
  INITIAL_WORKSPACES,
  loginSchema,
  useAppStore,
  type LoginFormValues,
} from '@aiposts/core';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { Button, Card, Input, Badge } from '@/components/ui/Primitives';
import { getDataProvider } from '@/services/data-client';

export const AuthSecurityLayout: React.FC = () => {
  const { theme, toggleTheme, loginDemo, activeWorkspaceId, setActiveWorkspaceId } = useAppStore();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const activeSub =
    INITIAL_SUBSCRIPTIONS.find((s) => s.workspaceId === activeWorkspaceId) ?? INITIAL_SUBSCRIPTIONS[0];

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

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      const res = await getDataProvider().authenticateWithSupabase(
        values.email,
        values.password,
        isSignUp
      );
      loginDemo(res.user);
      toast.success(
        res.mode === 'supabase_auth'
          ? 'Sesión autenticada en Supabase. Canales OAuth e Instagram sincronizados.'
          : 'Sesión iniciada con persistencia local activa y canales sincronizados.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setLoading(false);
    }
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
        <div className="flex flex-col items-center text-center mb-5">
          <AIPostsLogo variant="full" size="lg" className="mb-3" />
          <h1 className="text-xl font-bold font-display">Centro Omnicanal de Bots y Ventas</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Tu sesión, suscripción y conexión oficial con Instagram, WhatsApp y Facebook se mantienen sincronizadas de forma segura en Supabase.
          </p>
        </div>

        {/* Selector rápido de Negocio + Estado de Suscripción */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-muted-foreground">Negocio / Workspace</p>
            <Badge tone="lime">{activeSub.planLabel.split('·')[0]}</Badge>
          </div>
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Correo electrónico</label>
            <Input type="email" placeholder="tu@negocio.com" {...register('email')} />
            {errors.email && <p className="text-xs text-destructive mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Contraseña</label>
            <Input type="password" placeholder="Tu contraseña" {...register('password')} />
            {errors.password && <p className="text-xs text-destructive mt-1">{errors.password.message}</p>}
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full mt-1" disabled={loading}>
            <span>{isSignUp ? 'Crear cuenta y sincronizar' : 'Entrar con mi sesión'}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsSignUp((v) => !v)}
            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            {isSignUp ? '¿Ya tienes cuenta? Inicia sesión' : '¿Nuevo negocio? Regístrate en Supabase'}
          </button>
          <Button variant="secondary" size="sm" onClick={() => loginDemo()}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>Modo Demo</span>
          </Button>
        </div>

        {/* Garantía Legal y Seguridad OAuth Meta + Supabase */}
        <div className="mt-4 pt-3.5 border-t border-border space-y-2 text-[11px] text-muted-foreground">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong className="text-foreground">Conectividad Instagram y Meta 100% Legal:</strong> Los tokens OAuth se guardan cifrados (AES-256-GCM) en Supabase y se renuevan automáticamente al iniciar sesión sin pedir tu clave de Instagram.
            </span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-primary" /> Supabase Auth PKCE + RLS
            </span>
            <Badge tone="soft">Vence: {activeSub.currentPeriodEndLabel}</Badge>
          </div>
        </div>
      </Card>
    </div>
  );
};
