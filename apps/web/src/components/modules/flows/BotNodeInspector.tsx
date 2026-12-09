// Fecha y hora: 2026-11-29 07:41:30-04:00
// Panel Inspector Reutilizable para editar cualquier Nodo del Bot, sus variables {{...}}, API Array tipado, IA con memoria y conexiones

import React, { useState } from 'react';
import {
  Trash2,
  Copy,
  Plus,
  ArrowUp,
  ArrowDown,
  Braces,
  AlertTriangle,
  Sparkles,
  Database,
  ShoppingBag,
  GitFork,
} from 'lucide-react';
import {
  SYSTEM_VARIABLE_CATALOG,
  TRIGGER_CATALOG,
  type AgentMember,
  type ApiOutputFieldMapping,
  type ApiOutputFieldType,
  type AutomationFlow,
  type BotTriggerType,
  type BotVariable,
  type ContactCrmCategory,
  type FlowNode,
  type PostMatchMode,
  type StoreBranch,
  type StoreProduct,
} from '@aiposts/core';
import { useSocialPostsQuery, useWorkspaceAiConfigQuery } from '@/hooks/queries/useAppQueries';
import { Badge, Button, ChannelBadge, Input, Textarea } from '@/components/ui/Primitives';
import { NODE_BADGE_LABEL } from './BotNodeCard';

interface BotNodeInspectorProps {
  node: FlowNode;
  allFlows: AutomationFlow[];
  products: StoreProduct[];
  branches: StoreBranch[];
  variables: BotVariable[];
  agents: AgentMember[];
  onChangeNode: (updated: FlowNode) => void;
  onDeleteNode: (nodeId: string) => void;
  onDuplicateNode: (node: FlowNode) => void;
}

export const BotNodeInspector: React.FC<BotNodeInspectorProps> = ({
  node,
  allFlows,
  products,
  branches,
  variables,
  agents,
  onChangeNode,
  onDeleteNode,
  onDuplicateNode,
}) => {
  const [varPickerOpen, setVarPickerOpen] = useState(false);
  const [postPlatformFilter, setPostPlatformFilter] = useState<'all' | 'instagram' | 'facebook'>('all');
  const { data: socialPosts = [] } = useSocialPostsQuery('all');
  const { data: workspaceAiConfig } = useWorkspaceAiConfigQuery();
  const isTrigger = node.type === 'trigger';

  const insertVariableIntoBody = (token: string) => {
    onChangeNode({
      ...node,
      body: `${node.body}${node.body.endsWith(' ') || !node.body ? '' : ' '}${token}`,
    });
    setVarPickerOpen(false);
  };

  const currentTriggerMeta = TRIGGER_CATALOG.find(
    (t) => t.type === (node.triggerConfig?.triggerType ?? 'keyword_message')
  );

  const mappings: ApiOutputFieldMapping[] = node.apiConfig?.outputItemMapping ?? [
    { id: 'm1', order: 1, jsonPath: 'imageUrl', label: 'Imagen del producto', fieldType: 'image' },
    { id: 'm2', order: 2, jsonPath: 'name', label: 'Nombre / Texto', fieldType: 'text' },
    { id: 'm3', order: 3, jsonPath: 'priceUsd', label: 'Precio USD', fieldType: 'number' },
    { id: 'm4', order: 4, jsonPath: 'rating', label: 'Valoración ★', fieldType: 'rating' },
  ];

  const updateMappings = (next: ApiOutputFieldMapping[]) => {
    const normalized = next.map((m, i) => ({ ...m, order: i + 1 }));
    onChangeNode({
      ...node,
      apiConfig: {
        dataSourceKind: node.apiConfig?.dataSourceKind ?? 'local_store_products',
        method: node.apiConfig?.method ?? 'GET',
        url: node.apiConfig?.url ?? 'https://aiposts-api.dpana.com.ve/api/demo/products',
        headers: node.apiConfig?.headers ?? [],
        responsePath: node.apiConfig?.responsePath ?? 'items',
        saveToVariable: node.apiConfig?.saveToVariable ?? 'api_productos',
        ...node.apiConfig,
        outputItemMapping: normalized,
      },
    });
  };

  const moveMapping = (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= mappings.length) return;
    const copy = [...mappings];
    const tmp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = tmp;
    updateMappings(copy);
  };

  return (
    <div className="space-y-3.5 text-xs">
      {/* Cabecera del Inspector */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
        <div>
          <Badge tone={isTrigger ? 'lila' : 'lime'}>{NODE_BADGE_LABEL[node.type]}</Badge>
          <div className="text-sm font-bold font-display mt-1">{node.title}</div>
        </div>
        <div className="flex items-center gap-1">
          {!isTrigger && (
            <>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => onDuplicateNode(node)}
                title="Duplicar nodo"
              >
                <Copy className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="danger"
                size="icon"
                className="h-8 w-8"
                onClick={() => onDeleteNode(node.id)}
                title="Eliminar nodo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Campos básicos comunes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block font-semibold mb-1">Título del nodo</label>
          <Input
            value={node.title}
            onChange={(e) => onChangeNode({ ...node, title: e.target.value })}
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Subtítulo / Nota</label>
          <Input
            value={node.subtitle}
            onChange={(e) => onChangeNode({ ...node, subtitle: e.target.value })}
          />
        </div>
      </div>

      {/* Selector de Variables {{...}} + Mensaje Principal */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="font-semibold">
            {isTrigger ? 'Resumen del disparador' : 'Texto / Respuesta del nodo'}
          </label>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setVarPickerOpen((v) => !v)}
            className="h-7 px-2 text-[11px]"
          >
            <Braces className="w-3 h-3" />
            <span>Insertar variable {'{{...}}'}</span>
          </Button>
        </div>

        {varPickerOpen && (
          <div className="mb-2 p-2.5 rounded-xl bg-background border border-primary/40 max-h-52 overflow-y-auto space-y-2">
            <div className="text-[11px] font-bold text-primary">
              Toca una variable para insertarla (incluye producto, sucursal, catálogo y cliente):
            </div>
            {(['Producto', 'Sucursales y Negocio', 'Catálogo y Listas', 'Cliente y Carrito'] as const).map(
              (group) => (
                <div key={group}>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase mb-1">
                    {group}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {SYSTEM_VARIABLE_CATALOG.filter((v) => v.category === group).map((v) => (
                      <button
                        key={v.token}
                        type="button"
                        onClick={() => insertVariableIntoBody(v.token)}
                        className="px-2 py-1 rounded-lg bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground text-[11px] font-mono transition cursor-pointer"
                        title={`${v.label} (Ej: ${v.example})`}
                      >
                        {v.token}
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}
            {variables.length > 0 && (
              <div>
                <div className="text-[10px] font-bold text-muted-foreground uppercase mb-1">
                  Variables Pre-guardadas del Negocio
                </div>
                <div className="flex flex-wrap gap-1">
                  {variables.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => insertVariableIntoBody(`{{${v.key}}}`)}
                      className="px-2 py-1 rounded-lg bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground text-[11px] font-mono transition cursor-pointer"
                    >
                      {`{{${v.key}}}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <Textarea
          rows={3}
          value={node.body}
          onChange={(e) => onChangeNode({ ...node, body: e.target.value })}
        />
      </div>

      {/* ================= 1. CONFIGURACIÓN DE TRIGGER (INICIO DEL BOT) ================= */}
      {isTrigger && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-3">
          <div className="font-bold text-primary flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Disparador de Inicio del Bot (Organizado por Categoría)</span>
          </div>

          <div>
            <label className="block font-semibold mb-1">¿Cuándo se activa este Bot?</label>
            <select
              value={node.triggerConfig?.triggerType ?? 'keyword_message'}
              onChange={(e) => {
                const nextType = e.target.value as BotTriggerType;
                const found = TRIGGER_CATALOG.find((t) => t.type === nextType);
                onChangeNode({
                  ...node,
                  title: found?.label ?? node.title,
                  triggerConfig: {
                    triggerType: nextType,
                    keywords: node.triggerConfig?.keywords ?? ['precio', 'info'],
                    matchMode: node.triggerConfig?.matchMode ?? 'contains',
                    targetPostId: node.triggerConfig?.targetPostId,
                    targetPostLabel: node.triggerConfig?.targetPostLabel,
                    autoPublicCommentReply: node.triggerConfig?.autoPublicCommentReply,
                  },
                });
              }}
              className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold text-foreground"
            >
              {(
                [
                  'Publicaciones e Interacciones',
                  'WhatsApp Especializado',
                  'Mensajes y Audiencia',
                  'Comercio y Sistemas',
                ] as const
              ).map((grp) => (
                <optgroup key={grp} label={grp}>
                  {TRIGGER_CATALOG.filter((t) => t.group === grp).map((t) => (
                    <option key={t.type} value={t.type}>
                      {t.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {currentTriggerMeta && (
              <p className="text-[11px] text-muted-foreground mt-1">{currentTriggerMeta.description}</p>
            )}
          </div>

          {currentTriggerMeta?.igComplianceNote && (
            <div className="p-2.5 rounded-xl bg-secondary border border-primary/30 flex items-start gap-2 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>{currentTriggerMeta.igComplianceNote}</span>
            </div>
          )}

          {(node.triggerConfig?.triggerType === 'post_comment_or_like' ||
            node.triggerConfig?.triggerType === 'post_comment' ||
            node.triggerConfig?.triggerType === 'post_like_reaction') && (() => {
            const postMatchMode: PostMatchMode =
              node.triggerConfig?.postMatchMode ??
              (node.triggerConfig?.targetPostId || node.triggerConfig?.targetPostExternalId
                ? 'specific_post'
                : node.triggerConfig?.postCaptionKeywords?.length
                  ? 'caption_match'
                  : 'all_posts');
            const captionKeywords = node.triggerConfig?.postCaptionKeywords ?? [];
            const captionLogic = node.triggerConfig?.postCaptionMatchLogic ?? 'any';
            const filteredPosts = socialPosts.filter(
              (p) => postPlatformFilter === 'all' || p.platform === postPlatformFilter
            );
            const matchingPostsCount = socialPosts.filter((p) => {
              if (
                node.triggerConfig?.targetPostPlatform &&
                p.platform !== node.triggerConfig.targetPostPlatform
              ) {
                return false;
              }
              if (captionKeywords.length === 0) return true;
              const hay = (p.caption || '').toLowerCase();
              return captionLogic === 'all'
                ? captionKeywords.every((k) => hay.includes(k.toLowerCase()))
                : captionKeywords.some((k) => hay.includes(k.toLowerCase()));
            }).length;

            const patchTrigger = (patch: Partial<NonNullable<FlowNode['triggerConfig']>>) =>
              onChangeNode({
                ...node,
                triggerConfig: {
                  triggerType: node.triggerConfig?.triggerType ?? 'post_comment_or_like',
                  keywords: node.triggerConfig?.keywords ?? [],
                  matchMode: node.triggerConfig?.matchMode ?? 'any',
                  ...node.triggerConfig,
                  ...patch,
                },
              });

            return (
              <div className="space-y-2.5 pt-2 border-t border-border">
                <div>
                  <label className="block font-semibold mb-1.5">
                    ¿Qué publicaciones activan este disparador?
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'specific_post', label: 'Publicación específica' },
                        { id: 'caption_match', label: 'Texto / Hashtag' },
                        { id: 'all_posts', label: 'Todas' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => patchTrigger({ postMatchMode: m.id })}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                          postMatchMode === m.id
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card text-muted-foreground border-border hover:text-foreground'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {postMatchMode === 'specific_post' && (
                  <div className="space-y-2 p-2.5 rounded-xl bg-card border border-border">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[11px]">
                        Selecciona publicación de Instagram o Facebook
                      </span>
                      <div className="flex gap-1">
                        {(['all', 'instagram', 'facebook'] as const).map((plat) => (
                          <button
                            key={plat}
                            type="button"
                            onClick={() => setPostPlatformFilter(plat)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold cursor-pointer ${
                              postPlatformFilter === plat
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-muted-foreground'
                            }`}
                          >
                            {plat === 'all' ? 'Todas' : plat === 'instagram' ? 'IG' : 'FB'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredPosts.length === 0 ? (
                      <div className="text-[11px] text-muted-foreground py-2">
                        No hay publicaciones sincronizadas aún. Sincroniza en el módulo Publicaciones o escribe un filtro abajo:
                      </div>
                    ) : (
                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                        {filteredPosts.slice(0, 25).map((post) => {
                          const isSelected =
                            node.triggerConfig?.targetPostId === post.id ||
                            (Boolean(node.triggerConfig?.targetPostExternalId) &&
                              node.triggerConfig?.targetPostExternalId === post.externalPostId);
                          return (
                            <button
                              key={post.id}
                              type="button"
                              onClick={() =>
                                patchTrigger({
                                  postMatchMode: 'specific_post',
                                  targetPostId: post.id,
                                  targetPostExternalId: post.externalPostId,
                                  targetPostPlatform: post.platform,
                                  targetPostLabel: (post.caption || post.externalPostId).slice(0, 70),
                                })
                              }
                              className={`w-full text-left p-2 rounded-xl border flex items-center gap-2 transition cursor-pointer ${
                                isSelected
                                  ? 'bg-secondary border-primary'
                                  : 'bg-background border-border hover:border-primary/40'
                              }`}
                            >
                              {post.thumbnailUrl || post.mediaUrl ? (
                                <img
                                  src={post.thumbnailUrl || post.mediaUrl}
                                  alt="Post"
                                  className="w-10 h-10 rounded-lg object-cover shrink-0 border border-border"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-[10px] font-bold shrink-0">
                                  {post.platform === 'instagram' ? 'IG' : 'FB'}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <ChannelBadge channel={post.platform} compact />
                                  <span className="text-[10px] text-muted-foreground">
                                    ❤️ {post.likesCount} · 💬 {post.commentsCount}
                                  </span>
                                </div>
                                <div className="text-[11px] font-medium truncate mt-0.5">
                                  {post.caption || `Publicación ${post.externalPostId}`}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <Input
                      value={node.triggerConfig?.targetPostLabel ?? ''}
                      onChange={(e) => patchTrigger({ targetPostLabel: e.target.value })}
                      placeholder="Etiqueta o título manual de la publicación..."
                    />
                  </div>
                )}

                {postMatchMode === 'caption_match' && (
                  <div className="space-y-2 p-2.5 rounded-xl bg-card border border-border">
                    <label className="block font-semibold text-[11px]">
                      Textos o hashtags que debe contener la publicación (separados por coma)
                    </label>
                    <Input
                      value={captionKeywords.join(', ')}
                      onChange={(e) =>
                        patchTrigger({
                          postMatchMode: 'caption_match',
                          postCaptionKeywords: e.target.value
                            .split(',')
                            .map((k) => k.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Ej: Gran oferta, #granoferta, promo"
                    />
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => patchTrigger({ postCaptionMatchLogic: 'any' })}
                          className={`px-2 py-1 rounded-lg border cursor-pointer ${
                            captionLogic === 'any'
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-background border-border text-muted-foreground'
                          }`}
                        >
                          Cualquiera
                        </button>
                        <button
                          type="button"
                          onClick={() => patchTrigger({ postCaptionMatchLogic: 'all' })}
                          className={`px-2 py-1 rounded-lg border cursor-pointer ${
                            captionLogic === 'all'
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-background border-border text-muted-foreground'
                          }`}
                        >
                          Todas las frases
                        </button>
                      </div>
                      <Badge tone={matchingPostsCount > 0 ? 'lime' : 'neutral'}>
                        {matchingPostsCount} publicaciones coinciden
                      </Badge>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold mb-1">
                    Respuesta pública automática en el comentario (antes de abrir el DM)
                  </label>
                  <Input
                    value={node.triggerConfig?.autoPublicCommentReply ?? ''}
                    onChange={(e) => patchTrigger({ autoPublicCommentReply: e.target.value })}
                    placeholder="Opcional: ¡Gracias por comentar! Te enviamos info al DM."
                  />
                </div>
              </div>
            );
          })()}

          <div>
            <label className="block font-semibold mb-1">
              Palabras clave disparadoras (separadas por coma)
            </label>
            <Input
              value={(node.triggerConfig?.keywords ?? ['precio', 'catalogo', 'direccion']).join(', ')}
              onChange={(e) =>
                onChangeNode({
                  ...node,
                  triggerConfig: {
                    triggerType: node.triggerConfig?.triggerType ?? 'keyword_message',
                    matchMode: node.triggerConfig?.matchMode ?? 'contains',
                    ...node.triggerConfig,
                    keywords: e.target.value
                      .split(',')
                      .map((k) => k.trim())
                      .filter(Boolean),
                  },
                })
              }
            />
          </div>
        </div>
      )}

      {/* ================= 2. MENSAJE E IMAGEN DEVUELTA AL CLIENTE ================= */}
      {node.type === 'message' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div>
            <label className="block font-semibold mb-1">
              Imagen que se devuelve al cliente (URL o `{'{{producto.imagen}}'}`)
            </label>
            <Input
              value={node.mediaUrl ?? ''}
              onChange={(e) => onChangeNode({ ...node, mediaUrl: e.target.value })}
              placeholder="https://images.unsplash.com/... o {{producto.imagen}}"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Botones rápidos de respuesta (separados por coma)
            </label>
            <Input
              value={(node.quickReplies ?? []).join(', ')}
              onChange={(e) =>
                onChangeNode({
                  ...node,
                  quickReplies: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="Sí, No, Ver Catálogo, Hablar con Asesor"
            />
          </div>
        </div>
      )}

      {/* ================= 3. DECISIÓN SÍ / NO (CONDITION) ================= */}
      {node.type === 'condition' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-primary flex items-center gap-1">
              <GitFork className="w-3.5 h-3.5" /> Regla de Decisión (Salidas Sí / No)
            </span>
            <select
              value={node.conditionConfig?.logic ?? 'AND'}
              onChange={(e) =>
                onChangeNode({
                  ...node,
                  conditionConfig: {
                    logic: e.target.value as 'AND' | 'OR',
                    rules: node.conditionConfig?.rules ?? [],
                  },
                })
              }
              className="rounded-lg bg-card border border-border px-2 py-1 text-[11px] font-bold"
            >
              <option value="AND">Cumplir TODAS (AND)</option>
              <option value="OR">Cumplir CUALQUIERA (OR)</option>
            </select>
          </div>

          {(node.conditionConfig?.rules ?? [
            { id: 'r1', variable: 'ultima_respuesta', operator: 'contains', value: 'si' },
          ]).map((rule, idx) => (
            <div key={rule.id} className="grid grid-cols-3 gap-1.5">
              <Input
                value={rule.variable}
                onChange={(e) => {
                  const rules = [...(node.conditionConfig?.rules ?? [rule])];
                  rules[idx] = { ...rule, variable: e.target.value };
                  onChangeNode({
                    ...node,
                    conditionConfig: { logic: node.conditionConfig?.logic ?? 'AND', rules },
                  });
                }}
                placeholder="Variable (ej. sucursal_elegida)"
              />
              <select
                value={rule.operator}
                onChange={(e) => {
                  const rules = [...(node.conditionConfig?.rules ?? [rule])];
                  rules[idx] = { ...rule, operator: e.target.value as typeof rule.operator };
                  onChangeNode({
                    ...node,
                    conditionConfig: { logic: node.conditionConfig?.logic ?? 'AND', rules },
                  });
                }}
                className="rounded-xl bg-card border border-border px-2 py-1.5 text-xs"
              >
                <option value="contains">Contiene</option>
                <option value="equals">Es igual a</option>
                <option value="exists">Tiene valor (Existe)</option>
                <option value="gt">Mayor que (&gt;)</option>
                <option value="has_tag">Tiene etiqueta</option>
                <option value="has_crm_category">Categoría CRM</option>
              </select>
              <Input
                value={rule.value}
                onChange={(e) => {
                  const rules = [...(node.conditionConfig?.rules ?? [rule])];
                  rules[idx] = { ...rule, value: e.target.value };
                  onChangeNode({
                    ...node,
                    conditionConfig: { logic: node.conditionConfig?.logic ?? 'AND', rules },
                  });
                }}
                placeholder="Valor (ej. si / Chacao)"
              />
            </div>
          ))}
        </div>
      )}

      {/* ================= 4. PREGUNTAR Y GUARDAR VARIABLE / SUCURSALES ================= */}
      {node.type === 'user_input' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Guardar respuesta en variable</label>
              <Input
                value={node.userInputConfig?.variableName ?? 'sucursal_elegida'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    userInputConfig: {
                      prompt: node.userInputConfig?.prompt ?? node.body,
                      validationType: node.userInputConfig?.validationType ?? 'branch_selector',
                      choices: node.userInputConfig?.choices ?? [],
                      ...node.userInputConfig,
                      variableName: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tipo de opciones pre-cargadas</label>
              <select
                value={node.userInputConfig?.validationType ?? 'branch_selector'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    userInputConfig: {
                      prompt: node.userInputConfig?.prompt ?? node.body,
                      variableName: node.userInputConfig?.variableName ?? 'respuesta_cliente',
                      choices: node.userInputConfig?.choices ?? [],
                      ...node.userInputConfig,
                      validationType: e.target.value as NonNullable<
                        FlowNode['userInputConfig']
                      >['validationType'],
                      branchOptionsFromStore: e.target.value === 'branch_selector',
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="branch_selector">Sucursales pre-guardadas ({branches.length} sedes)</option>
                <option value="choice">Botones Sí / No u opciones personalizadas</option>
                <option value="text">Texto libre</option>
                <option value="phone">Teléfono / WhatsApp</option>
                <option value="email">Correo electrónico</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ================= 5. CONSULTAR CATÁLOGO / DATOS EXTERNOS ================= */}
      {node.type === 'api_request' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-3">
          <div className="font-bold text-primary flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" />
            <span>Consultar Catálogo de Productos / Datos Externos</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Origen de los datos</label>
              <select
                value={node.apiConfig?.dataSourceKind ?? 'local_store_products'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    apiConfig: {
                      method: 'GET',
                      url: 'https://aiposts-api.dpana.com.ve/api/demo/products',
                      headers: [],
                      responsePath: 'items',
                      saveToVariable: 'api_productos',
                      outputItemMapping: mappings,
                      ...node.apiConfig,
                      dataSourceKind: e.target.value as 'external_api' | 'local_store_products',
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="local_store_products">Productos de tu Tienda ({products.length})</option>
                <option value="external_api">Conexión Externa o Sistema Web</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Guardar en Variable de Catálogo</label>
              <Input
                value={node.apiConfig?.saveToVariable ?? 'api_productos'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    apiConfig: {
                      dataSourceKind: node.apiConfig?.dataSourceKind ?? 'local_store_products',
                      method: node.apiConfig?.method ?? 'GET',
                      url: node.apiConfig?.url ?? 'https://aiposts-api.dpana.com.ve/api/demo/products',
                      headers: node.apiConfig?.headers ?? [],
                      responsePath: node.apiConfig?.responsePath ?? 'items',
                      outputItemMapping: mappings,
                      ...node.apiConfig,
                      saveToVariable: e.target.value,
                    },
                  })
                }
              />
            </div>
          </div>

          {node.apiConfig?.dataSourceKind === 'external_api' && (
            <div className="grid grid-cols-3 gap-2">
              <select
                value={node.apiConfig?.method ?? 'GET'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    apiConfig: {
                      ...node.apiConfig!,
                      method: e.target.value as 'GET' | 'POST',
                    },
                  })
                }
                className="rounded-xl bg-card border border-border px-2 py-2 text-xs font-bold"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
              </select>
              <div className="col-span-2">
                <Input
                  value={node.apiConfig?.url ?? 'https://aiposts-api.dpana.com.ve/api/demo/products'}
                  onChange={(e) =>
                    onChangeNode({
                      ...node,
                      apiConfig: { ...node.apiConfig!, url: e.target.value },
                    })
                  }
                  placeholder="https://api.tutienda.com/v1/productos"
                />
              </div>
            </div>
          )}

          {/* Mapeo Tipado en Orden (Imagen, Texto, Número, Valoración, URL) */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <span className="font-bold">
                Orden y Formato de cada producto o ítem:
              </span>
              <Button
                variant="secondary"
                size="sm"
                className="h-7 px-2 text-[11px]"
                onClick={() =>
                  updateMappings([
                    ...mappings,
                    {
                      id: `m-${Date.now()}`,
                      order: mappings.length + 1,
                      jsonPath: 'category',
                      label: 'Categoría',
                      fieldType: 'text',
                    },
                  ])
                }
              >
                <Plus className="w-3 h-3" />
                <span>Campo</span>
              </Button>
            </div>

            {mappings.map((m, idx) => (
              <div
                key={m.id}
                className="flex items-center gap-1.5 p-2 rounded-xl bg-card border border-border"
              >
                <span className="w-5 h-5 rounded-md bg-secondary text-primary font-mono font-bold flex items-center justify-center text-[10px]">
                  {idx + 1}
                </span>
                <Input
                  value={m.jsonPath}
                  onChange={(e) => {
                    const next = [...mappings];
                    next[idx] = { ...m, jsonPath: e.target.value };
                    updateMappings(next);
                  }}
                  placeholder="Campo JSON (ej. imageUrl)"
                  className="h-8 text-[11px]"
                />
                <select
                  value={m.fieldType}
                  onChange={(e) => {
                    const next = [...mappings];
                    next[idx] = { ...m, fieldType: e.target.value as ApiOutputFieldType };
                    updateMappings(next);
                  }}
                  className="rounded-lg bg-background border border-border px-2 py-1 text-[11px] font-semibold"
                >
                  <option value="image">Imagen</option>
                  <option value="text">Texto</option>
                  <option value="number">Número / Precio</option>
                  <option value="rating">Valoración ★</option>
                  <option value="url">Enlace URL</option>
                </select>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => moveMapping(idx, -1)}
                    className="p-1 rounded hover:bg-secondary cursor-pointer"
                    title="Subir orden"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveMapping(idx, 1)}
                    className="p-1 rounded hover:bg-secondary cursor-pointer"
                    title="Bajar orden"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMappings(mappings.filter((_, i) => i !== idx))}
                    className="p-1 rounded hover:bg-destructive/15 text-destructive cursor-pointer"
                    title="Quitar campo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(node.apiConfig?.emitItemsDirectly)}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    apiConfig: {
                      dataSourceKind: node.apiConfig?.dataSourceKind ?? 'local_store_products',
                      method: node.apiConfig?.method ?? 'GET',
                      url: node.apiConfig?.url ?? 'https://aiposts-api.dpana.com.ve/api/demo/products',
                      headers: node.apiConfig?.headers ?? [],
                      responsePath: node.apiConfig?.responsePath ?? 'items',
                      saveToVariable: node.apiConfig?.saveToVariable ?? 'api_productos',
                      outputItemMapping: mappings,
                      ...node.apiConfig,
                      emitItemsDirectly: e.target.checked,
                    },
                  })
                }
              />
              <span className="text-[11px]">
                Enviar también cada producto individual en orden directo al chat además del Carrusel
              </span>
            </label>
          </div>
        </div>
      )}

      {/* ================= 6. CARRUSEL ADAPTATIVO ================= */}
      {node.type === 'carousel' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Origen del Carrusel</label>
              <select
                value={node.carouselConfig?.sourceType ?? 'api_variable'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    carouselConfig: {
                      maxItems: 6,
                      fieldMap: {
                        title: 'name',
                        subtitle: 'description',
                        price: 'priceUsd',
                        imageUrl: 'imageUrl',
                        rating: 'rating',
                        stock: 'stock',
                        category: 'category',
                      },
                      primaryButtonLabel: 'Comprar ahora',
                      primaryButtonAction: 'buy_now',
                      adaptPerChannel: true,
                      ...node.carouselConfig,
                      sourceType: e.target.value as 'api_variable' | 'local_catalog' | 'local_branches',
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="api_variable">Lista de Productos del Bot (ej. {'{{api_productos}}'})</option>
                <option value="local_catalog">Catálogo Completo de Tienda</option>
                <option value="local_branches">Sucursales del Negocio</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Bot de Compras al pulsar Comprar</label>
              <select
                value={node.carouselConfig?.targetBuyBotId ?? 'flow-bot-compras'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    carouselConfig: {
                      sourceType: 'api_variable',
                      maxItems: 6,
                      fieldMap: {
                        title: 'name',
                        subtitle: 'description',
                        price: 'priceUsd',
                        imageUrl: 'imageUrl',
                      },
                      primaryButtonLabel: 'Comprar ahora',
                      primaryButtonAction: 'buy_now',
                      adaptPerChannel: true,
                      ...node.carouselConfig,
                      targetBuyBotId: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                {allFlows.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            ✨ <strong>Plugin Adaptador Multi-Red Activo:</strong> Este carrusel se envía como Generic Carousel 1:1 en Instagram, Interactive List en WhatsApp, Galería en Messenger y Tienda Rica en Web.
          </p>
        </div>
      )}

      {/* ================= 7. TARJETA DE PRODUCTO ESPECÍFICO + BOTÓN COMPRAR ================= */}
      {node.type === 'product_card' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div className="font-bold text-primary flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Ficha de Producto + Botón Comprar conectado a Bot de Compras</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Producto de Tienda a mostrar</label>
              <select
                value={node.productCardConfig?.productId ?? products[0]?.id ?? ''}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    productCardConfig: {
                      sourceMode: 'specific_product',
                      showStock: true,
                      showRating: true,
                      buyButtonLabel: 'Comprar ahora',
                      enableAddToCart: true,
                      ...node.productCardConfig,
                      productId: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.position} · {p.name} (${p.priceUsd}) · Stock: {p.stock}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Sucursal para {'{{producto.sucursal.stock}}'}</label>
              <select
                value={node.productCardConfig?.branchIdForStock ?? branches[0]?.id ?? ''}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    productCardConfig: {
                      sourceMode: 'specific_product',
                      showStock: true,
                      showRating: true,
                      buyButtonLabel: 'Comprar ahora',
                      enableAddToCart: true,
                      ...node.productCardConfig,
                      branchIdForStock: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Texto del botón Comprar</label>
              <Input
                value={node.productCardConfig?.buyButtonLabel ?? 'Comprar ahora'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    productCardConfig: {
                      sourceMode: 'specific_product',
                      showStock: true,
                      showRating: true,
                      enableAddToCart: true,
                      ...node.productCardConfig,
                      buyButtonLabel: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Conectar botón Comprar con Bot</label>
              <select
                value={node.productCardConfig?.buyTargetBotId ?? 'flow-bot-compras'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    productCardConfig: {
                      sourceMode: 'specific_product',
                      showStock: true,
                      showRating: true,
                      buyButtonLabel: 'Comprar ahora',
                      enableAddToCart: true,
                      ...node.productCardConfig,
                      buyTargetBotId: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                {allFlows.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ================= 8. RESPUESTA IA CON SYSTEM INSTRUCTION PROMPT Y MEMORIA ================= */}
      {node.type === 'ai_reply' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div className="p-2.5 rounded-xl bg-card border border-primary/30 space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={node.aiConfig?.useChannelAiConfig ?? true}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    aiConfig: {
                      systemInstruction: node.aiConfig?.systemInstruction ?? '',
                      keepConversationHistory: true,
                      maxHistoryTurns: 12,
                      includeBranchesContext: true,
                      includeCatalogContext: true,
                      includeVariablesContext: true,
                      temperature: 0.4,
                      ...node.aiConfig,
                      useChannelAiConfig: e.target.checked,
                    },
                  })
                }
              />
              <span className="font-semibold text-primary">
                Usar configuración de IA del canal y cuenta (Recomendado)
              </span>
            </label>
            <div className="text-[11px] text-muted-foreground pl-5">
              Proveedor activo:{' '}
              <strong className="text-foreground">
                {workspaceAiConfig?.providerMode === 'gemini'
                  ? `Gemini (${workspaceAiConfig.modelName || 'gemini-2.5-flash'})`
                  : workspaceAiConfig?.providerMode === 'openai'
                    ? `ChatGPT (${workspaceAiConfig.modelName || 'gpt-4o-mini'})`
                    : 'AIPOS API (Incluida)'}
              </strong>
              {workspaceAiConfig?.hasCustomApiKey ? ' · API Key configurada ✓' : ''}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-primary mb-1">
              {(node.aiConfig?.useChannelAiConfig ?? true)
                ? 'Instrucciones adicionales del nodo (se combinan con el prompt del canal)'
                : 'System Instruction Prompt personalizado (solo este nodo)'}
            </label>
            <Textarea
              rows={3}
              value={node.aiConfig?.systemInstruction ?? ''}
              placeholder="Opcional: agrega reglas específicas para este flujo (ej. priorizar promo de hoy). Si se deja vacío, usará el prompt configurado en el canal/cuenta."
              onChange={(e) =>
                onChangeNode({
                  ...node,
                  aiConfig: {
                    useChannelAiConfig: node.aiConfig?.useChannelAiConfig ?? true,
                    keepConversationHistory: true,
                    maxHistoryTurns: 12,
                    includeBranchesContext: true,
                    includeCatalogContext: true,
                    includeVariablesContext: true,
                    temperature: 0.4,
                    ...node.aiConfig,
                    systemInstruction: e.target.value,
                  },
                })
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <label className="flex items-center gap-2 p-2 rounded-xl bg-card border border-border cursor-pointer">
              <input
                type="checkbox"
                checked={node.aiConfig?.keepConversationHistory ?? true}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    aiConfig: {
                      systemInstruction: node.aiConfig?.systemInstruction ?? '',
                      maxHistoryTurns: 12,
                      includeBranchesContext: true,
                      includeCatalogContext: true,
                      includeVariablesContext: true,
                      temperature: 0.4,
                      ...node.aiConfig,
                      keepConversationHistory: e.target.checked,
                    },
                  })
                }
              />
              <span className="font-semibold">Conservar conversación (Memoria de contexto)</span>
            </label>
            <label className="flex items-center gap-2 p-2 rounded-xl bg-card border border-border cursor-pointer">
              <input
                type="checkbox"
                checked={node.aiConfig?.includeCatalogContext ?? true}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    aiConfig: {
                      systemInstruction: node.aiConfig?.systemInstruction ?? '',
                      keepConversationHistory: true,
                      maxHistoryTurns: 12,
                      includeBranchesContext: true,
                      includeVariablesContext: true,
                      temperature: 0.4,
                      ...node.aiConfig,
                      includeCatalogContext: e.target.checked,
                    },
                  })
                }
              />
              <span className="font-semibold">Incluir Catálogo, Stock y Sucursales</span>
            </label>
          </div>
        </div>
      )}

      {/* ================= 9. CONECTAR A OTRO BOT (GOTO_BOT) ================= */}
      {node.type === 'goto_bot' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2">
          <label className="block font-semibold mb-1">Bot destino al que se conectará el cliente</label>
          <select
            value={node.gotoBotConfig?.targetBotId ?? 'flow-bot-compras'}
            onChange={(e) => {
              const found = allFlows.find((f) => f.id === e.target.value);
              onChangeNode({
                ...node,
                gotoBotConfig: {
                  targetBotId: e.target.value,
                  targetBotName: found?.name,
                },
              });
            }}
            className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
          >
            {allFlows.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ================= 10. ASIGNAR AGENTE HUMANO ================= */}
      {node.type === 'assign_agent' && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Modo de asignación</label>
              <select
                value={node.assignAgentConfig?.mode ?? 'round_robin'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    assignAgentConfig: {
                      department: 'ventas',
                      pauseBot: true,
                      notifyChannel: 'in_app',
                      handoffMessage: node.body,
                      ...node.assignAgentConfig,
                      mode: e.target.value as 'specific_agent' | 'department' | 'round_robin',
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="round_robin">Rotación automática (Round-Robin)</option>
                <option value="department">Por Departamento</option>
                <option value="specific_agent">Agente Específico</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Departamento / Agente</label>
              {node.assignAgentConfig?.mode === 'specific_agent' ? (
                <select
                  value={node.assignAgentConfig?.agentId ?? agents[0]?.id ?? ''}
                  onChange={(e) =>
                    onChangeNode({
                      ...node,
                      assignAgentConfig: {
                        mode: 'specific_agent',
                        pauseBot: true,
                        notifyChannel: 'in_app',
                        handoffMessage: node.body,
                        ...node.assignAgentConfig,
                        agentId: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
                >
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.fullName} ({ag.department})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={node.assignAgentConfig?.department ?? 'ventas'}
                  onChange={(e) =>
                    onChangeNode({
                      ...node,
                      assignAgentConfig: {
                        mode: node.assignAgentConfig?.mode ?? 'round_robin',
                        pauseBot: true,
                        notifyChannel: 'in_app',
                        handoffMessage: node.body,
                        ...node.assignAgentConfig,
                        department: e.target.value as 'ventas' | 'soporte' | 'pedidos',
                      },
                    })
                  }
                  className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
                >
                  <option value="ventas">Ventas</option>
                  <option value="pedidos">Pedidos y Despacho</option>
                  <option value="soporte">Soporte Técnico</option>
                </select>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= 11. ACCIÓN: GUARDAR / DEVOLVER VARIABLE O CATALOGAR CRM ================= */}
      {(node.type === 'action' || node.type === 'action_tag') && (
        <div className="p-3 rounded-xl bg-background border border-border space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Acción a ejecutar</label>
              <select
                value={node.actionConfig?.actionKind ?? 'set_variable'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    actionConfig: {
                      ...node.actionConfig,
                      actionKind: e.target.value as NonNullable<FlowNode['actionConfig']>['actionKind'],
                    },
                  })
                }
                className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="set_variable">Guardar variable</option>
                <option value="show_variable">Devolver / Mostrar variable al cliente</option>
                <option value="set_crm_category">Catalogar cliente en CRM</option>
                <option value="add_tag">Agregar etiqueta al cliente</option>
              </select>
            </div>
            {node.actionConfig?.actionKind === 'set_crm_category' ? (
              <div>
                <label className="block font-semibold mb-1">Categoría CRM</label>
                <select
                  value={node.actionConfig?.crmCategory ?? 'purchased'}
                  onChange={(e) =>
                    onChangeNode({
                      ...node,
                      actionConfig: {
                        ...node.actionConfig!,
                        crmCategory: e.target.value as ContactCrmCategory,
                      },
                    })
                  }
                  className="w-full rounded-xl bg-card border border-border px-3 py-2 text-xs font-semibold"
                >
                  <option value="purchased">Ya ha comprado</option>
                  <option value="order_in_transit">Producto en camino</option>
                  <option value="vip">Cliente VIP</option>
                  <option value="difficult">Cliente complicado</option>
                  <option value="wholesale">Mayorista</option>
                  <option value="lead">Prospecto</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-semibold mb-1">Nombre de Variable / Etiqueta</label>
                <Input
                  value={node.actionConfig?.variableName ?? node.tagToAdd ?? 'promo_mes'}
                  onChange={(e) =>
                    onChangeNode({
                      ...node,
                      tagToAdd: e.target.value,
                      actionConfig: {
                        actionKind: node.actionConfig?.actionKind ?? 'set_variable',
                        ...node.actionConfig,
                        variableName: e.target.value,
                        tagName: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}
          </div>
          {node.actionConfig?.actionKind === 'set_variable' && (
            <div>
              <label className="block font-semibold mb-1">Valor a guardar en la variable</label>
              <Input
                value={node.actionConfig?.variableValue ?? '{{sucursal.direccion}}'}
                onChange={(e) =>
                  onChangeNode({
                    ...node,
                    actionConfig: {
                      actionKind: 'set_variable',
                      ...node.actionConfig,
                      variableValue: e.target.value,
                    },
                  })
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
