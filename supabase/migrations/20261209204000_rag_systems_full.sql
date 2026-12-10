-- Fecha y hora: 2026-12-09 20:40:00-04:00
-- Actualización completa de la Base de Conocimiento RAG de todos los sistemas de dPana Soft, C.A. en Supabase

INSERT INTO public.rag_documents (workspace_id, title, category, source_url, keywords, content, is_active)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'Perfil Corporativo dPana Soft, C.A.',
    'company',
    'https://www.dpana.com.ve',
    ARRAY['dpana', 'dpanasoft', 'empresa', 'ubicacion', 'caracas', 'contacto', 'whatsapp', 'soporte', 'quienes somos', 'horarios'],
    'dPana Soft, C.A. es una fábrica venezolana de software empresarial con sede en Caracas, Venezuela, despliegue regional y soporte remoto 24/7. Desarrolla ecosistemas POS/ERP (AIPOS Suite), pasarelas de pago R4, plataformas SaaS comerciales y agentes de Inteligencia Artificial en producción. WhatsApp Business directo: +58 414-3662876 y +58 416-6278467 (Bot WhatsApp: +58 414-7462136). Sitio web: https://www.dpana.com.ve. Instagram: @dpanasoftve.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'AIPOS Suite (ERP, POS Fiscal SENIAT y Nómina LOTTT)',
    'apps',
    'https://aipossuite.com',
    ARRAY['aipos', 'suite', 'pos', 'erp', 'seniat', 'fiscal', 'facturacion', 'offline', 'bcv', 'nomina', 'lottt', 'contabilidad', 'prov 0071', 'imprenta digital', 'precio', 'licencia'],
    'AIPOS Suite (https://aipossuite.com) es el ecosistema integral comercial y gastronómico de dPana Soft en Venezuela. Opera 100% offline sin internet (<3 segundos por factura), calcula tasa BCV automática y vuelto en USD. Cumplimiento SENIAT Dual: Máquina Fiscal (Prov. 0071) e Imprenta Digital (SNAT/2024/000102). Incluye contabilidad de doble partida, inventario multi-sucursal y nómina LOTTT. Precio desde $15/mes con 1 mes demo gratis. Ventaja patrimonial: al 4to año la licencia pasa a ser $0 patrimonial para tu negocio.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'AIPOS Express (POS Ágil en Línea)',
    'apps',
    'https://aipossuite.com/aipos-express',
    ARRAY['aipos express', 'express', 'pos web', 'navegador', 'emprendedores', 'inventario', 'caja', 'bcv', 'demo'],
    'AIPOS Express (https://aipossuite.com/aipos-express) es la versión ágil en línea de AIPOS Suite diseñada para comercios y emprendedores que desean operar facturación rápida, control de inventario, caja y tasa BCV al instante desde navegador web o móvil sin instalaciones complejas. Incluye 1 mes de demo gratis y planes desde $15/mes.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'AIPosts (Marketing IA, Bots Omnicanal y CRM)',
    'apps',
    'https://aiposts.dpana.com.ve',
    ARRAY['aiposts', 'redes', 'instagram', 'facebook', 'whatsapp', 'crm', 'bots', 'publicaciones', 'rag', 'ia'],
    'AIPosts (https://aiposts.dpana.com.ve) es la plataforma omnicanal de automatización de marketing, contenido IA y atención al cliente de dPana Soft. Permite publicar directo en Instagram y Facebook, gestionar un CRM unificado (WhatsApp, Instagram DM, comentarios de publicaciones y Facebook Messenger), construir flujos de bots con editor visual, usar IA dual (AIPOS API, Gemini u OpenAI) y entrenar respuestas con Base de Conocimiento RAG.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'EsMasBarato.com (Directorio Comercial y Cashea)',
    'apps',
    'https://esmasbarato.com',
    ARRAY['esmasbarato', 'es mas barato', 'directorio', 'ofertas', 'cashea', 'caracas', 'catia', 'comercios', 'vitrina'],
    'EsMasBarato.com (https://esmasbarato.com) es el directorio comercial y vitrina de ofertas hoy en Venezuela (enCaracas, enCatia y zonas comerciales) donde los clientes encuentran comercios verificados, precios competitivos y tiendas afiliadas a Cashea. Planes comerciales disponibles consultando con el equipo de ventas (+58 416-6278467).',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'qPones (CuponDigital y Fidelización QR)',
    'apps',
    'https://qpones.esmasbarato.com',
    ARRAY['qpones', 'cupones', 'cupondigital', 'fidelizacion', 'sellos', 'qr', 'premios', 'vuelto'],
    'qPones / CuponDigital (https://qpones.esmasbarato.com) es la billetera digital de fidelización para comercios del ecosistema EsMasBarato.com. Los clientes acumulan sellos de compra y de vuelto en tarjetas digitales y canjean premios con código QR directamente desde su celular, sin cartón ni papeles.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'YaEstaa.com (Suite SaaS B2B Sportbars y Subastas 3D)',
    'apps',
    'https://yaestaa.com',
    ARRAY['yaestaa', 'ya estaa', 'sportbar', 'sportbars', 'subastas', 'hipicas', '3d', 'remates', 'pos gastronomico', 'cupones'],
    'YaEstaa.com (https://yaestaa.com) es una suite SaaS B2B multi-tenant para locales comerciales y entretenimiento deportivo (+18). Integra POS gastronómico de barra, pantallas de subastas hípicas 3D en tiempo real para televisores, remates fijos y cupones QR en un solo ecosistema. Licencia SaaS B2B cotizable según el local.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'Pasarela de Pagos R4 y Soluciones Kalixto IA',
    'apps',
    'https://pay.dpana.com.ve',
    ARRAY['r4', 'pasarela', 'pago movil', 'c2p', 'p2c', 'conciliacion', 'banca', 'kalixto', 'ia', 'ocr', 'chatbot'],
    'Pasarela de Pagos R4 (https://pay.dpana.com.ve, desde $350): validación y conciliación automática de Pago Móvil C2P/P2C en menos de 1 segundo con conexión directa a la banca nacional. Soluciones de IA & Agentes Kalixto (https://www.dpana.com.ve/servicios/servicios-ia, desde $500): asistentes IA 24/7 por WhatsApp/Instagram/Facebook, cotización automática y OCR de documentos.',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'Servicios de Desarrollo a Medida, Apps y Cloud',
    'pricing',
    'https://www.dpana.com.ve',
    ARRAY['desarrollo', 'web', 'landing', 'sistemas web', 'saas', 'app', 'movil', 'android', 'ios', 'ui', 'ux', 'cloud', 'vps', 'seo', 'iot', 'arduino', 'precio', 'cotizar'],
    'Servicios de ingeniería a medida en dPana Soft: Páginas Web & Landing Pages (desde $250); Sistemas Web Administrativos SaaS (desde $500); Apps Móviles Android/iOS con modo offline (desde $800); Soluciones IA & Bots Kalixto (desde $500); Pasarela R4 (desde $350); Diseño UI/UX (desde $180); Cloud & VPS Cloudflare/Supabase (desde $150/mes); SEO Local (desde $80/mes); IoT & Arduino para básculas y hardware (desde $200). Además soluciones verticales como WashWonder (autolavados), ABU (Asistente Legal IA), Gimnasio & Fitness y VlogMaster.',
    true
  )
ON CONFLICT (workspace_id, title) DO UPDATE SET
  category = EXCLUDED.category,
  source_url = EXCLUDED.source_url,
  keywords = EXCLUDED.keywords,
  content = EXCLUDED.content,
  is_active = EXCLUDED.is_active,
  updated_at = now();
