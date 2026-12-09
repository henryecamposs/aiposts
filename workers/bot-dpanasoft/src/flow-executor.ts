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

interface RawFlowNode {
  id: string;
  type: string;
  title?: string;
  body?: string;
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
    if (trigger.targetPostId && params.postId && trigger.targetPostId === params.postId) return true;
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

function interpolateBasicVariables(text: string, contactName: string): string {
  return text
    .replace(/\{\{\s*cliente\.nombre\s*\}\}/gi, contactName || 'cliente')
    .replace(/\{\{\s*negocio\.nombre\s*\}\}/gi, 'dPana Soft, C.A.');
}

export async function evaluateAndRunAutomationFlows(params: {
  sbCfg: SupabaseBridgeConfig;
  channel: 'whatsapp' | 'instagram' | 'facebook';
  conversationId: string;
  contactName: string;
  incomingText: string;
  eventKind: 'dm' | 'post_comment';
  postId?: string;
  externalPostId?: string;
  postCaption?: string;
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

  const tryExecuteFlow = async (flow: RawAutomationFlow, allowGeneralOnComment: boolean) => {
    if (!Array.isArray(flow.channels) || !flow.channels.includes(params.channel)) return null;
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

    // Coincidió el trigger -> ejecutar secuencia de nodos
    const replies: string[] = [];
    const visited = new Set<string>([triggerNode.id]);
    let nextEdge = edges.find((e) => e.source === triggerNode.id);
    let steps = 0;

    while (nextEdge && steps < 8) {
      steps += 1;
      const node = nodes.find((n) => n.id === nextEdge?.target);
      if (!node || visited.has(node.id)) break;
      visited.add(node.id);

      if (node.type === 'ai_reply') {
        const interpolatedInstruction = node.aiConfig?.systemInstruction
          ? interpolateBasicVariables(node.aiConfig.systemInstruction, params.contactName)
          : undefined;
        const aiText = await generateChannelAiReply({
          sbCfg: params.sbCfg,
          channel: params.channel,
          conversationId: params.conversationId,
          incomingText: params.incomingText,
          fallbackAiposUrl: params.fallbackAiposUrl,
          fallbackGeminiKey: params.fallbackGeminiKey,
          nodeSystemInstruction: interpolatedInstruction,
          useChannelConfig: node.aiConfig?.useChannelAiConfig !== false,
          ignoreAutoReplyFlag: true,
          temperatureOverride: node.aiConfig?.temperature,
        });
        if (aiText) {
          replies.push(aiText);
        } else if (node.body?.trim()) {
          replies.push(interpolateBasicVariables(node.body, params.contactName));
        }
      } else if (node.type === 'message' || node.type === 'user_input' || node.type === 'assign_agent') {
        if (node.body?.trim()) {
          replies.push(interpolateBasicVariables(node.body, params.contactName));
        }
      }

      nextEdge = edges.find((e) => e.source === node.id);
    }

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
