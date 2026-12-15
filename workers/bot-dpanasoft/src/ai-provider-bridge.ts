// Fecha y hora: 2026-12-08 21:09:02-04:00
// Motor IA Dual por Tenant (aipos-api | Gemini API Key | ChatGPT OpenAI API Key) + System Prompts por Canal

import type { SupabaseBridgeConfig } from './supabase-sync';

export type AiProviderMode = 'aipos_api' | 'gemini' | 'openai';

export interface WorkspaceAiSettingsRow {
  workspace_id: string;
  provider_mode: AiProviderMode;
  auto_reply_enabled: boolean;
  model_name: string;
  encrypted_api_key?: string | null;
  business_template: string;
  generic_system_prompt: string;
  channel_prompts?: Record<string, string>;
}

const DEFAULT_GENERIC_PROMPT =
  'Eres el asistente oficial de atención al cliente de nuestro negocio. Responde siempre con amabilidad, precisión y claridad en un máximo de 120 palabras.';

export async function fetchWorkspaceAiSettings(
  sbCfg: SupabaseBridgeConfig
): Promise<WorkspaceAiSettingsRow> {
  const fallback: WorkspaceAiSettingsRow = {
    workspace_id: sbCfg.workspaceId,
    provider_mode: 'aipos_api',
    auto_reply_enabled: true,
    model_name: 'aipos-text',
    encrypted_api_key: null,
    business_template: 'generic',
    generic_system_prompt: DEFAULT_GENERIC_PROMPT,
    channel_prompts: {},
  };
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return fallback;

  try {
    const base = sbCfg.supabaseUrl.replace(/\/$/, '');
    const res = await fetch(
      `${base}/rest/v1/workspace_ai_settings?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&select=*`,
      {
        headers: {
          apikey: sbCfg.supabaseSecretKey,
          'Content-Type': 'application/json',
        },
      }
    );
    if (!res.ok) return fallback;
    const rows = (await res.json()) as WorkspaceAiSettingsRow[];
    return rows[0] ?? fallback;
  } catch {
    return fallback;
  }
}

export function maskWorkspaceAiSettings(row: WorkspaceAiSettingsRow) {
  const key = row.encrypted_api_key ?? '';
  return {
    workspaceId: row.workspace_id,
    providerMode: row.provider_mode,
    autoReplyEnabled: Boolean(row.auto_reply_enabled),
    modelName: row.model_name || 'aipos-text',
    hasCustomApiKey: key.length > 0,
    maskedApiKey: key.length >= 4 ? `••••${key.slice(-4)}` : undefined,
    businessTemplate: row.business_template || 'generic',
    genericSystemPrompt: row.generic_system_prompt || DEFAULT_GENERIC_PROMPT,
    channelPrompts: row.channel_prompts ?? {},
    updatedAtIso: new Date().toISOString(),
  };
}

export async function upsertWorkspaceAiSettings(
  sbCfg: SupabaseBridgeConfig,
  userId: string,
  payload: {
    workspaceId: string;
    providerMode: AiProviderMode;
    autoReplyEnabled: boolean;
    modelName: string;
    apiKey?: string;
    clearApiKey?: boolean;
    businessTemplate: string;
    genericSystemPrompt: string;
    channelPrompts: Record<string, string>;
  }
) {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) {
    throw new Error('Supabase no está configurado en el Worker.');
  }
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  const h = {
    apikey: sbCfg.supabaseSecretKey,
    'Content-Type': 'application/json',
  };

  // Verificar rol owner/admin sobre el workspace
  const memRes = await fetch(
    `${base}/rest/v1/workspace_members?workspace_id=eq.${encodeURIComponent(payload.workspaceId)}&user_id=eq.${encodeURIComponent(userId)}&select=role`,
    { headers: h }
  );
  const members = (await memRes.json().catch(() => [])) as Array<{ role?: string }>;
  const role = members[0]?.role ?? '';
  if (role !== 'owner' && role !== 'admin') {
    throw new Error('Solo propietarios o administradores pueden guardar ajustes de IA.');
  }

  const existing = await fetchWorkspaceAiSettings({ ...sbCfg, workspaceId: payload.workspaceId });
  const nextApiKey = payload.clearApiKey
    ? null
    : payload.apiKey?.trim()
      ? payload.apiKey.trim()
      : (existing.encrypted_api_key ?? null);

  const upsertBody = {
    workspace_id: payload.workspaceId,
    provider_mode: payload.providerMode,
    auto_reply_enabled: payload.autoReplyEnabled,
    model_name:
      payload.modelName.trim() ||
      (payload.providerMode === 'gemini'
        ? 'gemini-2.5-flash'
        : payload.providerMode === 'openai'
          ? 'gpt-4o-mini'
          : 'aipos-text'),
    encrypted_api_key: nextApiKey,
    business_template: payload.businessTemplate || 'generic',
    generic_system_prompt: payload.genericSystemPrompt.trim() || DEFAULT_GENERIC_PROMPT,
    channel_prompts: payload.channelPrompts ?? {},
    updated_at: new Date().toISOString(),
  };

  const res = await fetch(`${base}/rest/v1/workspace_ai_settings?on_conflict=workspace_id`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify(upsertBody),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`No se pudo guardar configuración IA (${res.status}): ${errText}`);
  }
  const rows = (await res.json()) as WorkspaceAiSettingsRow[];
  return maskWorkspaceAiSettings(rows[0] ?? (upsertBody as WorkspaceAiSettingsRow));
}

function normalizeRagText(input: string): string {
  return String(input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export async function fetchWorkspaceRagContext(
  sbCfg: SupabaseBridgeConfig,
  queryText: string,
  preferredKeywords?: string[]
): Promise<string> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return '';
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  try {
    const res = await fetch(
      `${base}/rest/v1/rag_documents?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&is_active=eq.true&select=title,category,keywords,content&limit=30`,
      {
        headers: {
          apikey: sbCfg.supabaseSecretKey,
          Authorization: `Bearer ${sbCfg.supabaseSecretKey}`,
        },
      }
    );
    if (!res.ok) return '';
    const docs = (await res.json().catch(() => [])) as Array<{
      title?: string;
      category?: string;
      keywords?: string[];
      content?: string;
    }>;
    if (!Array.isArray(docs) || docs.length === 0) return '';

    const qTokens = normalizeRagText(queryText)
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 2);
    const domainTokens = (preferredKeywords ?? [])
      .map((k) => normalizeRagText(k))
      .filter((k) => k.length >= 2);

    const scored = docs.map((d, idx) => {
      const hay = normalizeRagText(`${d.title ?? ''} ${(d.keywords ?? []).join(' ')} ${d.content ?? ''}`);
      let score = 0;
      for (const tok of qTokens) {
        if ((d.keywords ?? []).some((k) => normalizeRagText(k).includes(tok))) score += 4;
        if (normalizeRagText(d.title ?? '').includes(tok)) score += 3;
        if (hay.includes(tok)) score += 1;
      }
      for (const dtok of domainTokens) {
        if ((d.keywords ?? []).some((k) => normalizeRagText(k).includes(dtok))) score += 6;
        if (normalizeRagText(d.title ?? '').includes(dtok)) score += 5;
        if (hay.includes(dtok)) score += 2;
      }
      if (d.category === 'company' || d.category === 'apps') score += 0.5;
      return { doc: d, score, idx };
    });

    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    const selected: string[] = [];
    let totalLen = 0;
    for (const item of scored) {
      const block = `- [${item.doc.title ?? 'Info'}]: ${String(item.doc.content ?? '').trim()}`;
      if (totalLen + block.length > 3200 && selected.length >= 2) break;
      selected.push(block);
      totalLen += block.length;
    }
    return selected.join('\n');
  } catch {
    return '';
  }
}

export async function fetchWorkspaceCatalogSummary(
  sbCfg: SupabaseBridgeConfig
): Promise<string> {
  if (!sbCfg.supabaseUrl || !sbCfg.supabaseSecretKey) return '';
  const base = sbCfg.supabaseUrl.replace(/\/$/, '');
  try {
    const res = await fetch(
      `${base}/rest/v1/store_products?workspace_id=eq.${encodeURIComponent(sbCfg.workspaceId)}&active=eq.true&order=position.asc&limit=8&select=name,price_usd,stock,category,description`,
      {
        headers: {
          apikey: sbCfg.supabaseSecretKey,
          Authorization: `Bearer ${sbCfg.supabaseSecretKey}`,
        },
      }
    );
    if (!res.ok) return '';
    const items = (await res.json().catch(() => [])) as Array<{
      name?: string;
      price_usd?: number;
      stock?: number;
      category?: string;
      description?: string;
    }>;
    if (!Array.isArray(items) || items.length === 0) return '';
    return items
      .map(
        (p) =>
          `- ${p.name} ($${Number(p.price_usd ?? 0).toFixed(2)} USD | ${p.category ?? 'General'} | Stock: ${p.stock ?? 0}): ${p.description ?? ''}`
      )
      .join('\n');
  } catch {
    return '';
  }
}

export async function generateChannelAiReply(params: {
  sbCfg: SupabaseBridgeConfig;
  channel: 'whatsapp' | 'instagram' | 'facebook' | 'web_widget';
  conversationId: string;
  incomingText: string;
  fallbackAiposUrl: string;
  fallbackGeminiKey?: string;
  nodeSystemInstruction?: string;
  domainSystemPrompt?: string;
  ragFilterKeywords?: string[];
  sourceSystem?: string;
  useChannelConfig?: boolean;
  ignoreAutoReplyFlag?: boolean;
  temperatureOverride?: number;
}): Promise<string | null> {
  const settings = await fetchWorkspaceAiSettings(params.sbCfg);
  if (!params.ignoreAutoReplyFlag && !settings.auto_reply_enabled) return null;

  const [ragContext, catalogSummary] = await Promise.all([
    fetchWorkspaceRagContext(params.sbCfg, params.incomingText, params.ragFilterKeywords),
    fetchWorkspaceCatalogSummary(params.sbCfg),
  ]);

  const channelPrompt = settings.channel_prompts?.[params.channel]?.trim();
  const baseChannelPrompt = channelPrompt || settings.generic_system_prompt || DEFAULT_GENERIC_PROMPT;
  const domainPrompt = params.domainSystemPrompt?.trim() || '';
  const nodePrompt = params.nodeSystemInstruction?.trim() || '';
  const basePrompt = domainPrompt
    ? `${domainPrompt}${nodePrompt && !nodePrompt.includes('Eres el asesor oficial de {{negocio.nombre}}') ? `\n\nInstrucciones adicionales del flujo:\n${nodePrompt}` : ''}`
    : params.useChannelConfig === false && nodePrompt
      ? nodePrompt
      : nodePrompt && !nodePrompt.includes('Eres el asesor oficial de {{negocio.nombre}}')
        ? `${baseChannelPrompt}\n\nInstrucciones adicionales del flujo:\n${nodePrompt}`
        : baseChannelPrompt;

  const knowledgeBlocks = [
    ragContext ? `\n\n[BASE DE CONOCIMIENTO RAG DE LA EMPRESA]:\n${ragContext}` : '',
    catalogSummary ? `\n\n[CATÁLOGO OFICIAL DE PRODUCTOS Y PRECIOS]:\n${catalogSummary}` : '',
    ragContext || catalogSummary
      ? '\n\nREGLA ESTRICTA: Responde usando EXCLUSIVAMENTE la Base de Conocimiento RAG y el Catálogo Oficial indicados arriba. No inventes marcas ni productos genéricos externos. Sé claro, cordial y conciso (máximo 130 palabras).'
      : '',
  ].join('');

  const systemPrompt = `${basePrompt}${knowledgeBlocks}`;
  const temp = typeof params.temperatureOverride === 'number' ? params.temperatureOverride : 0.4;

  // Cargar últimos 8 mensajes del hilo en Supabase para contexto
  let history: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  if (params.sbCfg.supabaseUrl && params.sbCfg.supabaseSecretKey) {
    const base = params.sbCfg.supabaseUrl.replace(/\/$/, '');
    const histRes = await fetch(
      `${base}/rest/v1/messages?conversation_id=eq.${encodeURIComponent(params.conversationId)}&select=sender_type,text&order=sent_at.desc&limit=8`,
      { headers: { apikey: params.sbCfg.supabaseSecretKey } }
    ).catch(() => null);
    if (histRes?.ok) {
      const rows = (await histRes.json().catch(() => [])) as Array<{
        sender_type?: string;
        text?: string;
      }>;
      history = rows
        .reverse()
        .filter((r) => Boolean(r.text?.trim()))
        .map((r) => ({
          role: r.sender_type === 'contact' ? 'user' : 'assistant',
          content: String(r.text),
        }));
    }
  }

  const mode = settings.provider_mode;
  const customKey = settings.encrypted_api_key?.trim() || '';

  if (mode === 'openai' && customKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${customKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: settings.model_name || 'gpt-4o-mini',
          temperature: temp,
          max_tokens: 350,
          messages: [
            { role: 'system', content: systemPrompt },
            ...history.slice(-6),
            { role: 'user', content: params.incomingText },
          ],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const out = json.choices?.[0]?.message?.content?.trim();
        if (out) return out;
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'openai_custom_error', error: String(err) }));
    }
  }

  if (mode === 'gemini' && (customKey || params.fallbackGeminiKey)) {
    const geminiKey = customKey || params.fallbackGeminiKey || '';
    const model = settings.model_name?.startsWith('gemini') ? settings.model_name : 'gemini-2.5-flash';
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [
              ...history.slice(-6).map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
              })),
              { role: 'user', parts: [{ text: params.incomingText }] },
            ],
            generationConfig: { temperature: temp, maxOutputTokens: 350 },
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const out = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (out) return out;
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'gemini_custom_error', error: String(err) }));
    }
  }

  // Fallback o modo aipos_api por defecto
  try {
    const res = await fetch(params.fallbackAiposUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'text',
        model: 'aipos-text',
        temperature: temp,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.slice(-6),
          { role: 'user', content: params.incomingText },
        ],
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        content?: string;
        answer?: string;
      };
      const out =
        json.choices?.[0]?.message?.content?.trim() ||
        json.content?.trim() ||
        json.answer?.trim();
      if (out) return out;
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'aipos_api_channel_error', error: String(err) }));
  }

  return null;
}
