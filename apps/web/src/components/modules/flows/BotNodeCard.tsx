// Fecha y hora: 2026-11-29 07:41:00-04:00
// Tarjeta visual reutilizable para los 12 tipos de nodos en el lienzo @xyflow/react con salidas múltiples (Sí/No, Éxito/Error, Comprar)

import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  Zap,
  MessageCircle,
  Sparkles,
  GitFork,
  HelpCircle,
  Database,
  Layers,
  ShoppingBag,
  ShoppingCart,
  CornerRightDown,
  UserCheck,
  Tag,
  Image as ImageIcon,
  Brain,
  Settings,
} from 'lucide-react';
import type { FlowNode } from '@aiposts/core';
import { Badge } from '@/components/ui/Primitives';

export const NODE_ACCENT_BAR: Record<FlowNode['type'], string> = {
  trigger: 'bg-primary',
  message: 'bg-secondary',
  ai_reply: 'bg-primary',
  condition: 'bg-accent',
  user_input: 'bg-secondary',
  api_request: 'bg-primary',
  carousel: 'bg-accent',
  product_card: 'bg-accent',
  cart_checkout: 'bg-accent',
  goto_bot: 'bg-primary',
  assign_agent: 'bg-secondary',
  action: 'bg-muted',
  delay: 'bg-muted',
  action_tag: 'bg-accent',
};

export const NODE_BADGE_LABEL: Record<FlowNode['type'], string> = {
  trigger: 'Inicio · Disparador',
  message: 'Mensaje / Imagen',
  ai_reply: 'IA con Memoria',
  condition: 'Decisión Sí / No',
  user_input: 'Guardar Variable',
  api_request: 'Origen API / Array',
  carousel: 'Carrusel Multi-Red',
  product_card: 'Tarjeta Producto',
  cart_checkout: 'Carrito y Checkout',
  goto_bot: 'Conectar a Bot',
  assign_agent: 'Asignar Agente',
  action: 'Variable / CRM',
  delay: 'Espera',
  action_tag: 'Guardar Cliente',
};

export function getNodeIcon(type: FlowNode['type']) {
  switch (type) {
    case 'trigger':
      return Zap;
    case 'message':
      return MessageCircle;
    case 'ai_reply':
      return Sparkles;
    case 'condition':
      return GitFork;
    case 'user_input':
      return HelpCircle;
    case 'api_request':
      return Database;
    case 'carousel':
      return Layers;
    case 'product_card':
      return ShoppingBag;
    case 'cart_checkout':
      return ShoppingCart;
    case 'goto_bot':
      return CornerRightDown;
    case 'assign_agent':
      return UserCheck;
    default:
      return Tag;
  }
}

export function BotNodeCard({
  data,
  selected,
}: NodeProps<
  Node<{
    node: FlowNode;
    onSelectNode?: (id: string) => void;
    onOpenConfig?: (node: FlowNode) => void;
  }>
>) {
  const item = data?.node;
  if (!item) return null;

  const Icon = getNodeIcon(item.type);
  const isTrigger = item.type === 'trigger';
  const isCondition = item.type === 'condition';
  const isApi = item.type === 'api_request';
  const isCommerceCard = item.type === 'product_card' || item.type === 'carousel';
  const isCart = item.type === 'cart_checkout';

  return (
    <div
      onClick={() => data.onSelectNode?.(item.id)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        data.onOpenConfig?.(item);
      }}
      className={`w-[264px] rounded-2xl bg-card border transition shadow-md overflow-visible relative cursor-pointer select-none ${
        selected ? 'border-primary ring-2 ring-primary/40' : 'border-border hover:border-primary/50'
      }`}
    >
      {/* El Disparador es el inicio obligatorio del bot (no recibe conexiones entrantes) */}
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!bg-primary !w-3.5 !h-3.5 !border-2 !border-card hover:scale-125 transition-transform shadow-xs"
        />
      )}

      <div className={`h-1.5 w-full rounded-t-2xl ${NODE_ACCENT_BAR[item.type] ?? 'bg-primary'}`} />

      <div className="p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <Badge
            tone={
              isTrigger || item.type === 'ai_reply' || isApi
                ? 'lila'
                : isCondition || isCommerceCard || isCart
                  ? 'lime'
                  : 'soft'
            }
          >
            <Icon className="w-3 h-3 mr-1 inline" />
            {NODE_BADGE_LABEL[item.type] ?? item.type}
          </Badge>

          <div className="flex items-center gap-1">
            {isTrigger && (
              <span className="text-[10px] font-mono font-bold text-primary uppercase mr-0.5">Raíz</span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                data.onOpenConfig?.(item);
              }}
              className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition cursor-pointer"
              title="Configurar este nodo (⚙️)"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div>
          <div className="text-sm font-bold font-display text-foreground leading-snug">{item.title}</div>
          <div className="text-[11px] text-muted-foreground truncate">{item.subtitle}</div>
        </div>

        {item.mediaUrl && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary text-secondary-foreground text-[11px] font-semibold">
            <ImageIcon className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">Devuelve imagen al cliente</span>
          </div>
        )}

        {item.type === 'ai_reply' && item.aiConfig?.keepConversationHistory && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold">
            <Brain className="w-3 h-3 text-primary shrink-0" />
            <span>System Prompt + Memoria activa</span>
          </div>
        )}

        {isApi && item.apiConfig && (
          <div className="rounded-lg bg-background border border-border px-2 py-1.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-primary font-bold">
                {item.apiConfig.dataSourceKind === 'local_store_products' ? 'TIENDA LOCAL' : item.apiConfig.method}
              </span>
              <span className="text-muted-foreground">→ {`{{${item.apiConfig.saveToVariable}}}`}</span>
            </div>
            {item.apiConfig.outputItemMapping?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {item.apiConfig.outputItemMapping.slice(0, 4).map((m) => (
                  <span
                    key={m.id}
                    className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground"
                  >
                    {m.order}.{m.fieldType}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-foreground/85 leading-relaxed line-clamp-3">{item.body}</p>

        {(item.buttons?.length || item.quickReplies?.length) ? (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {(item.buttons ?? []).map((btn) => (
              <span
                key={btn.id}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-primary/15 text-primary border border-primary/30"
              >
                {btn.label}
              </span>
            ))}
            {(item.quickReplies ?? []).slice(0, 3).map((qr) => (
              <span
                key={qr}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-secondary text-secondary-foreground"
              >
                {qr}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Salidas (Handles) diferenciadas por tipo de nodo */}
      {isCondition ? (
        <>
          <div className="flex items-center justify-between px-3.5 pb-2.5 pt-1 border-t border-border text-[10px] font-bold">
            <span className="text-muted-foreground">Salidas de decisión:</span>
            <div className="flex items-center gap-3">
              <span className="text-primary">Arriba: Sí</span>
              <span className="text-destructive">Abajo: No</span>
            </div>
          </div>
          <Handle
            id="yes"
            type="source"
            position={Position.Right}
            style={{ top: '38%' }}
            className="!bg-accent !w-3.5 !h-3.5 !border-2 !border-card"
          />
          <Handle
            id="no"
            type="source"
            position={Position.Right}
            style={{ top: '76%' }}
            className="!bg-destructive !w-3.5 !h-3.5 !border-2 !border-card"
          />
        </>
      ) : isApi ? (
        <>
          <Handle
            id="success"
            type="source"
            position={Position.Right}
            style={{ top: '45%' }}
            className="!bg-accent !w-3.5 !h-3.5 !border-2 !border-card hover:scale-125 transition-transform shadow-xs"
          />
          <Handle
            id="error"
            type="source"
            position={Position.Right}
            style={{ top: '78%' }}
            className="!bg-destructive !w-3.5 !h-3.5 !border-2 !border-card hover:scale-125 transition-transform shadow-xs"
          />
        </>
      ) : isCommerceCard ? (
        <>
          <Handle
            id="on_buy"
            type="source"
            position={Position.Right}
            style={{ top: '48%' }}
            className="!bg-accent !w-3.5 !h-3.5 !border-2 !border-card"
          />
          <Handle
            id="out"
            type="source"
            position={Position.Right}
            style={{ top: '78%' }}
            className="!bg-primary !w-3 !h-3 !border-2 !border-card"
          />
        </>
      ) : isCart ? (
        <Handle
          id="confirmed"
          type="source"
          position={Position.Right}
          className="!bg-accent !w-3.5 !h-3.5 !border-2 !border-card"
        />
      ) : (
        <Handle
          id="out"
          type="source"
          position={Position.Right}
          className="!bg-primary !w-3 !h-3 !border-2 !border-card"
        />
      )}
    </div>
  );
}
