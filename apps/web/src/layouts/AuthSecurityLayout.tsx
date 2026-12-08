// Fecha y hora: 2026-12-08 14:45:00-04:00
// Pantalla de Acceso Segura: Supabase Auth Multi-Tenant por Cliente + Registro de Empresas

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Sun, Moon, ArrowRight, ShieldCheck, Lock, Sparkles, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { loginSchema, useAppStore, type LoginFormValues } from '@aiposts/core';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { Button, Card, Input, Badge } from '@/components/ui/Primitives';
import { getDataProvider } from '@/services/data-client';

export const AuthSecurityLayout: React.FC = () => {
  const queryClient = useQueryClient();
  const { theme, toggleTheme, allowDataSwitch, setDataSource, setAuthSession, loginDemo } =
    useAppStore();
  const [isSignUp, setIsSignUp] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      setDataSource('supabase');
      const provider = getDataProvider('supabase');
      const res = await provider.authenticateWithSupabase(
        values.email,
        values.password,
        isSignUp,
        companyName
      );

      let firstWsId = '';
      try {
        const workspaces = await provider.listWorkspaces();
        if (workspaces[0]) {
          firstWsId = workspaces[0].id;
        } else if (companyName.trim()) {
          const created = await provider.createWorkspace({ name: companyName.trim() });
          firstWsId = created.id;
        }
      } catch {
        // Si no hay workspace todavía, el usuario podrá crearlo en Ajustes
      }

      queryClient.clear();
      setAuthSession(res.user, firstWsId);
      toast.success(
        isSignUp
          ? 'Cuenta creada con éxito. Bienvenido a AIPosts.'
          : 'Sesión iniciada. Panel y mensajería en vivo sincronizados.'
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
        <div className="flex flex-col items-center text-center mb-6">
          <AIPostsLogo variant="full" size="lg" className="mb-3" />
          <h1 className="text-xl font-bold font-display">
            {isSignUp ? 'Registra tu empresa en AIPosts' : 'Centro Omnicanal de Bots y Ventas'}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Administra WhatsApp (Kalixto IA), Instagram y Facebook de tu negocio desde un solo CRM en tiempo real.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          {isSignUp && (
            <div>
              <label className="block text-xs font-semibold mb-1">Nombre de tu empresa</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  placeholder="Ej. Mi Empresa, C.A."
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">Correo electrónico</label>
            <Input
              type="email"
              autoComplete="email"
              placeholder="correo@tuempresa.com"
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-destructive mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Contraseña</label>
            <Input
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              placeholder="Tu contraseña"
              {...register('password')}
            />
            {errors.password && (
              <p className="text-xs text-destructive mt-1">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full mt-1" disabled={loading}>
            <span>
              {loading
                ? 'Conectando...'
                : isSignUp
                  ? 'Crear cuenta empresarial'
                  : 'Entrar a mi panel en vivo'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsSignUp((v) => !v)}
            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            {isSignUp ? '¿Ya tienes cuenta? Inicia sesión' : '¿Nuevo cliente? Crear cuenta'}
          </button>
          {allowDataSwitch && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                queryClient.clear();
                loginDemo();
                toast.info('Entrando en modo demostración con datos de ejemplo.');
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Modo Demo</span>
            </Button>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-border space-y-2 text-[11px] text-muted-foreground">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong className="text-foreground">Aislamiento Multi-Empresa Seguro:</strong> Cada
              cliente accede exclusivamente a sus chats de WhatsApp, Instagram, Facebook y catálogo.
            </span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-primary" /> Conexión Cifrada y Privada
            </span>
            <Badge tone="lime">En Vivo</Badge>
          </div>
        </div>
      </Card>
    </div>
  );
};
