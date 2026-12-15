// Fecha y hora: 2026-12-09 13:22:23-04:00
// Motor de ejecución en vivo de Automation Flows (AIPosts) + Políticas de Canal (Worker vs AIPosts vs Ambos)

import { generateChannelAiReply } from './ai-provider-bridge';
import type { SupabaseBridgeConfig } from './supabase-sync';

export type ChannelBotExecutionMode = 'worker_only' | 'aiposts_only' | 'both';
export type SocialChannelType = 'whatsapp' | 'instagram' | 'facebook' | 'web_widget';

export interface ChannelBotPolicyRow {
  channel: SocialChannelType;
  executionMode: ChannelBotExecutionMode;
  workerEnabled: boolean;
  aipostsEnabled: boolean;
  consentGrantedAt?: string;
}

interface RawStoreProduct {
  id?: string;
  sku?: string;
  name?: string;
  description?: string;
  price_usd?: number;
  stock?: number;
  category?: string;
  rating?: number;
}

interface RawFlowNode {
  id: string;
  type: string;
  title?: string;
  body?: string;
  mediaUrl?: string;
  buttons?: Array<{ id?: string; label?: string; actionType?: string }>;
  triggerConfig?: {
    triggerType?: string;
    keywords?: string[];
    matchMode?: 'contains' | 'exact' | 'any';
    postMatchMode?: 'specific_post' | 'caption_match' | 'all_posts';
    targetPostId?: string;
    targetPostExternalId?: string;
    targetPostPlatform?: 'instagram' | 'facebook';
    targetPostLabel?: string;
    postCaptionKeywords?: string[];
    postCaptionMatchLogic?: 'any' | 'all';
    autoPublicCommentReply?: string;
  };
  aiConfig?: {
    useChannelAiConfig?: boolean;
    systemInstruction?: string;
    temperature?: number;
  };
  apiConfig?: {
    dataSourceKind?: 'local_store_products' | 'external_api';
    method?: 'GET' | 'POST';
    url?: string;
    resultVariable?: string;
    maxItems?: number;
  };
  carouselConfig?: {
    sourceType?: 'api_variable' | 'local_catalog';
    variableName?: string;
    maxCards?: number;
    ctaLabel?: string;
  };
  productCardConfig?: {
    sourceMode?: 'specific_product' | 'variable_product';
    productId?: string;
    showStock?: boolean;
    showRating?: boolean;
    buyButtonLabel?: string;
  };
  cartConfig?: {
    askDeliveryType?: boolean;
    requirePaymentProof?: boolean;
  };
  conditionConfig?: {
    variableName?: string;
    operator?: 'equals' | 'contains' | 'not_empty' | 'starts_with';
    value?: string;
  };
  userInputConfig?: {
    variableName?: string;
    validationType?: string;
    promptText?: string;
  };
  gotoBotConfig?: {
    targetBotId?: string;
    targetBotName?: string;
  };
  actionConfig?: {
    actionType?: string;
    tagName?: string;
    variableName?: string;
    variableValue?: string;
  };
  quickReplies?: string[];
}

interface RawFlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
}

interface RawAutomationFlow {
  id: string;
  workspace_id: string;
  name: string;
  status: string;
  channels: string[];
  trigger_type?: string;
  trigger_keywords?: string[];
  graph_json?: {
    nodes?: RawFlowNode[];
    edges?: RawFlowEdge[];
  };
  stats?: {
    runs?: number;
    replies?: number;
    conversionPercent?: number;
  };
  nodes?: RawFlowNode[];
  edges?: RawFlowEdge[];
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function sbHeaders(sbCfg: SupabaseBridgeConfig): HeadersInit {
  return {
    apikey: sbCfg.supabaseSecretKey || sbCfg.supabasePublishableKey || '',
    Authorization: `Bearer ${sbCfg.supabaseSecretKey || sbCfg.supabasePublishableKey || ''}`,
    'Content-Type': 'application/json',
  };
}

function mapModeToPolicy(
  channel: SocialChannelType,
  mode: ChannelBotExecutionMode,
  consentGrantedAt?: string | null
): ChannelBotPolicyRow {
  return {
    channel,
    executionMode: mode,
    workerEnabled: mode === 'worker_only' || mode === 'both',
    aipostsEnabled: mode === 'aiposts_only' || mode === 'both',
    consentGrantedAt: consentGrantedAt ?? undefined,
  };
}

export async function listChannelBotPolicies(
  sbCfg: SupabaseBridgeConfig
): Promise<ChannelBotPolicyRow[]> {
  const defaults: ChannelBotPolicyRow[] = [
    mapModeToPolicy('whatsapp', 'both'),
    mapModeToPolicy('instagram', 'both'),
    mapModeToPolicy('facebook', 'both'),
  ];
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return defaults;

  try {
    const base = sbCfg.supabaseUrl.replace(/\/$/, '');
    const res = await fetch(
      `${base}/rest/v1/connected_channels?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&select=type,bot_execution_mode,bot_consent_updated_at`,
      { headers: sbHeaders(sbCfg) }
    );
    if (!res.ok) return defaults;
    const rows = (await res.json()) as Array<{
      type?: string;
      bot_execution_mode?: ChannelBotExecutionMode;
      bot_consent_updated_at?: string | null;
    }>;

    const byChannel = new Map<SocialChannelType, ChannelBotPolicyRow>();
    for (const d of defaults) byChannel.set(d.channel, d);
    for (const row of rows) {
      const ch = row.type as SocialChannelType | undefined;
      if (!ch) continue;
      const mode: ChannelBotExecutionMode =
        row.bot_execution_mode === 'worker_only' ||
        row.bot_execution_mode === 'aiposts_only' ||
        row.bot_execution_mode === 'both'
          ? row.bot_execution_mode
          : 'both';
      byChannel.set(ch, mapModeToPolicy(ch, mode, row.bot_consent_updated_at));
    }
    return Array.from(byChannel.values());
  } catch {
    return defaults;
  }
}

export async function getChannelBotPolicy(
  sbCfg: SupabaseBridgeConfig,
  channel: SocialChannelType
): Promise<ChannelBotPolicyRow> {
  const all = await listChannelBotPolicies(sbCfg);
  return all.find((p) => p.channel === channel) ?? mapModeToPolicy(channel, 'both');
}

export async function upsertChannelBotPolicy(
  sbCfg: SupabaseBridgeConfig,
  channel: SocialChannelType,
  executionMode: ChannelBotExecutionMode,
  grantedByUser = true
): Promise<ChannelBotPolicyRow> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) {
    throw new Error('Configuración de Supabase incompleta en el worker.');
  }
  if (channel === 'web_widget') {
    return mapModeToPolicy(channel, executionMode, grantedByUser ? new Date().toISOString() : null);
  }
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  const nowIso = new Date().toISOString();
  const h = sbHeaders(sbCfg);

  const checkRes = await fetch(
    `${base}/rest/v1/connected_channels?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&type=eq.${encodeURIComponent(channel)}&select=id`,
    { headers: h }
  );
  if (!checkRes.ok) {
    const errText = await checkRes.text().catch(() => '');
    throw new Error(`No se pudo consultar canal ${channel} (${checkRes.status}): ${errText}`);
  }
  const existing = (await checkRes.json()) as Array<{ id: string }>;

  if (existing.length > 0) {
    const patchRes = await fetch(
      `${base}/rest/v1/connected_channels?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&type=eq.${encodeURIComponent(channel)}`,
      {
        method: 'PATCH',
        headers: { ...h, Prefer: 'return=representation' },
        body: JSON.stringify({
          bot_execution_mode: executionMode,
          bot_automation_enabled: executionMode !== 'worker_only',
          bot_consent_updated_at: grantedByUser ? nowIso : undefined,
          updated_at: nowIso,
        }),
      }
    );
    if (!patchRes.ok) {
      const errText = await patchRes.text().catch(() => '');
      throw new Error(`No se pudo actualizar política de ${channel} (${patchRes.status}): ${errText}`);
    }
  } else {
    const defaultAccountName =
      channel === 'whatsapp' ? 'WhatsApp Bot Worker (Kalixto)' : `${channel.toUpperCase()} Bot`;
    const defaultHandle = channel === 'whatsapp' ? 'kalixto_whatsapp' : `${channel}_bot`;
    const insertRes = await fetch(`${base}/rest/v1/connected_channels`, {
      method: 'POST',
      headers: { ...h, Prefer: 'return=representation' },
      body: JSON.stringify({
        workspace_id: sbCfg.workspaceId,
        type: channel,
        account_name: defaultAccountName,
        handle: defaultHandle,
        status: 'connected',
        bot_execution_mode: executionMode,
        bot_automation_enabled: executionMode !== 'worker_only',
        bot_consent_updated_at: grantedByUser ? nowIso : null,
        updated_at: nowIso,
      }),
    });
    if (!insertRes.ok) {
      const errText = await insertRes.text().catch(() => '');
      throw new Error(`No se pudo crear política de ${channel} (${insertRes.status}): ${errText}`);
    }
  }

  return mapModeToPolicy(channel, executionMode, grantedByUser ? nowIso : null);
}

function doesPostTriggerMatch(
  trigger: NonNullable<RawFlowNode['triggerConfig']>,
  params: {
    postId?: string;
    externalPostId?: string;
    postCaption?: string;
    platform?: 'instagram' | 'facebook';
  }
): boolean {
  if (trigger.targetPostPlatform && params.platform && trigger.targetPostPlatform !== params.platform) {
    return false;
  }

  const mode = trigger.postMatchMode ?? (trigger.targetPostId || trigger.targetPostExternalId ? 'specific_post' : 'all_posts');

  if (mode === 'specific_post') {
    if (!trigger.targetPostId && !trigger.targetPostExternalId && !trigger.targetPostLabel) {
      return true;
    }
    if (
      trigger.targetPostId &&
      ((params.postId && trigger.targetPostId === params.postId) ||
        (params.externalPostId && trigger.targetPostId === params.externalPostId))
    ) {
      return true;
    }
    if (
      trigger.targetPostExternalId &&
      params.externalPostId &&
      trigger.targetPostExternalId === params.externalPostId
    ) {
      return true;
    }
    if (trigger.targetPostLabel && params.postCaption) {
      const cap = normalizeText(params.postCaption);
      const lbl = normalizeText(trigger.targetPostLabel);
      if (lbl && cap.includes(lbl)) return true;
    }
    return false;
  }

  if (mode === 'caption_match') {
    const kws = (trigger.postCaptionKeywords ?? []).map(normalizeText).filter(Boolean);
    if (kws.length === 0) return true;
    const cap = normalizeText(params.postCaption ?? '');
    if (!cap) return false;
    const logic = trigger.postCaptionMatchLogic ?? 'any';
    return logic === 'all' ? kws.every((k) => cap.includes(k)) : kws.some((k) => cap.includes(k));
  }

  return true;
}

function doesTextMatchKeywords(
  incomingText: string,
  keywords: string[] = [],
  matchMode: 'contains' | 'exact' | 'any' = 'contains'
): boolean {
  const cleanKws = keywords.map(normalizeText).filter(Boolean);
  if (cleanKws.length === 0 || matchMode === 'any') return true;
  const hay = normalizeText(incomingText);
  if (matchMode === 'exact') {
    return cleanKws.some((k) => hay === k);
  }
  return cleanKws.some((k) => hay.includes(k));
}

function interpolateBasicVariables(
  text: string,
  contactName: string,
  vars: Record<string, string> = {}
): string {
  const safeName = contactName?.trim() || 'cliente';
  let out = String(text || '')
    .replace(/\{\{\s*cliente\.nombre\s*\}\}/gi, safeName)
    .replace(/\{\{\s*negocio\.nombre\s*\}\}/gi, vars['negocio.nombre'] || 'dPana Soft, C.A.')
    .replace(/\{\{\s*negocio\.horario\s*\}\}/gi, vars['negocio.horario'] || 'Lun-Vie 8:30am - 5:30pm · Soporte IA 24/7')
    .replace(/\{\{\s*sucursal_elegida\s*\}\}/gi, vars['sucursal_elegida'] || 'Sede Caracas — Chacao')
    .replace(/\{\{\s*promo_mes\s*\}\}/gi, vars['promo_mes'] || '1 mes gratis en AIPOS Suite y asesoría sin costo en dpana.com.ve')
    .replace(/\{\{\s*tasa_bcv\s*\}\}/gi, vars['tasa_bcv'] || 'BCV del día')
    .replace(/\{\{\s*horario\s*\}\}/gi, vars['horario'] || 'Lun-Vie 8:30am - 5:30pm · Soporte IA 24/7')
    .replace(/\{\{\s*producto\.valoracion\s*\}\}/gi, vars['producto.valoracion'] || '5.0');

  for (const [k, v] of Object.entries(vars)) {
    if (!k) continue;
    out = out.split(`{{${k}}}`).join(v);
  }
  return out;
}

async function fetchStoreProducts(sbCfg: SupabaseBridgeConfig, limit = 8): Promise<RawStoreProduct[]> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return [];
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  const res = await fetch(
    `${base}/rest/v1/store_products?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&active=eq.true&order=position.asc&limit=${limit}&select=id,sku,name,description,price_usd,stock,category,rating`,
    { headers: sbHeaders(sbCfg) }
  ).catch(() => null);
  if (!res?.ok) return [];
  const rows = (await res.json().catch(() => [])) as RawStoreProduct[];
  return Array.isArray(rows) ? rows : [];
}

async function fetchStoreBranchesSummary(sbCfg: SupabaseBridgeConfig): Promise<string[]> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return [];
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  const res = await fetch(
    `${base}/rest/v1/store_branches?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&active=eq.true&select=name,address,hours&limit=5`,
    { headers: sbHeaders(sbCfg) }
  ).catch(() => null);
  if (!res?.ok) return [];
  const rows = (await res.json().catch(() => [])) as Array<{ name?: string; address?: string; hours?: string }>;
  if (!Array.isArray(rows)) return [];
  return rows.map((b) => `• ${b.name ?? 'Sede'}${b.address ? ` — ${b.address}` : ''}${b.hours ? ` (${b.hours})` : ''}`);
}

async function fetchPaymentMethodsSummary(sbCfg: SupabaseBridgeConfig): Promise<string[]> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return [];
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  const res = await fetch(
    `${base}/rest/v1/store_payment_methods?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&active=eq.true&select=label,instructions&limit=6`,
    { headers: sbHeaders(sbCfg) }
  ).catch(() => null);
  if (!res?.ok) return [];
  const rows = (await res.json().catch(() => [])) as Array<{ label?: string; instructions?: string }>;
  if (!Array.isArray(rows)) return [];
  return rows.map((pm) => `• *${pm.label ?? 'Pago'}:* ${pm.instructions ?? ''}`);
}

function formatProductsCarousel(products: RawStoreProduct[], ctaLabel?: string): string {
  if (!products.length) {
    return 'En este momento estamos actualizando nuestro catálogo. Escríbenos por WhatsApp +58 416-6278467 o visita https://www.dpana.com.ve.';
  }
  const lines = products.slice(0, 6).map((p, idx) => {
    const price = Number(p.price_usd ?? 0).toFixed(2);
    const stars = p.rating ? ` ★${Number(p.rating).toFixed(1)}` : '';
    const desc = p.description ? `\n   ${p.description}` : '';
    return `${idx + 1}. *${p.name ?? 'Producto'}* — $${price} USD${stars}${desc}`;
  });
  const cta = ctaLabel ? `\n\n👉 Indícanos el número o nombre para *${ctaLabel}*.` : '';
  return `🛍️ *Catálogo Oficial dPana Soft:*\n\n${lines.join('\n\n')}${cta}`;
}

function formatSingleProductCard(
  product: RawStoreProduct | undefined,
  cfg?: RawFlowNode['productCardConfig']
): string {
  if (!product) {
    return '🚀 *AIPOS Suite (ERP & POS SENIAT)* — Desde $15/mes (1 mes gratis). Conoce todas nuestras apps en https://www.dpana.com.ve o escríbenos al +58 416-6278467.';
  }
  const price = Number(product.price_usd ?? 0).toFixed(2);
  const metaParts = [
    `💲 *$${price} USD*`,
    cfg?.showStock !== false && typeof product.stock === 'number' ? `📦 Disponible (${product.stock})` : '',
    cfg?.showRating !== false && product.rating ? `★ ${Number(product.rating).toFixed(1)}` : '',
  ].filter(Boolean);
  const cta = cfg?.buyButtonLabel ? `\n\n👉 Responde *"${cfg.buyButtonLabel}"* o escríbenos al +58 416-6278467 para activarlo.` : '';
  return `✨ *${product.name}*\n${metaParts.join(' · ')}\n${product.description ?? ''}${cta}`;
}

export async function evaluateAndRunAutomationFlows(params: {
  sbCfg: SupabaseBridgeConfig;
  channel: 'whatsapp' | 'instagram' | 'facebook' | 'web_widget';
  conversationId: string;
  contactName: string;
  incomingText: string;
  eventKind: 'dm' | 'post_comment';
  postId?: string;
  externalPostId?: string;
  postCaption?: string;
  preferredFlowId?: string | null;
  domainSystemPrompt?: string;
  ragFilterKeywords?: string[];
  sourceSystem?: string;
  fallbackAiposUrl: string;
  fallbackGeminiKey?: string;
}): Promise<{
  matched: boolean;
  flowId?: string;
  flowName?: string;
  autoPublicCommentReply?: string;
  replies: string[];
}> {
  if (!params.sbCfg.supabaseUrl || !params.sbCfg.supabaseSecretKey) {
    return { matched: false, replies: [] };
  }

  const base = params.sbCfg.supabaseUrl.replace(/\/$/, '');
  const res = await fetch(
    `${base}/rest/v1/automation_flows?workspace_id=eq.${encodeURIComponent(params.sbCfg.workspaceId)}&status=eq.active&select=id,workspace_id,name,status,channels,trigger_type,trigger_keywords,graph_json,stats&order=updated_at.desc`,
    { headers: sbHeaders(params.sbCfg) }
  ).catch(() => null);

  if (!res?.ok) return { matched: false, replies: [] };
  const flows = (await res.json().catch(() => [])) as RawAutomationFlow[];

  // Si es comentario de post y no tenemos caption todavía, consultarlo en social_posts
  let resolvedCaption = params.postCaption;
  let resolvedPostId = params.postId;
  if (params.eventKind === 'post_comment' && (!resolvedCaption || !resolvedPostId) && params.externalPostId) {
    const postRes = await fetch(
      `${base}/rest/v1/social_posts?workspace_id=eq.${encodeURIComponent(params.sbCfg.workspaceId)}&external_post_id=eq.${encodeURIComponent(params.externalPostId)}&select=id,caption&limit=1`,
      { headers: sbHeaders(params.sbCfg) }
    ).catch(() => null);
    if (postRes?.ok) {
      const pRows = (await postRes.json().catch(() => [])) as Array<{ id?: string; caption?: string }>;
      if (pRows[0]) {
        resolvedPostId = resolvedPostId ?? pRows[0].id;
        resolvedCaption = resolvedCaption ?? pRows[0].caption;
      }
    }
  }

  const tryExecuteFlow = async (
    flow: RawAutomationFlow,
    allowGeneralOnComment: boolean,
    forcePreferredMatch = false
  ) => {
    if (!forcePreferredMatch && (!Array.isArray(flow.channels) || !flow.channels.includes(params.channel))) {
      return null;
    }
    const nodes = Array.isArray(flow.graph_json?.nodes)
      ? flow.graph_json.nodes
      : Array.isArray(flow.nodes)
        ? flow.nodes
        : [];
    const edges = Array.isArray(flow.graph_json?.edges)
      ? flow.graph_json.edges
      : Array.isArray(flow.edges)
        ? flow.edges
        : [];
    const triggerNode = nodes.find((n) => n.type === 'trigger');
    if (!triggerNode) return null;

    const trig = triggerNode.triggerConfig ?? { triggerType: flow.trigger_type ?? 'keyword_message' };
    const tType = trig.triggerType ?? flow.trigger_type ?? 'keyword_message';
    const isPostTrigger =
      tType === 'post_comment_or_like' ||
      tType === 'post_comment' ||
      tType === 'post_like_reaction' ||
      tType === 'comment_keyword';
    const effectiveKeywords =
      Array.isArray(trig.keywords) && trig.keywords.length > 0
        ? trig.keywords
        : Array.isArray(flow.trigger_keywords)
          ? flow.trigger_keywords
          : [];

    if (!forcePreferredMatch) {
      if (params.eventKind === 'post_comment') {
        if (!isPostTrigger && !allowGeneralOnComment) return null;
        if (isPostTrigger) {
          const postOk = doesPostTriggerMatch(trig, {
            postId: resolvedPostId,
            externalPostId: params.externalPostId,
            postCaption: resolvedCaption,
            platform: params.channel === 'facebook' ? 'facebook' : 'instagram',
          });
          if (!postOk) return null;
        }
        if (!doesTextMatchKeywords(params.incomingText, effectiveKeywords, trig.matchMode ?? 'contains')) {
          return null;
        }
      } else {
        if (isPostTrigger) return null;
        if (!doesTextMatchKeywords(params.incomingText, effectiveKeywords, trig.matchMode ?? 'contains')) {
          return null;
        }
      }
    }

    // Coincidió el trigger -> ejecutar secuencia de nodos (incluye comercio, catálogo, RAG, condiciones y goto_bot)
    const runNodeGraph = async (
      targetFlow: RawAutomationFlow,
      startNode: RawFlowNode,
      depth: number
    ): Promise<string[]> => {
      const fNodes = Array.isArray(targetFlow.graph_json?.nodes)
        ? targetFlow.graph_json!.nodes!
        : Array.isArray(targetFlow.nodes)
          ? targetFlow.nodes
          : [];
      const fEdges = Array.isArray(targetFlow.graph_json?.edges)
        ? targetFlow.graph_json!.edges!
        : Array.isArray(targetFlow.edges)
          ? targetFlow.edges
          : [];

      const outReplies: string[] = [];
      const visited = new Set<string>([startNode.id]);
      const flowVars: Record<string, string> = {
        'negocio.nombre': 'dPana Soft, C.A.',
        sucursal_elegida: params.incomingText.trim() || 'Sede Caracas — Chacao',
      };
      let loadedProducts: RawStoreProduct[] | null = null;
      let nextEdge = fEdges.find((e) => e.source === startNode.id);
      let steps = 0;

      while (nextEdge && steps < 10) {
        steps += 1;
        const node = fNodes.find((n) => n.id === nextEdge?.target);
        if (!node || visited.has(node.id)) break;
        visited.add(node.id);

        let chosenHandle: string | null = null;

        if (node.type === 'ai_reply') {
          const interpolatedInstruction = node.aiConfig?.systemInstruction
            ? interpolateBasicVariables(node.aiConfig.systemInstruction, params.contactName, flowVars)
            : undefined;
          const aiText = await generateChannelAiReply({
            sbCfg: params.sbCfg,
            channel: params.channel,
            conversationId: params.conversationId,
            incomingText: params.incomingText,
            fallbackAiposUrl: params.fallbackAiposUrl,
            fallbackGeminiKey: params.fallbackGeminiKey,
            nodeSystemInstruction: interpolatedInstruction,
            domainSystemPrompt: params.domainSystemPrompt,
            ragFilterKeywords: params.ragFilterKeywords,
            sourceSystem: params.sourceSystem,
            useChannelConfig: node.aiConfig?.useChannelAiConfig !== false,
            ignoreAutoReplyFlag: true,
            temperatureOverride: node.aiConfig?.temperature,
          });
          if (aiText) {
            outReplies.push(aiText);
          } else if (node.body?.trim()) {
            outReplies.push(interpolateBasicVariables(node.body, params.contactName, flowVars));
          }
        } else if (node.type === 'api_request') {
          const maxItems = node.apiConfig?.maxItems ?? 6;
          if (node.apiConfig?.dataSourceKind === 'external_api' && node.apiConfig.url?.startsWith('http')) {
            try {
              const apiRes = await fetch(node.apiConfig.url, { method: node.apiConfig.method || 'GET' });
              if (apiRes.ok) {
                const payload = (await apiRes.json().catch(() => null)) as unknown;
                const arr = Array.isArray(payload)
                  ? payload
                  : Array.isArray((payload as { data?: unknown[] })?.data)
                    ? (payload as { data: unknown[] }).data
                    : Array.isArray((payload as { items?: unknown[] })?.items)
                      ? (payload as { items: unknown[] }).items
                      : [];
                loadedProducts = (arr as Array<Record<string, unknown>>).slice(0, maxItems).map((it) => ({
                  name: String(it.name ?? it.title ?? 'Producto'),
                  price_usd: Number(it.priceUsd ?? it.price_usd ?? it.price ?? 0),
                  description: String(it.description ?? it.tagline ?? ''),
                  rating: typeof it.rating === 'number' ? it.rating : 4.9,
                }));
              }
            } catch {
              // Fallback a catálogo local
            }
          }
          if (!loadedProducts || loadedProducts.length === 0) {
            loadedProducts = await fetchStoreProducts(params.sbCfg, maxItems);
          }
          const varName = node.apiConfig?.resultVariable || 'api_productos';
          flowVars[varName] = `${loadedProducts.length} productos`;
        } else if (node.type === 'carousel') {
          const maxCards = node.carouselConfig?.maxCards ?? 6;
          if (!loadedProducts) {
            loadedProducts = await fetchStoreProducts(params.sbCfg, maxCards);
          }
          outReplies.push(formatProductsCarousel(loadedProducts.slice(0, maxCards), node.carouselConfig?.ctaLabel));
        } else if (node.type === 'product_card') {
          if (!loadedProducts) {
            loadedProducts = await fetchStoreProducts(params.sbCfg, 10);
          }
          const pid = node.productCardConfig?.productId;
          const match = pid
            ? loadedProducts.find((p) => p.id === pid || p.sku === pid) ?? loadedProducts[0]
            : loadedProducts[0];
          if (match?.rating) flowVars['producto.valoracion'] = Number(match.rating).toFixed(1);
          outReplies.push(formatSingleProductCard(match, node.productCardConfig));
        } else if (node.type === 'cart_checkout') {
          const [pms, branches] = await Promise.all([
            fetchPaymentMethodsSummary(params.sbCfg),
            fetchStoreBranchesSummary(params.sbCfg),
          ]);
          const pmBlock = pms.length > 0 ? pms.join('\n') : '• Pago Móvil R4 / Transferencia / Zelle (solicitar datos al asesor)';
          const brBlock = branches.length > 0 ? `\n\n📍 *Sedes disponibles:*\n${branches.join('\n')}` : '';
          outReplies.push(
            `🛒 *Resumen de Compra y Pago:*\n\nMétodos disponibles:\n${pmBlock}${brBlock}\n\nIndícanos el producto que deseas activar y tu método de pago preferido para generar tu orden.`
          );
        } else if (node.type === 'condition') {
          const cond = node.conditionConfig;
          const rawVal = cond?.variableName
            ? flowVars[cond.variableName] ?? params.incomingText
            : params.incomingText;
          const hay = normalizeText(rawVal);
          const target = normalizeText(cond?.value ?? '');
          let matched = false;
          if (cond?.operator === 'not_empty') matched = hay.length > 0;
          else if (cond?.operator === 'equals') matched = hay === target;
          else if (cond?.operator === 'starts_with') matched = hay.startsWith(target);
          else matched = target ? hay.includes(target) : hay.length > 0;
          chosenHandle = matched ? 'true' : 'false';
        } else if (node.type === 'goto_bot' && depth < 2) {
          const targetId = node.gotoBotConfig?.targetBotId;
          const targetName = node.gotoBotConfig?.targetBotName;
          const linked = flows.find(
            (f) =>
              f.id !== targetFlow.id &&
              ((targetId && f.id === targetId) ||
                (targetName && normalizeText(f.name) === normalizeText(targetName)))
          );
          if (linked) {
            const lNodes = Array.isArray(linked.graph_json?.nodes)
              ? linked.graph_json!.nodes!
              : Array.isArray(linked.nodes)
                ? linked.nodes
                : [];
            const lTrig = lNodes.find((n) => n.type === 'trigger');
            if (lTrig) {
              const subReplies = await runNodeGraph(linked, lTrig, depth + 1);
              outReplies.push(...subReplies);
            }
          }
        } else if (node.type === 'action') {
          if (node.actionConfig?.variableName && node.actionConfig?.variableValue) {
            flowVars[node.actionConfig.variableName] = node.actionConfig.variableValue;
          }
        } else if (node.type === 'user_input') {
          if (node.userInputConfig?.variableName) {
            flowVars[node.userInputConfig.variableName] = params.incomingText.trim();
          }
          if (node.userInputConfig?.validationType === 'branch_selector') {
            const branches = await fetchStoreBranchesSummary(params.sbCfg);
            if (branches.length > 0) {
              outReplies.push(`📍 *Nuestras Sedes y Atención:*\n${branches.join('\n')}`);
            } else if (node.body?.trim()) {
              outReplies.push(interpolateBasicVariables(node.body, params.contactName, flowVars));
            }
          } else if (node.body?.trim()) {
            outReplies.push(interpolateBasicVariables(node.body, params.contactName, flowVars));
          }
        } else if (node.type === 'message' || node.type === 'assign_agent') {
          if (node.body?.trim()) {
            let msgText = interpolateBasicVariables(node.body, params.contactName, flowVars);
            if (Array.isArray(node.buttons) && node.buttons.length > 0) {
              const opts = node.buttons.map((b) => `• ${b.label}`).filter(Boolean).join('\n');
              if (opts) msgText += `\n\n${opts}`;
            }
            outReplies.push(msgText);
          }
        }

        nextEdge = chosenHandle
          ? fEdges.find((e) => e.source === node.id && e.sourceHandle === chosenHandle) ??
            fEdges.find((e) => e.source === node.id)
          : fEdges.find((e) => e.source === node.id);
      }

      return outReplies;
    };

    const replies = await runNodeGraph(flow, triggerNode, 0);

    if (replies.length > 0 || trig.autoPublicCommentReply?.trim()) {
      const nextStats = {
        runs: (flow.stats?.runs ?? 0) + 1,
        replies: (flow.stats?.replies ?? 0) + replies.length + (trig.autoPublicCommentReply?.trim() ? 1 : 0),
        conversionPercent: flow.stats?.conversionPercent ?? 0,
      };
      await fetch(`${base}/rest/v1/automation_flows?id=eq.${encodeURIComponent(flow.id)}`, {
        method: 'PATCH',
        headers: sbHeaders(params.sbCfg),
        body: JSON.stringify({ stats: nextStats, updated_at: new Date().toISOString() }),
      }).catch(() => null);

      return {
        matched: true,
        flowId: flow.id,
        flowName: flow.name,
        autoPublicCommentReply: trig.autoPublicCommentReply?.trim()
          ? interpolateBasicVariables(trig.autoPublicCommentReply.trim(), params.contactName)
          : undefined,
        replies,
      };
    }
    return null;
  };

  // Si hay un bot preferido resuelto por dominio/sistema, ejecutarlo primero sin depender de palabras clave
  if (params.preferredFlowId && params.eventKind === 'dm') {
    const preferred = flows.find((f) => f.id === params.preferredFlowId);
    if (preferred) {
      const out = await tryExecuteFlow(preferred, false, true);
      if (out) return out;
    }
  }

  for (const flow of flows) {
    const out = await tryExecuteFlow(flow, false);
    if (out) return out;
  }
  if (params.eventKind === 'post_comment') {
    for (const flow of flows) {
      const out = await tryExecuteFlow(flow, true);
      if (out) return out;
    }
  }

  return { matched: false, replies: [] };
}
