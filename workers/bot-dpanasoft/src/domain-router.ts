// Fecha y hora: 2026-12-14 23:48:00-04:00 (America/Caracas)
// Motor Multi-Dominio de Bots y Calificación de Sistema para botDpanaSoft + AIPosts CRM

import type { SupabaseBridgeConfig } from './supabase-sync';

export type SystemConfidence = 'manual' | 'domain' | 'outbound' | 'keyword' | 'default';
export type DomainBadgeTone = 'lime' | 'lila' | 'amber' | 'emerald' | 'sky' | 'rose';

export interface DomainBotRoute {
  id: string;
  workspaceId: string;
  systemKey: string;
  displayName: string;
  description: string;
  domainPatterns: string[];
  detectionKeywords: string[];
  flowId?: string | null;
  systemPrompt: string;
  ragFilterKeywords: string[];
  badgeTone: DomainBadgeTone;
  metaTemplateName?: string | null;
  metaTemplateLang: string;
  dailyOutboundLimit: number;
  isActive: boolean;
  isDefault: boolean;
  updatedAtIso?: string;
}

interface RawDomainBotRoute {
  id: string;
  workspace_id: string;
  system_key: string;
  display_name: string;
  description?: string | null;
  domain_patterns?: string[] | null;
  detection_keywords?: string[] | null;
  flow_id?: string | null;
  system_prompt?: string | null;
  rag_filter_keywords?: string[] | null;
  badge_tone?: string | null;
  meta_template_name?: string | null;
  meta_template_lang?: string | null;
  daily_outbound_limit?: number | null;
  is_active?: boolean | null;
  is_default?: boolean | null;
  updated_at?: string | null;
}

export const DEFAULT_DOMAIN_ROUTES: DomainBotRoute[] = [
  {
    id: 'default-esmasbarato',
    workspaceId: '11111111-1111-4111-8111-111111111111',
    systemKey: 'esmasbarato',
    displayName: 'EsMasBarato / enCatia',
    description:
      'Bot especializado para *.esmasbarato.com, enCatia y qPones (captación, verificación de comercios y ofertas Cashea).',
    domainPatterns: [
      '*.esmasbarato.com',
      'esmasbarato.com',
      'encatia.esmasbarato.com',
      'encatia.dpana.com.ve',
      'qpones.esmasbarato.com',
    ],
    detectionKeywords: [
      'esmasbarato',
      'es mas barato',
      'encatia',
      'en catia',
      'catia',
      'cashea',
      'qpones',
      'cupondigital',
      'directorio',
      'vitrina',
    ],
    flowId: '51000000-0000-4000-8000-000000000001',
    systemPrompt:
      'Eres el asistente oficial de EsMasBarato.com y enCatia (ecosistema dPana Soft). Ayudas a comercios y usuarios venezolanos sobre el directorio local, publicación de ofertas hoy, tiendas afiliadas a Cashea y fidelización QR con qPones. Responde cercano, claro y breve. Para activar un comercio o ventas directas indica +58 416-6278467.',
    ragFilterKeywords: ['esmasbarato', 'catia', 'cashea', 'qpones', 'cupones', 'directorio', 'vitrina'],
    badgeTone: 'lime',
    metaTemplateName: null,
    metaTemplateLang: 'es',
    dailyOutboundLimit: 200,
    isActive: true,
    isDefault: false,
  },
  {
    id: 'default-aipos',
    workspaceId: '11111111-1111-4111-8111-111111111111',
    systemKey: 'aipos',
    displayName: 'AIPOS Suite & Express',
    description:
      'Bot especializado para aipossuite.com y aipos.dpana.com.ve (POS offline, SENIAT Dual, BCV y nómina LOTTT).',
    domainPatterns: ['aipossuite.com', '*.aipossuite.com', 'aipos.dpana.com.ve'],
    detectionKeywords: [
      'aipos',
      'aipossuite',
      'aipos express',
      'seniat',
      'imprenta digital',
      'maquina fiscal',
      'prov 0071',
      'nomina',
      'lottt',
      'punto de venta',
      'pos',
      'erp',
    ],
    flowId: '51000000-0000-4000-8000-000000000002',
    systemPrompt:
      'Eres el especialista oficial de AIPOS Suite y AIPOS Express (https://aipossuite.com). Resuelves dudas sobre facturación fiscal SENIAT Dual (Máquina Fiscal Prov. 0071 e Imprenta Digital), operación 100% offline, tasa BCV automática, inventario, nómina LOTTT, planes desde $15/mes con 1 mes gratis y licencia patrimonial $0 al 4to año. Pide rubro y ciudad para activar la demo.',
    ragFilterKeywords: ['aipos', 'suite', 'express', 'seniat', 'fiscal', 'erp', 'pos', 'nomina'],
    badgeTone: 'sky',
    metaTemplateName: null,
    metaTemplateLang: 'es',
    dailyOutboundLimit: 200,
    isActive: true,
    isDefault: false,
  },
  {
    id: 'default-dpanasoft',
    workspaceId: '11111111-1111-4111-8111-111111111111',
    systemKey: 'dpanasoft',
    displayName: 'dPana Soft Corporativo',
    description:
      'Bot corporativo para dpana.com.ve y pay.dpana.com.ve (desarrollo a medida, Pasarela R4 y Agentes Kalixto IA).',
    domainPatterns: ['dpana.com.ve', 'www.dpana.com.ve', 'pay.dpana.com.ve'],
    detectionKeywords: [
      'dpana',
      'dpanasoft',
      'pasarela r4',
      'r4',
      'pago movil',
      'kalixto',
      'desarrollo a medida',
      'app movil',
      'washwonder',
      'abu',
      'vlogmaster',
    ],
    flowId: '51000000-0000-4000-8000-000000000003',
    systemPrompt:
      'Eres Kalixto, asistente corporativo oficial de dPana Soft, C.A. (https://www.dpana.com.ve). Informas sobre el ecosistema completo (AIPOS, AIPosts, EsMasBarato, qPones, YaEstaa), Pasarela R4, Agentes IA y desarrollo de software a medida. Responde con precisión usando el RAG y guía hacia demostración o cotización (+58 416-6278467).',
    ragFilterKeywords: ['dpana', 'dpanasoft', 'r4', 'kalixto', 'desarrollo', 'company', 'pricing'],
    badgeTone: 'lila',
    metaTemplateName: null,
    metaTemplateLang: 'es',
    dailyOutboundLimit: 200,
    isActive: true,
    isDefault: true,
  },
  {
    id: 'default-yaestaa',
    workspaceId: '11111111-1111-4111-8111-111111111111',
    systemKey: 'yaestaa',
    displayName: 'YaEstaa Sportbars 3D',
    description:
      'Bot B2B especializado para yaestaa.com (sportbars +18, POS de barra, subastas hípicas 3D y remates fijos).',
    domainPatterns: ['yaestaa.com', '*.yaestaa.com'],
    detectionKeywords: [
      'yaestaa',
      'ya estaa',
      'sportbar',
      'sportbars',
      'sportbook',
      'subastas',
      'hipicas',
      'remates',
      'remate fijo',
      '3d',
    ],
    flowId: '51000000-0000-4000-8000-000000000004',
    systemPrompt:
      'Eres el asesor comercial B2B oficial de YaEstaa.com (https://yaestaa.com). Explicas la suite SaaS para sportbars (+18): POS gastronómico de barra, pantallas 3D de subastas hípicas en vivo, remates fijos y cupones QR. Invita a agendar demostración indicando nombre del local y ciudad (+58 416-6278467).',
    ragFilterKeywords: ['yaestaa', 'sportbar', 'subastas', 'hipicas', 'remates', '3d'],
    badgeTone: 'amber',
    metaTemplateName: null,
    metaTemplateLang: 'es',
    dailyOutboundLimit: 200,
    isActive: true,
    isDefault: false,
  },
  {
    id: 'default-aiposts',
    workspaceId: '11111111-1111-4111-8111-111111111111',
    systemKey: 'aiposts',
    displayName: 'AIPosts CRM & Bots IA',
    description:
      'Bot especializado para aiposts.dpana.com.ve (CRM omnicanal WhatsApp/IG/FB, publicaciones IA y bots multi-dominio).',
    domainPatterns: ['aiposts.dpana.com.ve'],
    detectionKeywords: [
      'aiposts',
      'crm omnicanal',
      'automatizacion redes',
      'publicar instagram',
      'bot whatsapp',
      'flujos bot',
    ],
    flowId: '51000000-0000-4000-8000-000000000005',
    systemPrompt:
      'Eres el asesor oficial de AIPosts (https://aiposts.dpana.com.ve). Explicas cómo AIPosts centraliza WhatsApp, Instagram, Facebook y Web en un solo CRM con publicación directa, bots visuales, IA dual y RAG entrenable por sistema.',
    ragFilterKeywords: ['aiposts', 'crm', 'bots', 'redes', 'rag', 'publicaciones'],
    badgeTone: 'emerald',
    metaTemplateName: null,
    metaTemplateLang: 'es',
    dailyOutboundLimit: 200,
    isActive: true,
    isDefault: false,
  },
];

function normalizeText(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function extractHostname(input?: string | null): string {
  if (!input) return '';
  const trimmed = String(input).trim().toLowerCase();
  if (!trimmed) return '';
  try {
    const withProto = trimmed.includes('://') ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    return u.hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return trimmed
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .split(':')[0]
      .toLowerCase();
  }
}

export function matchDomainPattern(hostname: string, pattern: string): boolean {
  const host = extractHostname(hostname);
  const pat = String(pattern || '').trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  if (!host || !pat) return false;
  if (pat === host) return true;
  if (pat.startsWith('*.')) {
    const suffix = pat.slice(2);
    return host === suffix || host.endsWith(`.${suffix}`);
  }
  return false;
}

function mapRawRoute(r: RawDomainBotRoute): DomainBotRoute {
  const validTones: DomainBadgeTone[] = ['lime', 'lila', 'amber', 'emerald', 'sky', 'rose'];
  const tone = validTones.includes(r.badge_tone as DomainBadgeTone)
    ? (r.badge_tone as DomainBadgeTone)
    : 'lila';
  return {
    id: r.id,
    workspaceId: r.workspace_id,
    systemKey: r.system_key,
    displayName: r.display_name,
    description: r.description ?? '',
    domainPatterns: Array.isArray(r.domain_patterns) ? r.domain_patterns : [],
    detectionKeywords: Array.isArray(r.detection_keywords) ? r.detection_keywords : [],
    flowId: r.flow_id ?? null,
    systemPrompt: r.system_prompt ?? '',
    ragFilterKeywords: Array.isArray(r.rag_filter_keywords) ? r.rag_filter_keywords : [],
    badgeTone: tone,
    metaTemplateName: r.meta_template_name ?? null,
    metaTemplateLang: r.meta_template_lang || 'es',
    dailyOutboundLimit: Number(r.daily_outbound_limit ?? 200) || 200,
    isActive: r.is_active !== false,
    isDefault: Boolean(r.is_default),
    updatedAtIso: r.updated_at ?? undefined,
  };
}

export async function listDomainBotRoutes(sbCfg: SupabaseBridgeConfig): Promise<DomainBotRoute[]> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) {
    return DEFAULT_DOMAIN_ROUTES;
  }
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  try {
    const res = await fetch(
      `${base}/rest/v1/domain_bot_routes?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&order=is_default.asc,display_name.asc`,
      {
        headers: {
          apikey: sbCfg.supabaseSecretKey,
          Authorization: `Bearer ${sbCfg.supabaseSecretKey}`,
        },
      }
    );
    if (!res.ok) return DEFAULT_DOMAIN_ROUTES;
    const rows = (await res.json().catch(() => [])) as RawDomainBotRoute[];
    if (!Array.isArray(rows) || rows.length === 0) return DEFAULT_DOMAIN_ROUTES;
    return rows.map(mapRawRoute);
  } catch {
    return DEFAULT_DOMAIN_ROUTES;
  }
}

export async function upsertDomainBotRoute(
  sbCfg: SupabaseBridgeConfig,
  userId: string,
  input: {
    systemKey: string;
    displayName: string;
    description?: string;
    domainPatterns: string[];
    detectionKeywords: string[];
    flowId?: string | null;
    systemPrompt: string;
    ragFilterKeywords: string[];
    badgeTone?: DomainBadgeTone;
    metaTemplateName?: string | null;
    metaTemplateLang?: string;
    dailyOutboundLimit?: number;
    isActive?: boolean;
    isDefault?: boolean;
  }
): Promise<DomainBotRoute> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) {
    throw new Error('Supabase no configurado en el Worker.');
  }
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  const h = {
    apikey: sbCfg.supabaseSecretKey,
    Authorization: `Bearer ${sbCfg.supabaseSecretKey}`,
    'Content-Type': 'application/json',
  };

  // Validar membresía del usuario en el workspace
  const memRes = await fetch(
    `${base}/rest/v1/workspace_members?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&user_id=eq.${encodeURIComponent(userId)}&select=role`,
    { headers: h }
  );
  const members = (await memRes.json().catch(() => [])) as Array<{ role?: string }>;
  if (!Array.isArray(members) || members.length === 0) {
    throw new Error('Sin permisos sobre el workspace indicado.');
  }

  const normalizedKey = normalizeText(input.systemKey).replace(/[^a-z0-9_-]/g, '');
  if (!normalizedKey) throw new Error('systemKey es obligatorio (solo letras, números, - o _).');

  const body = {
    workspace_id: sbCfg.workspaceId,
    system_key: normalizedKey,
    display_name: input.displayName.trim() || normalizedKey,
    description: (input.description ?? '').trim(),
    domain_patterns: input.domainPatterns.map((p) => p.trim().toLowerCase()).filter(Boolean),
    detection_keywords: input.detectionKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean),
    flow_id: input.flowId?.trim() || null,
    system_prompt: input.systemPrompt.trim(),
    rag_filter_keywords: input.ragFilterKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean),
    badge_tone: input.badgeTone || 'lila',
    meta_template_name: input.metaTemplateName?.trim() || null,
    meta_template_lang: (input.metaTemplateLang || 'es').trim(),
    daily_outbound_limit: Math.max(1, Math.min(100000, Number(input.dailyOutboundLimit ?? 200) || 200)),
    is_active: input.isActive !== false,
    is_default: Boolean(input.isDefault),
    updated_at: new Date().toISOString(),
  };

  const res = await fetch(`${base}/rest/v1/domain_bot_routes?on_conflict=workspace_id,system_key`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`No se pudo guardar ruta de bot (${res.status}): ${await res.text()}`);
  }
  const rows = (await res.json()) as RawDomainBotRoute[];
  return mapRawRoute(rows[0]);
}

export async function deleteDomainBotRoute(
  sbCfg: SupabaseBridgeConfig,
  userId: string,
  systemKey: string
): Promise<void> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) {
    throw new Error('Supabase no configurado en el Worker.');
  }
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  const h = {
    apikey: sbCfg.supabaseSecretKey,
    Authorization: `Bearer ${sbCfg.supabaseSecretKey}`,
    'Content-Type': 'application/json',
  };
  const memRes = await fetch(
    `${base}/rest/v1/workspace_members?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&user_id=eq.${encodeURIComponent(userId)}&select=role`,
    { headers: h }
  );
  const members = (await memRes.json().catch(() => [])) as Array<{ role?: string }>;
  if (!Array.isArray(members) || members.length === 0) {
    throw new Error('Sin permisos sobre el workspace indicado.');
  }

  const res = await fetch(
    `${base}/rest/v1/domain_bot_routes?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&system_key=eq.${encodeURIComponent(systemKey)}`,
    { method: 'DELETE', headers: h }
  );
  if (!res.ok) {
    throw new Error(`No se pudo eliminar bot de dominio (${res.status}): ${await res.text()}`);
  }
}

export interface ResolvedSystemOrigin {
  systemKey: string;
  sourceDomain: string | null;
  confidence: SystemConfidence;
  route: DomainBotRoute | null;
}

/**
 * Resolución determinística de origen/sistema en 5 niveles de prioridad:
 * 1. Override manual bloqueado (systemLocked = true)
 * 2. Dominio web / sistema explícito (Origin, hostname, systemHint)
 * 3. Sistema heredado de conversación previa (ej. envío saliente desde enCatia)
 * 4. Etiqueta [REF:<system>] o dominio/URL mencionado dentro del texto
 * 5. Palabras clave de intención en el texto -> fallback a default o unclassified
 */
export function resolveSystemOrigin(params: {
  routes: DomainBotRoute[];
  existingSystem?: string | null;
  existingDomain?: string | null;
  systemLocked?: boolean;
  explicitSystem?: string | null;
  sourceDomain?: string | null;
  incomingText?: string | null;
}): ResolvedSystemOrigin {
  const activeRoutes = params.routes.filter((r) => r.isActive);
  const findByKey = (key?: string | null) =>
    key ? activeRoutes.find((r) => r.systemKey.toLowerCase() === key.toLowerCase()) ?? null : null;

  const cleanDomain = extractHostname(params.sourceDomain) || extractHostname(params.existingDomain) || null;

  // 1. Override manual bloqueado en CRM
  if (params.systemLocked && params.existingSystem && params.existingSystem !== 'unclassified') {
    return {
      systemKey: params.existingSystem,
      sourceDomain: cleanDomain,
      confidence: 'manual',
      route: findByKey(params.existingSystem),
    };
  }

  // 2a. Dominio web explícito (ej. encatia.esmasbarato.com -> *.esmasbarato.com)
  const explicitHost = extractHostname(params.sourceDomain);
  if (explicitHost) {
    // Preferir coincidencia exacta antes de wildcard
    const exactMatch = activeRoutes.find((r) =>
      r.domainPatterns.some((p) => !p.startsWith('*.') && matchDomainPattern(explicitHost, p))
    );
    const wildcardMatch =
      exactMatch ??
      activeRoutes.find((r) =>
        r.domainPatterns.some((p) => p.startsWith('*.') && matchDomainPattern(explicitHost, p))
      );
    if (wildcardMatch) {
      return {
        systemKey: wildcardMatch.systemKey,
        sourceDomain: explicitHost,
        confidence: 'domain',
        route: wildcardMatch,
      };
    }
  }

  // 2b. Sistema explícito indicado por API (ej. enCatia -> sourceSystem: 'esmasbarato')
  if (params.explicitSystem && params.explicitSystem !== 'unclassified') {
    const matched = findByKey(params.explicitSystem);
    return {
      systemKey: matched?.systemKey ?? params.explicitSystem,
      sourceDomain: explicitHost || cleanDomain,
      confidence: explicitHost ? 'domain' : 'outbound',
      route: matched,
    };
  }

  const text = String(params.incomingText || '');
  const normalizedText = normalizeText(text);

  // 4a. Marcador explícito [REF:sistema] o #sistema en el mensaje
  const refMatch = text.match(/\[(?:ref|sys|origen):([a-z0-9_-]+)\]/i);
  if (refMatch?.[1]) {
    const byRef = findByKey(refMatch[1]);
    if (byRef) {
      return {
        systemKey: byRef.systemKey,
        sourceDomain: cleanDomain,
        confidence: 'domain',
        route: byRef,
      };
    }
  }

  // 4b. URL o dominio mencionado en el mensaje
  const domainMatches = text.match(/([a-z0-9-]+\.)+[a-z]{2,}/gi) ?? [];
  for (const rawHost of domainMatches) {
    const h = extractHostname(rawHost);
    const byUrl = activeRoutes.find((r) => r.domainPatterns.some((p) => matchDomainPattern(h, p)));
    if (byUrl) {
      return {
        systemKey: byUrl.systemKey,
        sourceDomain: h,
        confidence: 'domain',
        route: byUrl,
      };
    }
  }

  // 5. Detección por palabras clave de intención (si el usuario cambia explícitamente de tema y no está locked)
  if (normalizedText.length >= 3) {
    let bestRoute: DomainBotRoute | null = null;
    let bestScore = 0;
    for (const route of activeRoutes) {
      let score = 0;
      for (const kw of route.detectionKeywords) {
        const nkw = normalizeText(kw);
        if (!nkw) continue;
        if (normalizedText.includes(nkw)) {
          // Más peso a palabras específicas largas que a siglas cortas
          score += nkw.length >= 6 ? 4 : 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestRoute = route;
      }
    }
    if (bestRoute && bestScore >= 2) {
      return {
        systemKey: bestRoute.systemKey,
        sourceDomain: cleanDomain,
        confidence: 'keyword',
        route: bestRoute,
      };
    }
  }

  // 3. Sistema heredado de conversación previa (ej. envío desde enCatia o mensaje anterior)
  if (params.existingSystem && params.existingSystem !== 'unclassified') {
    return {
      systemKey: params.existingSystem,
      sourceDomain: cleanDomain,
      confidence: 'outbound',
      route: findByKey(params.existingSystem),
    };
  }

  // Fallback: sin clasificar si no hubo ninguna señal
  const defaultRoute = activeRoutes.find((r) => r.isDefault) ?? null;
  return {
    systemKey: 'unclassified',
    sourceDomain: cleanDomain,
    confidence: 'default',
    route: defaultRoute,
  };
}

export async function updateConversationSystemInSupabase(
  sbCfg: SupabaseBridgeConfig,
  params: {
    conversationId: string;
    sourceSystem: string;
    sourceDomain?: string | null;
    sourceConfidence: SystemConfidence;
    systemLocked: boolean;
  }
): Promise<boolean> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return false;
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  try {
    const res = await fetch(
      `${base}/rest/v1/conversations?id=eq.${encodeURIComponent(params.conversationId)}&workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: sbCfg.supabaseSecretKey,
          Authorization: `Bearer ${sbCfg.supabaseSecretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          source_system: params.sourceSystem,
          ...(params.sourceDomain !== undefined ? { source_domain: params.sourceDomain } : {}),
          source_confidence: params.sourceConfidence,
          system_locked: params.systemLocked,
        }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
