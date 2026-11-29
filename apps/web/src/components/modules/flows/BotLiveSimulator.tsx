// Fecha y hora: 2026-11-29 07:42:15-04:00
// Simulador Interactivo Multi-Red en Vivo (WhatsApp, Instagram, Facebook, Web Widget) con Carrito, Tarjetas, Carruseles e Inspector de Variables/Memoria

import React, { useState } from 'react';
import {
  MessageCircle,
  Send,
  ShoppingCart,
  Star,
  Tag,
  UserCheck,
  Braces,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  createInitialBotSession,
  executeBotTurn,
  type AgentMember,
  type AutomationFlow,
  type BotChannelType,
  type BotInteractiveCard,
  type BotSessionState,
  type BotTriggerType,
  type BotVariable,
  type PaymentMethodConfig,
  type SimulatedMessage,
  type StoreBranch,
  type StoreOrder,
  type StoreProduct,
} from '@aiposts/core';
import { Badge, Button, Input } from '@/components/ui/Primitives';

interface BotLiveSimulatorProps {
  activeFlow: AutomationFlow;
  allFlows: AutomationFlow[];
  products: StoreProduct[];
  branches: StoreBranch[];
  paymentMethods: PaymentMethodConfig[];
  variables: BotVariable[];
  agents: AgentMember[];
  onClose?: () => void;
  onSwitchFlow?: (flowId: string) => void;
  onOrderCreated?: (order: Omit<StoreOrder, 'id'>) => void;
}

const CHANNEL_OPTIONS: Array<{ id: BotChannelType; label: string }> = [
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'web_widget', label: 'Sitio Web' },
];

export const BotLiveSimulator: React.FC<BotLiveSimulatorProps> = ({
  activeFlow,
  allFlows,
  products,
  branches,
  paymentMethods,
  variables,
  agents,
  onClose,
  onSwitchFlow,
  onOrderCreated,
}) => {
  const [simChannel, setSimChannel] = useState<BotChannelType>('whatsapp');
  const [simTab, setSimTab] = useState<'chat' | 'state'>('chat');
  const [simInput, setSimInput] = useState<string>('');
  const [simHistory, setSimHistory] = useState<SimulatedMessage[]>([]);
  const [session, setSession] = useState<BotSessionState>(() =>
    createInitialBotSession({
      workspaceId: activeFlow.workspaceId,
      botId: activeFlow.id,
      channel: 'whatsapp',
      variables,
      branches,
    })
  );

  const handleReset = (nextChannel: BotChannelType = simChannel) => {
    setSimHistory([]);
    setSession(
      createInitialBotSession({
        workspaceId: activeFlow.workspaceId,
        botId: activeFlow.id,
        channel: nextChannel,
        variables,
        branches,
      })
    );
  };

  const handleChannelChange = (ch: BotChannelType) => {
    setSimChannel(ch);
    const updatedSession = { ...session, channel: ch, waitingNodeId: null };
    setSession(updatedSession);
    // Re-ejecutar automáticamente si ya había mensajes para ver cómo cambia el formato de catálogo entre IG y WhatsApp
    if (simHistory.length > 0) {
      const res = executeBotTurn({
        flow: activeFlow,
        allFlows,
        session: updatedSession,
        incomingText: activeFlow.triggerKeywords[0] ?? 'catalogo',
        triggerOverride: activeFlow.triggerType,
        products,
        branches,
        paymentMethods,
        variables,
        agents,
      });
      setSession(res.session);
      setSimHistory((prev) => [
        ...prev,
        {
          id: `sys-ch-${Date.now()}`,
          sender: 'system',
          text: `🔄 Vista cambiada a formato nativo de ${ch.toUpperCase()}`,
          time: 'Ahora',
        },
        ...res.messages,
      ]);
    }
  };

  const runTurn = (params: {
    text?: string;
    triggerOverride?: BotTriggerType;
    actionButtonPayload?: {
      actionType: 'add_to_cart' | 'buy_now' | 'goto_bot' | 'select_branch';
      productId?: string;
      branchId?: string;
      targetBotId?: string;
    };
  }) => {
    const cleanText = (params.text ?? simInput).trim();
    const userMsg: SimulatedMessage | null = cleanText
      ? {
          id: `u-${Date.now()}`,
          sender: 'user',
          text: cleanText,
          time: 'Ahora',
        }
      : null;

    const result = executeBotTurn({
      flow: activeFlow,
      allFlows,
      session: { ...session, channel: simChannel },
      incomingText: cleanText,
      triggerOverride: params.triggerOverride,
      actionButtonPayload: params.actionButtonPayload,
      products,
      branches,
      paymentMethods,
      variables,
      agents,
    });

    setSession(result.session);
    setSimHistory((prev) => [
      ...prev,
      ...(userMsg ? [userMsg] : []),
      ...result.messages,
    ]);

    if (result.createdOrder && onOrderCreated) {
      onOrderCreated(result.createdOrder);
      toast.success(`Pedido ${result.createdOrder.orderCode} registrado en Tienda y CRM.`);
    }

    if (result.activeFlow.id !== activeFlow.id && onSwitchFlow) {
      onSwitchFlow(result.activeFlow.id);
    }

    if (!params.text) setSimInput('');
  };

  const handleCardAction = (card: BotInteractiveCard, mode: 'primary' | 'secondary') => {
    if (mode === 'secondary' || card.primaryButtonAction === 'add_to_cart') {
      runTurn({
        text: `Agregar ${card.title}`,
        actionButtonPayload: {
          actionType: 'add_to_cart',
          productId: card.productId,
        },
      });
      return;
    }

    runTurn({
      text: `Comprar ${card.title}`,
      actionButtonPayload: {
        actionType: 'buy_now',
        productId: card.productId,
        targetBotId: card.targetBotId ?? 'flow-bot-compras',
      },
    });
  };

  const cartCount = session.cart.reduce((a, b) => a + b.quantity, 0);
  const cartTotal = session.cart.reduce((a, b) => a + b.priceUsd * b.quantity, 0);

  return (
    <div className="flex flex-col h-full">
      {/* Cabecera + Selector de Red Social para probar el Plugin Adaptador Multi-Red */}
      <div className="pb-2.5 border-b border-border space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-secondary text-primary flex items-center justify-center">
              <MessageCircle className="w-4 h-4" />
            </span>
            <div>
              <div className="text-sm font-bold">Simulador Multi-Red en Vivo</div>
              <div className="text-[11px] text-muted-foreground">
                Cambia de red para ver cómo se adapta el catálogo
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {cartCount > 0 && (
              <Badge tone="lime">
                <ShoppingCart className="w-3 h-3 mr-1 inline" />
                {cartCount} · ${cartTotal.toFixed(0)}
              </Badge>
            )}
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleReset()} title="Reiniciar chat">
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
            {onClose && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                onClick={onClose}
                title="Cerrar Simulador"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Selector de Red Social (IG vs WA vs FB vs Web) */}
        <div className="grid grid-cols-4 gap-1 bg-background p-1 rounded-xl border border-border">
          {CHANNEL_OPTIONS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleChannelChange(ch.id)}
              className={`py-1 px-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                simChannel === ch.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>

        {/* Pestañas Chat vs Inspector de Variables y Memoria IA */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSimTab('chat')}
            className={`flex-1 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
              simTab === 'chat'
                ? 'bg-secondary border-primary/40 text-secondary-foreground'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            Conversación ({simHistory.length})
          </button>
          <button
            type="button"
            onClick={() => setSimTab('state')}
            className={`flex-1 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer flex items-center justify-center gap-1 ${
              simTab === 'state'
                ? 'bg-secondary border-primary/40 text-secondary-foreground'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            <Braces className="w-3 h-3" />
            <span>Variables & Memoria ({session.conversationHistory.length})</span>
          </button>
        </div>
      </div>

      {/* Vista 1: Inspector de Variables en Vivo, Carrito y Memoria IA */}
      {simTab === 'state' ? (
        <div className="flex-1 min-h-[280px] max-h-[410px] overflow-y-auto py-3 space-y-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-background border border-border space-y-1.5">
            <div className="font-bold text-primary">Carrito Activo en la Sesión</div>
            {session.cart.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">Aún no hay productos en el carrito.</p>
            ) : (
              session.cart.map((item) => (
                <div key={item.productId} className="flex items-center justify-between text-[11px]">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span className="font-mono font-bold">${(item.priceUsd * item.quantity).toFixed(2)}</span>
                </div>
              ))
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-background border border-border space-y-1.5">
            <div className="font-bold text-primary">
              Memoria Conversacional IA ({session.conversationHistory.length} turnos)
            </div>
            {session.conversationHistory.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">Sin turnos registrados todavía.</p>
            ) : (
              session.conversationHistory.map((turn, idx) => (
                <div key={idx} className="text-[11px] border-b border-border/50 pb-1">
                  <strong className="uppercase text-primary">{turn.role}:</strong> {turn.text}
                </div>
              ))
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-background border border-border space-y-1.5">
            <div className="font-bold text-primary">Variables Guardadas (Incluye Arrays de API)</div>
            {Object.entries(session.variables).map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-2 text-[11px] border-b border-border/40 pb-1">
                <span className="font-mono font-bold text-foreground">{`{{${k}}}`}</span>
                <span className="font-mono text-muted-foreground truncate max-w-[165px]">
                  {Array.isArray(v) ? `[Array: ${v.length} ítems]` : String(v)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Vista 2: Chat Interactivo con Tarjetas, Carruseles Multi-Red, Imágenes y Botones */
        <div className="flex-1 min-h-[280px] max-h-[410px] overflow-y-auto py-3 space-y-2.5">
          {simHistory.length === 0 ? (
            <div className="rounded-xl bg-background border border-dashed border-border p-3.5 text-center space-y-2.5">
              <p className="text-xs text-muted-foreground">
                Dispara cualquier situación en 1 clic o escribe abajo:
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {(activeFlow.triggerKeywords ?? ['PRECIO']).slice(0, 3).map((kw) => (
                  <Button
                    key={kw}
                    variant="secondary"
                    size="sm"
                    onClick={() => runTurn({ text: kw.toUpperCase() })}
                  >
                    Probar "{kw.toUpperCase()}"
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    runTurn({
                      text: '❤️ Me gusta / Comentario en Post',
                      triggerOverride: 'post_comment_or_like',
                    })
                  }
                >
                  Simular Like / Comentario Post
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    runTurn({
                      text: '👋 Hola (Primer mensaje WhatsApp)',
                      triggerOverride: 'whatsapp_welcome',
                    })
                  }
                >
                  Bienvenida WhatsApp
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    runTurn({
                      text: '🛒 Hacer Checkout / Aceptar Pedido',
                      triggerOverride: 'whatsapp_cart_checkout',
                    })
                  }
                >
                  Checkout Carrito WA
                </Button>
              </div>
            </div>
          ) : (
            simHistory.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === 'user'
                    ? 'items-end'
                    : m.sender === 'system'
                      ? 'items-center'
                      : 'items-start'
                }`}
              >
                {m.sender === 'system' ? (
                  <div className="px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-[10px] font-bold">
                    {m.text}
                  </div>
                ) : (
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed space-y-2 ${
                      m.sender === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                        : 'bg-background border border-border text-foreground rounded-bl-sm'
                    }`}
                  >
                    {m.tagAdded && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-bold text-primary">
                        <Tag className="w-3 h-3" /> {m.tagAdded}
                      </div>
                    )}

                    {m.assignedAgentName && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary text-primary text-[10px] font-bold">
                        <UserCheck className="w-3 h-3" /> Atendido por {m.assignedAgentName}
                      </div>
                    )}

                    {m.mediaUrl && (
                      <img
                        src={m.mediaUrl}
                        alt="Imagen devuelta por el bot"
                        className="w-full h-32 object-cover rounded-xl border border-border"
                      />
                    )}

                    <p className="whitespace-pre-line">{m.text}</p>

                    {/* Ítems del Array API enviados en el orden tipado (image, text, number, rating) */}
                    {m.orderedTypedOutputs && m.orderedTypedOutputs.length > 0 && !m.cards && (
                      <div className="space-y-1.5 pt-1 border-t border-border">
                        {m.orderedTypedOutputs.slice(0, 8).map((item, idx) => (
                          <div key={idx} className="text-[11px]">
                            {item.type === 'image' ? (
                              <img
                                src={item.value}
                                alt={item.label}
                                className="w-full h-24 object-cover rounded-lg border border-border"
                              />
                            ) : (
                              <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">{item.label}:</span>
                                <span className="font-bold font-mono">{item.value}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Plugin Adaptador Multi-Red: Banner de formato según red social */}
                    {m.adaptedChannelPayload && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{m.adaptedChannelPayload.protocolSummary}</span>
                      </div>
                    )}

                    {/* Renderizado de Tarjetas de Producto / Carrusel Adaptado a cada Red */}
                    {m.cards && m.cards.length > 0 && (
                      <div
                        className={
                          simChannel === 'whatsapp' && m.cards.length > 1
                            ? 'space-y-2 pt-1'
                            : 'flex gap-2.5 overflow-x-auto pb-1.5 pt-1'
                        }
                      >
                        {m.cards.map((card) => (
                          <div
                            key={card.id}
                            className={`${
                              simChannel === 'whatsapp' && m.cards!.length > 1
                                ? 'w-full flex items-center gap-2.5 p-2'
                                : 'min-w-[205px] max-w-[215px] flex flex-col p-2.5'
                            } rounded-xl bg-card border border-border shadow-sm`}
                          >
                            {card.imageUrl && (
                              <img
                                src={card.imageUrl}
                                alt={card.title}
                                className={
                                  simChannel === 'whatsapp' && m.cards!.length > 1
                                    ? 'w-14 h-14 rounded-lg object-cover shrink-0'
                                    : 'w-full h-24 rounded-lg object-cover mb-2'
                                }
                              />
                            )}
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-mono text-primary font-bold">
                                  #{card.position ?? 1} · {card.category ?? 'Tienda'}
                                </span>
                                {card.rating && (
                                  <span className="text-[10px] font-bold inline-flex items-center gap-0.5 text-foreground">
                                    <Star className="w-2.5 h-2.5 text-primary fill-primary" />
                                    {card.rating.toFixed(1)}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-bold text-foreground line-clamp-1">
                                {card.title}
                              </div>
                              <div className="text-[10px] text-muted-foreground line-clamp-2">
                                {card.subtitle}
                              </div>
                              {card.branchStockLabel && (
                                <div className="text-[10px] font-semibold text-primary">
                                  📦 {card.branchStockLabel}
                                </div>
                              )}
                              <div className="flex items-center justify-between pt-1">
                                {card.priceUsd !== undefined && (
                                  <span className="text-xs font-mono font-bold text-foreground">
                                    ${card.priceUsd.toFixed(2)}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleCardAction(card, 'primary')}
                                  className="flex-1 px-2 py-1 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold hover:opacity-90 cursor-pointer"
                                >
                                  {card.primaryButtonLabel}
                                </button>
                                {card.secondaryButtonLabel && (
                                  <button
                                    type="button"
                                    onClick={() => handleCardAction(card, 'secondary')}
                                    className="px-2 py-1 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold hover:opacity-90 cursor-pointer"
                                  >
                                    + Carrito
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Confirmación de Pedido Creado */}
                    {m.createdOrder && (
                      <div className="p-2.5 rounded-xl bg-secondary border border-primary/40 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-primary">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Pedido {m.createdOrder.orderCode}
                          </span>
                          <span className="font-mono">${m.createdOrder.totalUsd.toFixed(2)}</span>
                        </div>
                        <div className="text-[10px] text-secondary-foreground">
                          Guardado en Tienda → Pedidos y en el array de compras del cliente en CRM.
                        </div>
                      </div>
                    )}

                    {/* Botones de Respuesta Rápida */}
                    {m.quickReplies && m.quickReplies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.quickReplies.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => runTurn({ text: qr })}
                            className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition cursor-pointer"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <span className="text-[10px] text-muted-foreground mt-0.5 px-1">{m.time}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Barra de Entrada del Simulador */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runTurn({});
        }}
        className="pt-2.5 border-t border-border flex items-center gap-2"
      >
        <Input
          value={simInput}
          onChange={(e) => setSimInput(e.target.value)}
          placeholder="Escribe como cliente (ej. dirección, catálogo, comprar)..."
        />
        <Button type="submit" variant="accent" size="icon" aria-label="Probar mensaje">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
};
