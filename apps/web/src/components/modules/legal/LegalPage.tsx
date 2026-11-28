// Fecha y hora: 2026-11-28 11:29:00-04:00
// Páginas legales internas de AIPosts sincronizadas con DPana Soft C.A. (dpana.com.ve)

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AIPostsLogo } from '@/components/ui/AIPostsLogo';
import { Button, Card } from '@/components/ui/Primitives';

export const LegalPage: React.FC<{ kind: 'privacy' | 'terms' }> = ({ kind }) => {
  const isPrivacy = kind === 'privacy';

  return (
    <div className="min-h-screen bg-background text-foreground py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <AIPostsLogo size="sm" />
          <Button variant="outline" size="sm" onClick={() => (window.location.href = '/')}>
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a AIPosts</span>
          </Button>
        </div>

        <Card padding="lg" className="space-y-4">
          <div className="space-y-1 border-b border-border pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">DPana Soft C.A. · dpana.com.ve</p>
            <h1 className="text-2xl font-bold font-display">
              {isPrivacy ? 'Política de Privacidad' : 'Términos y Condiciones de Servicio'}
            </h1>
            <p className="text-xs text-muted-foreground">Actualizado: 28 de noviembre de 2026</p>
          </div>

          {isPrivacy ? (
            <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              <p>
                <strong>DPana Soft C.A.</strong> protege los datos de las empresas y usuarios que conectan sus cuentas
                de Instagram, Facebook y WhatsApp a <strong>AIPosts</strong>. Nunca vendemos ni compartimos tus
                conversaciones ni credenciales con terceros.
              </p>
              <p>
                Todas las autorizaciones se almacenan cifradas y puedes desconectar cualquier cuenta o solicitar la
                eliminación total de tus datos en{' '}
                <a href="https://www.dpana.com.ve/legal/data-deletion" className="text-primary underline">
                  https://www.dpana.com.ve/legal/data-deletion
                </a>{' '}
                o escribiendo a <strong>contacto@dpana.com.ve</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              <p>
                El uso de <strong>AIPosts</strong> está destinado exclusivamente a cuentas comerciales propias o
                debidamente autorizadas, respetando las normas anti-spam y las políticas oficiales de Meta.
              </p>
              <p>
                Recomendamos siempre los canales oficiales (WhatsApp Cloud con ventana de 24h gratis, Instagram y
                Facebook). Cualquier modo experimental opcional por QR requiere autorización explícita previa de la
                empresa cliente bajo su responsabilidad exclusiva.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
