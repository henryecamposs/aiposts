-- Fecha y hora: 2026-12-09 20:05:00-04:00
-- Base de Conocimiento RAG por Workspace + Seed oficial de dPana Soft, C.A. (dpana.com.ve)

CREATE TABLE IF NOT EXISTS public.rag_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'apps',
  source_url TEXT,
  keywords TEXT[] NOT NULL DEFAULT '{}',
  content TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, title)
);

CREATE INDEX IF NOT EXISTS idx_rag_documents_ws_active
  ON public.rag_documents (workspace_id, is_active);

ALTER TABLE public.rag_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rag_documents_member_all" ON public.rag_documents;
CREATE POLICY "rag_documents_member_all" ON public.rag_documents
  FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

-- Seed RAG oficial descargado de https://www.dpana.com.ve para dPana Soft, C.A.
INSERT INTO public.rag_documents (workspace_id, title, category, source_url, keywords, content, is_active)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'Perfil Corporativo dPana Soft, C.A.',
    'company',
    'https://www.dpana.com.ve',
    ARRAY['dpana', 'dpanasoft', 'empresa', 'ubicacion', 'caracas', 'contacto', 'whatsapp', 'soporte', 'quienes somos'],
    'dPana Soft, C.A. es una fábrica venezolana de software empresarial con sede en Caracas, Venezuela, despliegue regional y soporte remoto 24/7. Desarrollamos ecosistemas POS/ERP (AIPOS Suite), pasarelas de pago R4 y agentes de Inteligencia Artificial en producción. WhatsApp Business directo: +58 414-3662876 y +58 416-6278467. Sitio web oficial: https://www.dpana.com.ve. Instagram: @dpanasoftve.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'AIPOS Suite y AIPOS Express (POS / ERP SENIAT Dual)',
    'apps',
    'https://www.dpana.com.ve',
    ARRAY['aipos', 'pos', 'erp', 'seniat', 'fiscal', 'facturacion', 'offline', 'bcv', 'precio', 'licencia', 'express', 'suite', 'caja'],
    'AIPOS Suite y AIPOS Express son nuestro sistema ERP, Punto de Venta Fiscal SENIAT y Contabilidad. Precio desde $15/mes con 1 mes totalmente gratis de prueba. Facturación Dual (Máquina Fiscal + Imprenta Digital) en menos de 3 segundos. Funciona 100% offline sin internet, calcula tasa BCV automática y vuelto en USD. Ventaja patrimonial única: al 4to año la licencia pasa a ser $0 patrimonial para tu negocio.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'Ecosistema de Aplicaciones dPana Soft',
    'apps',
    'https://www.dpana.com.ve',
    ARRAY['apps', 'aplicaciones', 'aiposts', 'esmasbarato', 'qpones', 'yaestaa', 'washwonder', 'abu', 'tienda', 'gimnasio', 'vlogmaster', 'catalogo'],
    'Aplicaciones en producción de dPana Soft: 1) AIPOS Suite / Express (POS/ERP SENIAT desde $15/mes). 2) AIPosts (automatización de redes sociales, generación de contenido IA, bots omnicanal WhatsApp/Instagram/Facebook y CRM). 3) EsMasBarato.com (comparador y marketplace comercial). 4) qPones (sistema de cupones y fidelización QR). 5) YaEstaa.com (pedidos, sportbook/entretenimiento y gestión comercial). 6) Tienda en Línea integrada con Pago Móvil R4. 7) Gimnasio & Fitness (control de membresías QR). 8) WashWonder (gestión para autolavados). 9) ABU (Asistente Legal IA). 10) VlogMaster.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'Pasarela de Pagos R4 y Agentes Kalixto IA',
    'apps',
    'https://www.dpana.com.ve',
    ARRAY['r4', 'pago movil', 'pasarela', 'conciliacion', 'kalixto', 'ia', 'bot', 'chatbot', 'whatsapp', 'instagram', 'asistente'],
    'Pasarela de Pagos R4 (desde $350): cobros automatizados por Pago Móvil y conciliación bancaria inmediata integrada a tu POS o tienda en línea. Soluciones de Inteligencia Artificial & Asistentes Kalixto (desde $500): agentes IA entrenados con tu negocio, bots de WhatsApp/Instagram/Facebook 24/7, automatización de flujos y Arquitecto de Proyectos IA.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'Servicios de Desarrollo a Medida y Precios',
    'pricing',
    'https://www.dpana.com.ve',
    ARRAY['desarrollo', 'web', 'landing', 'app', 'movil', 'android', 'ios', 'ui', 'ux', 'cloud', 'vps', 'seo', 'iot', 'arduino', 'precio', 'precios', 'cotizar'],
    'Precios base transparentes para Venezuela en desarrollo a medida: Páginas Web & Landing Pages desde $250; Sistemas Web Administrativos SaaS desde $500; Aplicaciones Móviles Android/iOS (con modo offline) desde $800; Soluciones de IA & Asistentes desde $500; Pasarela de Pagos R4 desde $350; Diseño UI/UX Profesional desde $180; Infraestructura Cloud & VPS desde $150/mes; Optimización SEO & Presencia Local desde $80/mes; IoT & Automatización con Arduino desde $200.',
    true
  )
ON CONFLICT (workspace_id, title) DO UPDATE SET
  category = EXCLUDED.category,
  source_url = EXCLUDED.source_url,
  keywords = EXCLUDED.keywords,
  content = EXCLUDED.content,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- Asegurar catálogo real de dPana Soft en store_products para que Bot de Catálogo y Bot de Compras respondan con productos reales
INSERT INTO public.store_products (workspace_id, sku, name, description, price_usd, stock, category, rating, position, source, active)
SELECT '11111111-1111-4111-8111-111111111111', v.sku, v.name, v.description, v.price_usd, v.stock, v.category, v.rating, v.position, 'manual', true
FROM (
  VALUES
    ('DP-AIPOS-SUITE', 'AIPOS Suite (ERP & POS SENIAT Dual)', 'Facturación Dual en <3s, funciona offline sin internet, tasa BCV automática. 1 mes gratis y año 4 = $0 licencia.', 15.00, 99, 'ERP & POS', 5.0, 1),
    ('DP-AIPOSTS-PRO', 'AIPosts Omnicanal + Bots IA', 'Publicación directa IG/FB, CRM omnicanal WhatsApp/IG/FB y Bots con RAG e IA 24/7.', 29.00, 99, 'Marketing & IA', 4.9, 2),
    ('DP-R4-PAY', 'Pasarela de Pagos R4 (Pago Móvil)', 'Cobros automatizados por Pago Móvil con conciliación bancaria inmediata en segundos.', 350.00, 50, 'Fintech', 4.9, 3),
    ('DP-KALIXTO-IA', 'Agente Kalixto IA Personalizado 24/7', 'Bot inteligente conectado a tu catálogo, stock, RAG y sucursales en WhatsApp, IG y FB.', 500.00, 30, 'Inteligencia Artificial', 5.0, 4),
    ('DP-LANDING-WEB', 'Página Web / Landing Page Alta Conversión', 'Diseño moderno, catálogo digital, WhatsApp directo y optimización SEO inicial.', 250.00, 40, 'Desarrollo Web', 4.8, 5),
    ('DP-APP-MOVIL', 'Aplicación Móvil Android / iOS Offline', 'App nativa/multiplataforma para clientes o fuerza de ventas con sincronización offline.', 800.00, 20, 'Apps Móviles', 4.9, 6)
) AS v(sku, name, description, price_usd, stock, category, rating, position)
WHERE NOT EXISTS (
  SELECT 1 FROM public.store_products sp
  WHERE sp.workspace_id = '11111111-1111-4111-8111-111111111111' AND sp.sku = v.sku
);

NOTIFY pgrst, 'reload schema';
