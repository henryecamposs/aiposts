// Fecha y hora: 2026-11-28 08:49:00-04:00
// Módulo Respuestas Automáticas (Canvas visual @xyflow/react en Desktop + Stepper táctil en Móvil + Simulador DM en vivo)

import React, { useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  type NodeProps,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Play,
  Plus,
  Send,
  Sparkles,
  MessageCircle,
  Tag,
  Clock,
  CheckCircle2,
  PauseCircle,
  ArrowDown,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  createFlowSchema,
  runFlowSimulation,
  useAppStore,
  type AutomationFlow,
  type CreateFlowFormValues,
  type FlowNode,
  type SimulatedMessage,
  type SocialChannelType,
} from '@aiposts/core';
import {
  Badge,
  BottomDrawer,
  Button,
  Card,
  ChannelBadge,
  Input,
  ModalDialog,
  Textarea,
} from '@/components/ui/Primitives';
import {
  useFlowsQuery,
  useSaveFlowMutation,
  useToggleFlowMutation,
} from '@/hooks/queries/useAppQueries';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';

const NODE_ACCENT_BAR: Record<FlowNode['type'], string> = {
  trigger: 'bg-primary',
  ai_reply: 'bg-primary',
  message: 'bg-secondary',
  condition: 'bg-secondary',
  delay: 'bg-muted',
  action_tag: 'bg-accent',
};

const NODE_BADGE_LABEL: Record<FlowNode['type'], string> = {
  trigger: 'Inicio',
  ai_reply: 'Respuesta inteligente',
  message: 'Mensaje',
  condition: 'Si responde',
  delay: 'Espera',
  action_tag: 'Guardar cliente',
};

function CustomFlowCardNode({ data }: NodeProps<Node<{ node: FlowNode }>>) {
  const item = data.node;
  return (
    <div className="w-[248px] rounded-2xl bg-card border border-border shadow-md overflow-hidden">
      <Handle type="target" position={Position.Left} className="!bg-primary !w-2.5 !h-2.5 !border-2 !border-card" />
      <div className={`h-1.5 w-full ${NODE_ACCENT_BAR[item.type]}`} />
      <div className="p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Badge tone={item.type === 'action_tag' ? 'lime' : item.type === 'trigger' ? 'lila' : 'soft'}>
            {NODE_BADGE_LABEL[item.type]}
          </Badge>
          {item.delayLabel && (
            <span className="text-[11px] font-mono text-muted-foreground inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {item.delayLabel}
            </span>
          )}
        </div>
        <div>
          <div className="text-sm font-bold font-display text-foreground leading-snug">{item.title}</div>
          <div className="text-[11px] text-muted-foreground">{item.subtitle}</div>
        </div>
        <p className="text-xs text-foreground/85 leading-relaxed line-clamp-3">{item.body}</p>
        {item.quickReplies && item.quickReplies.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {item.quickReplies.map((qr) => (
              <span
                key={qr}
                className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-secondary text-secondary-foreground"
              >
                {qr}
              </span>
            ))}
          </div>
        )}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-primary !w-2.5 !h-2.5 !border-2 !border-card" />
    </div>
  );
}

const nodeTypes = { flowCard: CustomFlowCardNode };

export const FlowsModule: React.FC = () => {
  const { isMobile } = useResponsiveMode();
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const { data: flows = [] } = useFlowsQuery();
  const toggleFlow = useToggleFlowMutation();
  const saveFlow = useSaveFlowMutation();

  const [selectedId, setSelectedId] = useState<string>('');
  const [simInput, setSimInput] = useState<string>('PRECIO');
  const [simHistory, setSimHistory] = useState<SimulatedMessage[]>([]);
  const [mobileSimOpen, setMobileSimOpen] = useState<boolean>(false);
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);

  const activeFlow: AutomationFlow | undefined =
    flows.find((f) => f.id === selectedId) ?? flows[0];

  const rfNodes: Node<{ node: FlowNode }>[] = useMemo(() => {
    if (!activeFlow) return [];
    return activeFlow.nodes.map((node) => ({
      id: node.id,
      type: 'flowCard',
      position: node.position,
      data: { node },
    }));
  }, [activeFlow]);

  const rfEdges: Edge[] = useMemo(() => {
    if (!activeFlow) return [];
    return activeFlow.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      animated: true,
      style: { stroke: 'var(--primary)', strokeWidth: 2 },
    }));
  }, [activeFlow]);

  const handleSimulate = (customText?: string) => {
    if (!activeFlow) return;
    const text = (customText ?? simInput).trim();
    if (!text) return;
    const userMsg: SimulatedMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
      time: 'Ahora',
    };
    const replies = runFlowSimulation(activeFlow, text);
    setSimHistory((prev) => [...prev, userMsg, ...replies]);
    if (!customText) setSimInput('');
  };

  const handleToggleActive = async () => {
    if (!activeFlow) return;
    const res = await toggleFlow.mutateAsync(activeFlow.id);
    toast.success(res.status === 'active' ? 'Respuesta automática activada' : 'Respuesta automática en pausa');
  };

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateFlowFormValues>({
    resolver: zodResolver(createFlowSchema),
    defaultValues: {
      name: '',
      triggerKeyword: 'PRECIO',
      replyMessage: '¡Hola! Gracias por escribirnos. Aquí tienes toda la información que necesitas.',
      channels: ['instagram', 'whatsapp'],
    },
  });

  const selectedChannels = watch('channels');
  const toggleFormChannel = (ch: SocialChannelType) => {
    const next = selectedChannels.includes(ch)
      ? selectedChannels.filter((c) => c !== ch)
      : [...selectedChannels, ch];
    setValue('channels', next, { shouldValidate: true });
  };

  const onCreateFlow = async (values: CreateFlowFormValues) => {
    const newFlow: AutomationFlow = {
      id: `flow-${Date.now()}`,
      workspaceId: activeWorkspaceId,
      name: values.name,
      description: `Responde automáticamente cuando alguien escribe "${values.triggerKeyword}".`,
      channels: values.channels,
      triggerType: 'comment_keyword',
      triggerKeywords: values.triggerKeyword.split(',').map((k) => k.trim()).filter(Boolean),
      status: 'active',
      stats: { runs: 0, replies: 0, conversionPercent: 0 },
      updatedAtLabel: 'Recién creada',
      nodes: [
        {
          id: 'n1',
          type: 'trigger',
          orderIndex: 0,
          position: { x: 40, y: 90 },
          title: 'Cuando alguien escribe',
          subtitle: 'Comentario o mensaje',
          body: `Palabra clave: ${values.triggerKeyword.toUpperCase()}`,
        },
        {
          id: 'n2',
          type: 'ai_reply',
          orderIndex: 1,
          position: { x: 370, y: 90 },
          title: 'Respuesta automática',
          subtitle: 'Envío inmediato',
          body: values.replyMessage,
          quickReplies: ['Quiero más info', 'Hablar con un asesor'],
        },
        {
          id: 'n3',
          type: 'action_tag',
          orderIndex: 2,
          position: { x: 700, y: 90 },
          title: 'Guardar en Clientes',
          subtitle: 'Organización automática',
          body: 'Se guarda automáticamente como interesado.',
          tagToAdd: 'Interesado',
        },
      ],
      edges: [
        { id: 'e1', source: 'n1', target: 'n2' },
        { id: 'e2', source: 'n2', target: 'n3' },
      ],
    };

    const saved = await saveFlow.mutateAsync(newFlow);
    setSelectedId(saved.id);
    setSimHistory([]);
    setCreateModalOpen(false);
    reset();
    toast.success(`"${saved.name}" quedó lista y activa.`);
  };

  const simulatorContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-secondary text-primary flex items-center justify-center">
            <MessageCircle className="w-4 h-4" />
          </span>
          <div>
            <div className="text-sm font-bold">Prueba el chat aquí</div>
            <div className="text-[11px] text-muted-foreground">Mira cómo responde al instante</div>
          </div>
        </div>
        {simHistory.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setSimHistory([])}>
            Limpiar
          </Button>
        )}
      </div>

      <div className="flex-1 min-h-[240px] max-h-[340px] overflow-y-auto py-3 space-y-2.5">
        {simHistory.length === 0 ? (
          <div className="rounded-xl bg-background border border-dashed border-border p-4 text-center space-y-2.5">
            <p className="text-xs text-muted-foreground">
              Toca un botón de prueba o escribe una palabra para ver la respuesta automática:
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {(activeFlow?.triggerKeywords ?? ['PRECIO']).slice(0, 3).map((kw) => (
                <Button key={kw} variant="secondary" size="sm" onClick={() => handleSimulate(kw.toUpperCase())}>
                  Probar "{kw.toUpperCase()}"
                </Button>
              ))}
            </div>
          </div>
        ) : (
          simHistory.map((m) => (
            <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-background border border-border text-foreground rounded-bl-sm'
                }`}
              >
                {m.tagAdded && (
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-primary mb-1">
                    <Tag className="w-3 h-3" /> Guardado en Clientes
                  </div>
                )}
                <p>{m.text}</p>
                {m.quickReplies && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {m.quickReplies.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        onClick={() => handleSimulate(qr)}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-secondary text-secondary-foreground hover:opacity-85 cursor-pointer"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground mt-0.5 px-1">{m.time}</span>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSimulate();
        }}
        className="pt-3 border-t border-border flex items-center gap-2"
      >
        <Input
          value={simInput}
          onChange={(e) => setSimInput(e.target.value)}
          placeholder="Escribe como si fueras un cliente..."
        />
        <Button type="submit" variant="accent" size="icon" aria-label="Probar mensaje">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Barra superior de selección de flujos y acciones */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {flows.map((flow) => {
            const isSelected = flow.id === activeFlow?.id;
            return (
              <button
                key={flow.id}
                type="button"
                onClick={() => {
                  setSelectedId(flow.id);
                  setSimHistory([]);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-secondary text-secondary-foreground ring-1 ring-primary/40'
                    : 'bg-background text-muted-foreground hover:text-foreground border border-border'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${flow.status === 'active' ? 'bg-accent' : 'bg-muted-foreground'}`}
                />
                <span className="truncate max-w-[190px]">{flow.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {activeFlow && (
            <Button
              variant={activeFlow.status === 'active' ? 'secondary' : 'outline'}
              size="sm"
              onClick={handleToggleActive}
            >
              {activeFlow.status === 'active' ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  <span>Activa</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-4 h-4" />
                  <span>En pausa</span>
                </>
              )}
            </Button>
          )}
          {isMobile && (
            <Button variant="accent" size="sm" onClick={() => setMobileSimOpen(true)}>
              <Play className="w-3.5 h-3.5" />
              <span>Probar chat</span>
            </Button>
          )}
          <Button variant={isMobile ? 'primary' : 'accent'} size="sm" onClick={() => setCreateModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>Nueva respuesta</span>
          </Button>
        </div>
      </Card>

      {/* Info rápida de la respuesta seleccionada */}
      {activeFlow && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeFlow.channels.map((ch) => (
              <ChannelBadge key={ch} channel={ch} />
            ))}
            <span className="text-xs text-muted-foreground ml-1">{activeFlow.description}</span>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground">
            <span>{activeFlow.stats.runs} veces usada</span>
            <Badge tone="lime">{activeFlow.stats.conversionPercent}% respuesta</Badge>
          </div>
        </div>
      )}

      {/* Vista Híbrida: Stepper de Cards en Móvil (/m) vs Canvas Visual + Simulador en Desktop */}
      {isMobile ? (
        <div className="space-y-2.5">
          {(activeFlow?.nodes ?? [])
            .slice()
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map((node, index, arr) => (
              <React.Fragment key={node.id}>
                <Card padding="none" className="overflow-hidden">
                  <div className={`h-1.5 w-full ${NODE_ACCENT_BAR[node.type]}`} />
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge tone={node.type === 'action_tag' ? 'lime' : node.type === 'trigger' ? 'lila' : 'soft'}>
                        Paso {index + 1} · {NODE_BADGE_LABEL[node.type]}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">{node.subtitle}</span>
                    </div>
                    <h3 className="text-sm font-bold font-display">{node.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{node.body}</p>
                    {node.quickReplies && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {node.quickReplies.map((qr) => (
                          <Badge key={qr} tone="soft">
                            {qr}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
                {index < arr.length - 1 && (
                  <div className="flex justify-center">
                    <span className="w-7 h-7 rounded-full bg-secondary text-primary flex items-center justify-center">
                      <ArrowDown className="w-4 h-4" />
                    </span>
                  </div>
                )}
              </React.Fragment>
            ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card padding="none" className="lg:col-span-8 h-[520px] overflow-hidden relative canvas-dot-grid">
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.25 }}
              proOptions={{ hideAttribution: true }}
            >
              <Background gap={20} size={1.2} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </Card>
          <Card className="lg:col-span-4 h-[520px] flex flex-col">{simulatorContent}</Card>
        </div>
      )}

      {/* Bottom Drawer Simulador en Móvil */}
      <BottomDrawer
        open={mobileSimOpen}
        title="Prueba tu respuesta"
        subtitle={activeFlow?.name}
        onClose={() => setMobileSimOpen(false)}
      >
        {simulatorContent}
      </BottomDrawer>

      {/* Modal Crear Nueva Respuesta Automática */}
      <ModalDialog
        open={createModalOpen}
        title="Crear nueva respuesta automática"
        subtitle="Configura en 3 pasos simples cómo responder a tus clientes"
        onClose={() => setCreateModalOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="accent" onClick={handleSubmit(onCreateFlow)}>
              <Sparkles className="w-4 h-4" />
              <span>Guardar y activar</span>
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">1. Nombre de esta respuesta</label>
            <Input placeholder="Ej. Enviar precios de promociones" {...register('name')} />
            {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">2. ¿Qué palabra debe escribir el cliente?</label>
            <Input placeholder="Ej. PRECIO, INFO, CATALOGO" {...register('triggerKeyword')} />
            {errors.triggerKeyword && <p className="text-xs text-destructive mt-1">{errors.triggerKeyword.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">3. ¿Qué mensaje le responderemos?</label>
            <Textarea rows={3} {...register('replyMessage')} />
            {errors.replyMessage && <p className="text-xs text-destructive mt-1">{errors.replyMessage.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">¿En qué redes funciona?</label>
            <div className="flex flex-wrap gap-2">
              {(['instagram', 'facebook', 'whatsapp', 'tiktok'] as SocialChannelType[]).map((ch) => {
                const active = selectedChannels.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleFormChannel(ch)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-secondary border-primary text-secondary-foreground'
                        : 'bg-background border-border text-muted-foreground'
                    }`}
                  >
                    {ch === 'instagram' ? 'Instagram' : ch === 'facebook' ? 'Facebook' : ch === 'whatsapp' ? 'WhatsApp' : 'TikTok'}
                  </button>
                );
              })}
            </div>
            {errors.channels && <p className="text-xs text-destructive mt-1">{errors.channels.message}</p>}
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
