// Fecha y hora: 2026-11-29 08:56:00-04:00
// Módulo Bots Inteligentes: Solución definitiva de renderizado en lienzo (@xyflow/react con useNodesState y fitView), Botón Config ⚙️ en cada nodo, y Modal de Configuración Automático al hacer clic o arrastrar un nodo

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  ReactFlowProvider,
  useReactFlow,
  useNodesState,
  useEdgesState,
  addEdge,
  type Node,
  type Edge,
  type Connection,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Plus,
  Sparkles,
  CheckCircle2,
  PauseCircle,
  LayoutGrid,
  Copy,
  Trash2,
  Save,
  Braces,
  Layers,
  GitBranch,
  Link2Off,
  Edit3,
  Bot,
  Globe,
  MessageSquare,
  Maximize2,
  ArrowDown,
  Settings,
  Eye,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  autoLayoutFlowNodes,
  BOT_TEMPLATES,
  botVariableSchema,
  NODE_TYPE_CATALOG,
  SYSTEM_VARIABLE_CATALOG,
  TRIGGER_CATALOG,
  useAppStore,
  type AutomationFlow,
  type BotTriggerType,
  type BotVariable,
  type BotVariableFormValues,
  type ChannelBotExecutionMode,
  type FlowEdge,
  type FlowNode,
  type FlowNodeType,
  type SocialChannelType,
  type SystemVariableInfo,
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
  useAgentsQuery,
  useBotVariablesQuery,
  useBranchesQuery,
  useChannelBotPoliciesQuery,
  useCreateOrderMutation,
  useDeleteBotVariableMutation,
  useDeleteFlowMutation,
  useDuplicateFlowMutation,
  useFlowsQuery,
  usePaymentMethodsQuery,
  useProductsQuery,
  useSaveBotVariableMutation,
  useSaveChannelBotPolicyMutation,
  useSaveFlowMutation,
  useToggleFlowMutation,
} from '@/hooks/queries/useAppQueries';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';
import { BotNodeCard, NODE_ACCENT_BAR, NODE_BADGE_LABEL } from './BotNodeCard';
import { BotNodeInspector } from './BotNodeInspector';
import { BotLiveSimulator } from './BotLiveSimulator';
import { BotNodePalette } from './BotNodePalette';
import { DomainBotsPanel } from './DomainBotsPanel';

type BotsSubTab = 'builder' | 'domains' | 'templates' | 'variables';

// ========================================================================
// SUB-COMPONENTE INTERNO DEL LIENZO (Con useReactFlow para D&D y fitView)
// ========================================================================
interface FlowCanvasAreaProps {
  nodes: Node<{
    node: FlowNode;
    onSelectNode?: (id: string) => void;
    onOpenConfig?: (node: FlowNode) => void;
  }>[];
  edges: Edge[];
  nodeTypes: Record<string, React.ComponentType<any>>;
  onNodesChange: any;
  onEdgesChange: any;
  onConnect: (connection: Connection) => void;
  onNodeClick: (id: string) => void;
  onEdgeClick: (id: string) => void;
  onNodeDragStop: (event: any, node: any) => void;
  onDropNodeAtPosition: (type: FlowNodeType, position: { x: number; y: number }) => void;
  onAutoOrganize: () => void;
}

const FlowCanvasArea: React.FC<FlowCanvasAreaProps> = ({
  nodes,
  edges,
  nodeTypes,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onNodeClick,
  onEdgeClick,
  onNodeDragStop,
  onDropNodeAtPosition,
  onAutoOrganize,
}) => {
  const reactFlow = useReactFlow();

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const nodeType = event.dataTransfer.getData('application/reactflow/type') as FlowNodeType;
      if (!nodeType) return;

      const position = reactFlow.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      onDropNodeAtPosition(nodeType, position);
    },
    [reactFlow, onDropNodeAtPosition]
  );

  return (
    <Card
      padding="none"
      className="h-[640px] xl:h-[680px] w-full min-w-0 overflow-hidden relative canvas-dot-grid flex-1 border border-border rounded-2xl shadow-xs"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Barra superior de ayuda y controles de centrado sobre el lienzo */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 bg-card/90 backdrop-blur-md border border-border rounded-xl px-3 py-1.5 text-[11px] text-muted-foreground shadow-xs pointer-events-auto">
          <span>
            💡 Haz clic en (+) o arrastra un nodo para configurarlo al instante · Clic en (⚙️) para editar · Conecta los puntos laterales
          </span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={onAutoOrganize}
            className="h-8 text-xs font-semibold shadow-xs"
            title="Auto-organizar nodos horizontalmente"
          >
            <LayoutGrid className="w-3.5 h-3.5 mr-1" />
            <span>Organizar</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => reactFlow.fitView({ padding: 0.25, duration: 300 })}
            className="h-8 text-xs font-semibold bg-card shadow-xs"
            title="Centrar todos los nodos en pantalla"
          >
            <Maximize2 className="w-3.5 h-3.5 mr-1" />
            <span>Centrar</span>
          </Button>
        </div>
      </div>

      <div className="w-full h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_e, n) => onNodeClick(n.id)}
          onEdgeClick={(_e, ed) => onEdgeClick(ed.id)}
          onNodeDragStop={onNodeDragStop}
          connectionLineStyle={{ stroke: 'var(--primary)', strokeWidth: 2.5 }}
          defaultEdgeOptions={{ animated: true }}
          proOptions={{ hideAttribution: true }}
          fitView
          className="w-full h-full"
          style={{ width: '100%', height: '100%' }}
        >
          <Background gap={22} size={1} />
          <MiniMap
            pannable
            zoomable
            className="!bg-card !border !border-border !rounded-xl !shadow-md"
          />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </Card>
  );
};

// ========================================================================
// CONTENIDO PRINCIPAL DE FLOWS MODULE
// ========================================================================
const FlowsModuleContent: React.FC = () => {
  const { isMobile } = useResponsiveMode();
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const reactFlow = useReactFlow();

  const { data: flows = [] } = useFlowsQuery();
  const { data: products = [] } = useProductsQuery();
  const { data: branches = [] } = useBranchesQuery();
  const { data: paymentMethods = [] } = usePaymentMethodsQuery();
  const { data: variables = [] } = useBotVariablesQuery();
  const { data: agents = [] } = useAgentsQuery();
  const { data: channelPolicies = [] } = useChannelBotPoliciesQuery();

  const toggleFlow = useToggleFlowMutation();
  const saveFlow = useSaveFlowMutation();
  const saveChannelPolicy = useSaveChannelBotPolicyMutation();
  const deleteFlow = useDeleteFlowMutation();
  const duplicateFlow = useDuplicateFlowMutation();
  const saveVariable = useSaveBotVariableMutation();
  const deleteVariable = useDeleteBotVariableMutation();
  const createOrder = useCreateOrderMutation();

  const [subTab, setSubTab] = useState<BotsSubTab>('builder');
  const [selectedFlowId, setSelectedFlowId] = useState<string>('');
  const [draftFlow, setDraftFlow] = useState<AutomationFlow | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Modal de Configuración del Nodo (Requerimiento Urgente)
  const [isConfigModalOpen, setIsConfigModalOpen] = useState<boolean>(false);
  const [configModalNode, setConfigModalNode] = useState<FlowNode | null>(null);

  // Estados de modales y drawers
  const [isSimulatorOpen, setIsSimulatorOpen] = useState<boolean>(false);
  const [editBotModalOpen, setEditBotModalOpen] = useState<boolean>(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<boolean>(false);
  const [deleteTypedName, setDeleteTypedName] = useState<string>('');
  const [createBotModalOpen, setCreateBotModalOpen] = useState<boolean>(false);
  const [varModalOpen, setVarModalOpen] = useState<boolean>(false);
  const [editingVar, setEditingVar] = useState<BotVariable | null>(null);
  const [viewingCustomVar, setViewingCustomVar] = useState<BotVariable | null>(null);
  const [viewingSystemVar, setViewingSystemVar] = useState<SystemVariableInfo | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState<boolean>(false);
  const [botBarCollapsed, setBotBarCollapsed] = useState<boolean>(true);
  const [channelConsentModalOpen, setChannelConsentModalOpen] = useState<boolean>(false);
  const [consentDraftModes, setConsentDraftModes] = useState<
    Partial<Record<SocialChannelType, ChannelBotExecutionMode>>
  >({});

  // Campos para Editar Bot Rápido
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editChannels, setEditChannels] = useState<SocialChannelType[]>([]);
  const [editKeywords, setEditKeywords] = useState('');

  // Campos para Nuevo Bot
  const [newBotName, setNewBotName] = useState('');
  const [newBotTrigger, setNewBotTrigger] = useState<BotTriggerType>('keyword_message');
  const [newBotKeywords, setNewBotKeywords] = useState('PRECIO, CATÁLOGO, INFO');
  const [newBotChannels, setNewBotChannels] = useState<SocialChannelType[]>([
    'whatsapp',
    'instagram',
  ]);

  // Manejo oficial de estado de Nodos y Edges con useNodesState / useEdgesState
  const [nodes, setNodes, onNodesChange] = useNodesState<
    Node<{
      node: FlowNode;
      onSelectNode?: (id: string) => void;
      onOpenConfig?: (node: FlowNode) => void;
    }>
  >([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Registro de tipos de nodo blindado
  const nodeTypes = useMemo(
    () => ({
      flowCard: BotNodeCard,
      default: BotNodeCard,
      trigger: BotNodeCard,
      message: BotNodeCard,
      ai_reply: BotNodeCard,
      condition: BotNodeCard,
      user_input: BotNodeCard,
      api_request: BotNodeCard,
      carousel: BotNodeCard,
      product_card: BotNodeCard,
      cart_checkout: BotNodeCard,
      goto_bot: BotNodeCard,
      assign_agent: BotNodeCard,
      action: BotNodeCard,
      delay: BotNodeCard,
      action_tag: BotNodeCard,
    }),
    []
  );

  const baseFlow: AutomationFlow | undefined =
    flows.find((f) => f.id === selectedFlowId) ?? flows[0];

  // Sincronizar draftFlow únicamente cuando cambia el ID del bot seleccionado
  useEffect(() => {
    if (baseFlow && (!draftFlow || draftFlow.id !== baseFlow.id)) {
      setDraftFlow(JSON.parse(JSON.stringify(baseFlow)) as AutomationFlow);
      setSelectedNodeId(baseFlow.nodes[0]?.id ?? null);
      setSelectedEdgeId(null);
    }
  }, [baseFlow?.id]);

  const activeFlow = draftFlow ?? baseFlow;

  // Actualizar estados del modal de edición cuando cambia el bot activo
  useEffect(() => {
    if (activeFlow) {
      setEditName(activeFlow.name);
      setEditDescription(activeFlow.description);
      setEditChannels(activeFlow.channels);
      setEditKeywords(activeFlow.triggerKeywords.join(', '));
    }
  }, [activeFlow?.id]);

  const selectedNode: FlowNode | undefined = useMemo(() => {
    if (!activeFlow) return undefined;
    return (
      activeFlow.nodes.find((n) => n.id === selectedNodeId) ??
      activeFlow.nodes.find((n) => n.type === 'trigger') ??
      activeFlow.nodes[0]
    );
  }, [activeFlow, selectedNodeId]);

  const selectedEdge: FlowEdge | undefined = useMemo(() => {
    if (!activeFlow || !selectedEdgeId) return undefined;
    return activeFlow.edges.find((e) => e.id === selectedEdgeId);
  }, [activeFlow, selectedEdgeId]);

  const persistDraftFlow = useCallback(
    async (nextFlow: AutomationFlow, silent = false) => {
      setDraftFlow(nextFlow);
      await saveFlow.mutateAsync(nextFlow);
      if (!silent) toast.success(`Bot "${nextFlow.name}" guardado.`);
    },
    [saveFlow]
  );

  // Formatear edges para React Flow
  const buildRfEdges = useCallback(
    (flowEdges: FlowEdge[]): Edge[] => {
      return flowEdges.map((edge) => {
        const isSelected = edge.id === selectedEdgeId;
        const strokeColor =
          edge.tone === 'lime' ||
          edge.sourceHandle === 'yes' ||
          edge.sourceHandle === 'on_buy' ||
          edge.sourceHandle === 'success'
            ? 'var(--accent)'
            : edge.tone === 'destructive' ||
                edge.sourceHandle === 'no' ||
                edge.sourceHandle === 'error'
              ? 'var(--destructive)'
              : 'var(--primary)';
        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle: edge.targetHandle,
          label:
            edge.label ??
            (edge.sourceHandle === 'yes'
              ? 'Sí'
              : edge.sourceHandle === 'no'
                ? 'No'
                : edge.sourceHandle === 'on_buy'
                  ? 'Comprar'
                  : edge.sourceHandle === 'success'
                    ? 'API OK'
                    : edge.sourceHandle === 'error'
                      ? 'Error API'
                      : undefined),
          animated: true,
          selected: isSelected,
          style: {
            stroke: strokeColor,
            strokeWidth: isSelected ? 3.5 : 2.2,
          },
        };
      });
    },
    [selectedEdgeId]
  );

  // SINCRONIZAR NODOS Y EDGES EN EL LIENZO AL CARGAR O CAMBIAR EL BOT
  useEffect(() => {
    if (!activeFlow) return;

    const formattedNodes: Node<{
      node: FlowNode;
      onSelectNode?: (id: string) => void;
      onOpenConfig?: (node: FlowNode) => void;
    }>[] = activeFlow.nodes.map((node, index) => {
      const posX =
        typeof node.position?.x === 'number' && !isNaN(node.position.x)
          ? node.position.x
          : 60 + (index % 4) * 320;
      const posY =
        typeof node.position?.y === 'number' && !isNaN(node.position.y)
          ? node.position.y
          : 90 + Math.floor(index / 4) * 220;

      return {
        id: node.id,
        type: 'flowCard',
        position: { x: posX, y: posY },
        selected: node.id === selectedNodeId,
        data: {
          node,
          onSelectNode: (id: string) => {
            setSelectedNodeId(id);
            setSelectedEdgeId(null);
            if (isMobile) setMobileInspectorOpen(true);
          },
          onOpenConfig: (n: FlowNode) => {
            setSelectedNodeId(n.id);
            setConfigModalNode(n);
            setIsConfigModalOpen(true);
          },
        },
      };
    });

    setNodes(formattedNodes);
    setEdges(buildRfEdges(activeFlow.edges));

    // Centrar suavemente los nodos en el visor visible
    const timer = setTimeout(() => {
      reactFlow.fitView({ padding: 0.25, duration: 250 });
    }, 60);

    return () => clearTimeout(timer);
  }, [
    activeFlow?.id,
    activeFlow?.nodes.length,
    activeFlow?.edges.length,
    selectedNodeId,
    buildRfEdges,
    isMobile,
    reactFlow,
    setEdges,
    setNodes,
  ]);

  // Persistir la posición al soltar el nodo en el lienzo tras arrastrarlo
  const handleNodeDragStop = useCallback(
    (_event: any, rfNode: Node) => {
      if (!activeFlow) return;
      const nextNodes = activeFlow.nodes.map((n) =>
        n.id === rfNode.id ? { ...n, position: rfNode.position } : n
      );
      const nextFlow = { ...activeFlow, nodes: nextNodes };
      setDraftFlow(nextFlow);
      void persistDraftFlow(nextFlow, true);
    },
    [activeFlow, persistDraftFlow]
  );

  // Conectar dos nodos
  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!activeFlow || !connection.source || !connection.target) return;
      if (connection.source === connection.target) return;

      // Evitar conexiones duplicadas idénticas entre los mismos handles
      const exists = activeFlow.edges.some(
        (e) =>
          e.source === connection.source &&
          e.target === connection.target &&
          (e.sourceHandle ?? 'out') === (connection.sourceHandle ?? 'out')
      );
      if (exists) {
        toast.info('Esta conexión ya existe.');
        return;
      }

      const handle = connection.sourceHandle ?? 'out';
      const defaultLabel =
        handle === 'yes'
          ? 'Sí'
          : handle === 'no'
            ? 'No'
            : handle === 'on_buy'
              ? 'Botón Comprar'
              : handle === 'success'
                ? 'API OK'
                : handle === 'error'
                  ? 'Error API'
                  : undefined;

      const edgeId = `edge-${connection.source}-${connection.target}-${Date.now().toString(36)}`;
      const tone =
        handle === 'yes' || handle === 'on_buy' || handle === 'success'
          ? 'lime'
          : handle === 'no' || handle === 'error'
            ? 'destructive'
            : 'primary';

      const newEdge: FlowEdge = {
        id: edgeId,
        source: connection.source,
        target: connection.target,
        sourceHandle: handle,
        targetHandle: connection.targetHandle ?? undefined,
        label: defaultLabel,
        tone,
      };

      const strokeColor =
        tone === 'lime'
          ? 'var(--accent)'
          : tone === 'destructive'
            ? 'var(--destructive)'
            : 'var(--primary)';

      const rfEdge: Edge = {
        id: edgeId,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle ?? undefined,
        targetHandle: connection.targetHandle ?? undefined,
        label: defaultLabel,
        animated: true,
        style: {
          stroke: strokeColor,
          strokeWidth: 2.2,
        },
      };

      // 1. Inmediatamente actualizar la lista de conexiones en React Flow
      setEdges((eds) => addEdge(rfEdge, eds));

      // 2. Actualizar el bot en el estado local y persistir
      const nextFlow: AutomationFlow = {
        ...activeFlow,
        edges: [...activeFlow.edges, newEdge],
      };
      setDraftFlow(nextFlow);
      void persistDraftFlow(nextFlow, true);
      toast.success('Conexión agregada al bot.');
    },
    [activeFlow, persistDraftFlow, setEdges]
  );

  // Eliminar conexión
  const handleDeleteEdge = (edgeId: string) => {
    if (!activeFlow) return;
    const nextFlow: AutomationFlow = {
      ...activeFlow,
      edges: activeFlow.edges.filter((e) => e.id !== edgeId),
    };
    setSelectedEdgeId(null);
    setEdges((eds) => eds.filter((e) => e.id !== edgeId));
    setDraftFlow(nextFlow);
    void persistDraftFlow(nextFlow, true);
    toast.success('Conexión eliminada.');
  };

  // Auto-organizar el lienzo
  const handleAutoOrganizeCanvas = () => {
    if (!activeFlow) return;
    const organizedNodes = autoLayoutFlowNodes(activeFlow.nodes, activeFlow.edges);
    const nextFlow: AutomationFlow = {
      ...activeFlow,
      nodes: organizedNodes,
    };
    void persistDraftFlow(nextFlow, true);
    toast.success('Lienzo organizado automáticamente.');
  };

  // AGREGAR NODO Y ABRIR MODAL DE CONFIGURACIÓN AUTOMÁTICAMENTE (Requerimiento Urgente)
  const handleAddNode = useCallback(
    (type: FlowNodeType, dropPosition?: { x: number; y: number }) => {
      if (!activeFlow) return;
      const catalogMeta = NODE_TYPE_CATALOG.find((c) => c.type === type);
      const lastNode = selectedNode ?? activeFlow.nodes[activeFlow.nodes.length - 1];
      const newId = `node-${type}-${Date.now().toString(36)}`;

      const position = dropPosition ?? {
        x: (lastNode?.position.x ?? 60) + 320,
        y: (lastNode?.position.y ?? 100) + 20,
      };

      const newNode: FlowNode = {
        id: newId,
        type,
        orderIndex: activeFlow.nodes.length,
        position,
        title: catalogMeta?.defaultTitle ?? 'Nuevo Paso',
        subtitle: catalogMeta?.defaultSubtitle ?? 'Configurado en el bot',
        body: catalogMeta?.defaultBody ?? 'Mensaje o acción del nodo.',
      };

      // Si se añade con clic conectamos automáticamente al último nodo
      const autoEdge: FlowEdge | null =
        lastNode && !dropPosition
          ? {
              id: `e-${lastNode.id}-${newId}`,
              source: lastNode.id,
              target: newId,
              sourceHandle:
                lastNode.type === 'condition'
                  ? 'yes'
                  : lastNode.type === 'api_request'
                    ? 'success'
                    : lastNode.type === 'product_card'
                      ? 'on_buy'
                      : 'out',
              label:
                lastNode.type === 'condition'
                  ? 'Sí'
                  : lastNode.type === 'product_card'
                    ? 'Comprar'
                    : undefined,
            }
          : null;

      const nextFlow: AutomationFlow = {
        ...activeFlow,
        nodes: [...activeFlow.nodes, newNode],
        edges: autoEdge ? [...activeFlow.edges, autoEdge] : activeFlow.edges,
      };

      // 1. Actualizar el bot local y guardar
      setDraftFlow(nextFlow);
      setSelectedNodeId(newId);
      setSelectedEdgeId(null);
      if (autoEdge) {
        const autoRfEdge = buildRfEdges([autoEdge])[0];
        if (autoRfEdge) setEdges((eds) => addEdge(autoRfEdge, eds));
      }
      void persistDraftFlow(nextFlow, true);

      // 2. ¡ABRIR AUTOMÁTICAMENTE EL MODAL DE CONFIGURACIÓN DEL NODO!
      setConfigModalNode(newNode);
      setIsConfigModalOpen(true);

      toast.success(`Nodo "${newNode.title}" colocado en el lienzo. Configúralo ahora.`);
    },
    [activeFlow, selectedNode, persistDraftFlow]
  );

  // Actualizar un nodo desde el Modal de Configuración o Inspector
  const handleUpdateNode = (updatedNode: FlowNode) => {
    if (!activeFlow) return;
    const nextNodes = activeFlow.nodes.map((n) => (n.id === updatedNode.id ? updatedNode : n));
    const nextFlow: AutomationFlow = {
      ...activeFlow,
      triggerType:
        updatedNode.type === 'trigger' && updatedNode.triggerConfig?.triggerType
          ? updatedNode.triggerConfig.triggerType
          : activeFlow.triggerType,
      triggerKeywords:
        updatedNode.type === 'trigger' && updatedNode.triggerConfig?.keywords
          ? updatedNode.triggerConfig.keywords
          : activeFlow.triggerKeywords,
      nodes: nextNodes,
    };
    setDraftFlow(nextFlow);
    void persistDraftFlow(nextFlow, true);
    if (configModalNode?.id === updatedNode.id) {
      setConfigModalNode(updatedNode);
    }
  };

  const handleDeleteNode = (nodeId: string) => {
    if (!activeFlow) return;
    const target = activeFlow.nodes.find((n) => n.id === nodeId);
    if (target?.type === 'trigger') {
      toast.error('El Disparador es el inicio obligatorio del bot y no se puede eliminar.');
      return;
    }
    const nextNodes = activeFlow.nodes.filter((n) => n.id !== nodeId);
    const nextEdges = activeFlow.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
    const nextFlow: AutomationFlow = {
      ...activeFlow,
      nodes: nextNodes,
      edges: nextEdges,
    };
    setSelectedNodeId(nextNodes[0]?.id ?? null);
    if (configModalNode?.id === nodeId) {
      setIsConfigModalOpen(false);
      setConfigModalNode(null);
    }
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setDraftFlow(nextFlow);
    void persistDraftFlow(nextFlow, true);
    toast.success('Nodo eliminado del lienzo.');
  };

  const handleDuplicateNode = (node: FlowNode) => {
    if (!activeFlow) return;
    const copyId = `${node.id}-copy-${Date.now().toString(36)}`;
    const copyNode: FlowNode = {
      ...JSON.parse(JSON.stringify(node)),
      id: copyId,
      title: `${node.title} (Copia)`,
      position: { x: (node.position?.x ?? 80) + 60, y: (node.position?.y ?? 100) + 130 },
    };
    const nextFlow: AutomationFlow = {
      ...activeFlow,
      nodes: [...activeFlow.nodes, copyNode],
    };
    setSelectedNodeId(copyId);
    void persistDraftFlow(nextFlow, true);
    toast.success('Nodo duplicado.');
  };

  // Guardar cambios en el modal de Edición del Bot
  const handleSaveEditBot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFlow) return;
    if (!editName.trim()) {
      toast.error('El nombre del bot no puede estar vacío');
      return;
    }

    const kws = editKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const updated: AutomationFlow = {
      ...activeFlow,
      name: editName.trim(),
      description: editDescription.trim(),
      channels: editChannels.length ? editChannels : activeFlow.channels,
      triggerKeywords: kws.length ? kws : activeFlow.triggerKeywords,
    };

    await persistDraftFlow(updated);
    setEditBotModalOpen(false);
    toast.success(`Datos de "${updated.name}" actualizados.`);
  };

  // Crear un Bot desde plantilla
  const handleCreateFromTemplate = async (templateId: string) => {
    const tpl = BOT_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const created = tpl.createFlow(activeWorkspaceId);
    const saved = await saveFlow.mutateAsync(created);
    setSelectedFlowId(saved.id);
    setDraftFlow(saved);
    setSubTab('builder');
    toast.success(`Bot creado desde plantilla "${tpl.name}". ¡Puedes mover y editar cada nodo!`);
  };

  // Crear Bot nuevo personalizado
  const handleCreateCustomBot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBotName.trim()) {
      toast.error('Escribe un nombre para tu Bot');
      return;
    }
    const trigMeta = TRIGGER_CATALOG.find((t) => t.type === newBotTrigger);
    const kws = newBotKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const newFlow: AutomationFlow = {
      id: `flow-${Date.now()}`,
      workspaceId: activeWorkspaceId,
      name: newBotName.trim(),
      description: trigMeta?.description ?? 'Bot automatizado omnicanal.',
      channels: newBotChannels.length ? newBotChannels : ['whatsapp', 'instagram'],
      botChannels: [...newBotChannels, 'web_widget'],
      triggerType: newBotTrigger,
      triggerKeywords: kws,
      status: 'active',
      stats: { runs: 0, replies: 0, conversionPercent: 0 },
      updatedAtLabel: 'Recién creado',
      nodes: [
        {
          id: 'n-root-trigger',
          type: 'trigger',
          orderIndex: 0,
          position: { x: 40, y: 110 },
          title: trigMeta?.label ?? 'Inicio del Bot',
          subtitle: 'Disparador raíz obligatorio',
          body: `Activador: ${trigMeta?.label ?? newBotTrigger} (${kws.join(', ')})`,
          triggerConfig: {
            triggerType: newBotTrigger,
            keywords: kws,
            matchMode: 'contains',
          },
        },
        {
          id: 'n-welcome-msg',
          type: 'message',
          orderIndex: 1,
          position: { x: 370, y: 110 },
          title: 'Respuesta inicial del Bot',
          subtitle: 'Texto + variables pre-guardadas',
          body: '¡Hola {{cliente.nombre}}! Bienvenido a {{negocio.nombre}}. ¿Qué deseas consultar hoy?',
          quickReplies: ['Ver Productos', 'Nuestras Sucursales', 'Hablar con Agente'],
        },
      ],
      edges: [
        {
          id: 'e-root-1',
          source: 'n-root-trigger',
          target: 'n-welcome-msg',
          sourceHandle: 'out',
          label: 'Inicia',
        },
      ],
    };

    const saved = await saveFlow.mutateAsync(newFlow);
    setSelectedFlowId(saved.id);
    setDraftFlow(saved);
    setCreateBotModalOpen(false);
    setNewBotName('');
    toast.success(`Bot "${saved.name}" creado y activo.`);
  };

  // Formulario RHF+Zod para Variables Pre-guardadas
  const {
    register: regVar,
    handleSubmit: submitVar,
    reset: resetVar,
    formState: { errors: varErrors },
  } = useForm<BotVariableFormValues>({
    resolver: zodResolver(botVariableSchema),
    defaultValues: {
      key: 'descuento_especial',
      label: 'Descuento especial para clientes de redes',
      scope: 'global_presaved',
      valueType: 'text',
      defaultValue: '15% OFF pagando por Zelle o Pago Móvil',
      description: 'Se inyecta en cualquier nodo con {{descuento_especial}}',
    },
  });

  const handleStartCreateVariable = () => {
    setEditingVar(null);
    resetVar({
      key: '',
      label: '',
      scope: 'global_presaved',
      valueType: 'text',
      defaultValue: '',
      description: '',
    });
    setVarModalOpen(true);
  };

  const handleStartEditVariable = (v: BotVariable) => {
    setEditingVar(v);
    resetVar({
      key: v.key,
      label: v.label,
      scope: v.scope,
      valueType: v.valueType,
      defaultValue: v.defaultValue,
      description: v.description,
    });
    setVarModalOpen(true);
  };

  const onSaveVariable = async (values: BotVariableFormValues) => {
    await saveVariable.mutateAsync({
      id: editingVar ? editingVar.id : `var-${Date.now()}`,
      workspaceId: activeWorkspaceId,
      ...values,
    });
    setVarModalOpen(false);
    setEditingVar(null);
    resetVar();
    toast.success(
      editingVar
        ? `Variable {{${values.key}}} actualizada correctamente.`
        : `Variable {{${values.key}}} pre-guardada para todos tus bots.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Navegación superior del módulo Bots: Editor Visual | Plantillas 1-Clic | Variables Pre-guardadas */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('builder')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              subTab === 'builder'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            <GitBranch className="w-4 h-4" />
            <span>Mis Bots ({flows.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('domains')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              subTab === 'domains'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Bots por Dominio</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('templates')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              subTab === 'templates'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Plantillas de Bots ({BOT_TEMPLATES.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('variables')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              subTab === 'variables'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-background text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            <Braces className="w-4 h-4" />
            <span>Variables y Datos ({variables.length + SYSTEM_VARIABLE_CATALOG.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setSubTab('templates')}>
            <Sparkles className="w-4 h-4 text-primary" />
            <span>Usar Plantilla</span>
          </Button>
          <Button variant="accent" size="sm" onClick={() => setCreateBotModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>Nuevo Bot</span>
          </Button>
        </div>
      </Card>

      {/* ======================= PESTAÑA: BOTS POR DOMINIO Y ORIGEN WEB ======================= */}
      {subTab === 'domains' && <DomainBotsPanel flows={flows} />}

      {/* ======================= PESTAÑA 2: GALERÍA DE 8 PLANTILLAS 1-CLIC ======================= */}
      {subTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {BOT_TEMPLATES.map((tpl) => (
            <Card key={tpl.id} interactive className="flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="lila">{tpl.badgeLabel}</Badge>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    Inicio: {tpl.triggerType}
                  </span>
                </div>
                <h3 className="text-base font-bold font-display">{tpl.name}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{tpl.description}</p>
                <div className="space-y-1 pt-1">
                  {tpl.highlights.map((h) => (
                    <div key={h} className="text-[11px] text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  {tpl.channels.length} redes listas
                </span>
                <Button variant="accent" size="sm" onClick={() => handleCreateFromTemplate(tpl.id)}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear Bot de esta plantilla</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ======================= PESTAÑA 3: VARIABLES PRE-GUARDADAS Y ARRAYS ======================= */}
      {subTab === 'variables' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold font-display">
                  Variables y Datos del Negocio
                </h2>
                <p className="text-xs text-muted-foreground">
                  Valores que se cargan automáticamente en cualquier nodo de tus bots
                </p>
              </div>
              <Button variant="accent" size="sm" onClick={handleStartCreateVariable}>
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Variable</span>
              </Button>
            </div>

            <div className="space-y-2">
              {variables.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-xl bg-background border border-border flex items-start justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">{`{{${v.key}}}`}</span>
                      <Badge tone={v.valueType === 'array' ? 'lime' : 'soft'}>
                        {v.valueType === 'array'
                          ? 'CATÁLOGO'
                          : v.valueType === 'text'
                            ? 'TEXTO'
                            : v.valueType === 'number'
                              ? 'NÚMERO'
                              : 'ENLACE'}
                      </Badge>
                    </div>
                    <div className="text-xs font-semibold">{v.label}</div>
                    <div className="text-[11px] font-mono text-muted-foreground truncate">
                      Valor pre-guardado: {v.defaultValue}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      title="Ver contenido y token"
                      onClick={() => setViewingCustomVar(v)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-primary hover:text-primary/80"
                      title="Editar variable"
                      onClick={() => handleStartEditVariable(v)}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive/80"
                      title="Eliminar variable"
                      onClick={() => deleteVariable.mutate(v.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-6 space-y-3">
            <div>
              <h2 className="text-base font-bold font-display">
                Datos Automáticos del Negocio y Cliente
              </h2>
              <p className="text-xs text-muted-foreground">
                Inyectadas automáticamente por la plataforma en cada turno
              </p>
            </div>
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {SYSTEM_VARIABLE_CATALOG.map((sys) => (
                <div
                  key={sys.token}
                  className="p-2.5 rounded-xl bg-background border border-border flex items-start justify-between gap-2"
                >
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-primary">{sys.token}</span>
                      <Badge tone="soft">{sys.category}</Badge>
                    </div>
                    <div className="text-[11px] font-semibold">{sys.label}</div>
                    <p className="text-[10px] text-muted-foreground truncate">Ejemplo: {sys.example}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      title="Ver detalles y uso de esta variable"
                      onClick={() => setViewingSystemVar(sys)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                    <span className="text-[10px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      auto
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ======================= PESTAÑA 1: EDITOR VISUAL DE BOTS Y LIENZO ======================= */}
      {subTab === 'builder' && activeFlow && (
        <>
          {/* BARRA SUPERIOR UNIFICADA DEL BOT (COLAPSABLE, INICIA CONTRAÍDA) */}
          <Card padding="sm" className={`transition-all duration-200 ${botBarCollapsed ? 'py-2 space-y-0' : 'space-y-3'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-[240px] max-w-sm flex-1">
                <div className="w-8 h-8 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="relative flex-1">
                  <select
                    value={activeFlow.id}
                    onChange={(e) => {
                      const found = flows.find((f) => f.id === e.target.value);
                      if (found) {
                        setSelectedFlowId(found.id);
                        setDraftFlow(JSON.parse(JSON.stringify(found)) as AutomationFlow);
                        setSelectedNodeId(found.nodes[0]?.id ?? null);
                        setSelectedEdgeId(null);
                      }
                    }}
                    className="w-full rounded-xl bg-background border border-border px-3 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer shadow-xs truncate"
                  >
                    {flows.map((flow) => (
                      <option key={flow.id} value={flow.id}>
                        {flow.status === 'active' ? '🟢' : '⏸️'} {flow.name} ({flow.nodes.length} nodos)
                      </option>
                    ))}
                  </select>
                </div>
                {botBarCollapsed && (
                  <Badge tone={activeFlow.status === 'active' ? 'lime' : 'soft'} className="shrink-0 text-[10px] hidden sm:inline-flex">
                    {activeFlow.status === 'active' ? '🟢 Operativo' : '⏸️ Pausa'}
                  </Badge>
                )}
              </div>

              {/* Botones de Acción: Chat, Editar, Eliminar, Estado y Guardar */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsSimulatorOpen(true)}
                  className="font-bold border border-primary/30 relative h-8 px-2.5"
                  title="Abrir simulador en vivo"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-primary" />
                  <span>Chat</span>
                  <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                </Button>

                {!botBarCollapsed && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5"
                      onClick={() => setEditBotModalOpen(true)}
                      title="Editar nombre, descripción y canales del bot"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteConfirmOpen(true)}
                      disabled={flows.length <= 1}
                      title={flows.length <= 1 ? 'No puedes eliminar el único bot' : 'Eliminar este bot'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5"
                      onClick={async () => {
                        if (activeFlow.status !== 'active') {
                          const initial: Partial<Record<SocialChannelType, ChannelBotExecutionMode>> = {};
                          for (const ch of activeFlow.channels) {
                            const found = channelPolicies.find((p) => p.channel === ch);
                            initial[ch] = found?.executionMode ?? 'both';
                          }
                          setConsentDraftModes(initial);
                          setChannelConsentModalOpen(true);
                          return;
                        }
                        const res = await toggleFlow.mutateAsync(activeFlow.id);
                        setDraftFlow(res);
                        toast.success('Bot en pausa');
                      }}
                    >
                      {activeFlow.status === 'active' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                          <span className="text-primary font-bold">Activo</span>
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>En pausa</span>
                        </>
                      )}
                    </Button>

                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      title="Duplicar Bot"
                      onClick={async () => {
                        const copy = await duplicateFlow.mutateAsync(activeFlow.id);
                        setSelectedFlowId(copy.id);
                        setDraftFlow(copy);
                        toast.success(`Bot duplicado como "${copy.name}".`);
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                  </>
                )}

                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => void persistDraftFlow(activeFlow)}
                  className="font-bold shadow-sm h-8 px-3"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Bot</span>
                </Button>

                {/* Botón Contraer / Expandir */}
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => setBotBarCollapsed((prev) => !prev)}
                  title={botBarCollapsed ? 'Expandir barra de datos del bot' : 'Contraer barra de datos del bot'}
                  aria-expanded={!botBarCollapsed}
                >
                  {botBarCollapsed ? <ChevronDown className="w-4 h-4 text-primary" /> : <ChevronUp className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* Información consolidada del Bot (Oculta al contraer para máxima visibilidad del lienzo) */}
            {!botBarCollapsed && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-border/80">
                <div className="space-y-0.5 min-w-0 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold font-display text-foreground truncate">
                      {activeFlow.name}
                    </h2>
                    <Badge tone={activeFlow.status === 'active' ? 'lime' : 'soft'}>
                      {activeFlow.status === 'active' ? '🟢 Operativo' : '⏸️ En pausa'}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground font-medium">
                      · {TRIGGER_CATALOG.find((t) => t.type === activeFlow.triggerType)?.label ?? activeFlow.triggerType}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {activeFlow.description || 'Sin descripción configurada.'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeFlow.channels.map((ch) => {
                    const pol = channelPolicies.find((p) => p.channel === ch);
                    const modeLabel =
                      pol?.executionMode === 'aiposts_only'
                        ? 'Solo AIPosts'
                        : pol?.executionMode === 'worker_only'
                          ? 'Solo Worker'
                          : 'Ambos bots';
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => {
                          const initial: Partial<Record<SocialChannelType, ChannelBotExecutionMode>> = {};
                          for (const c of activeFlow.channels) {
                            const found = channelPolicies.find((p) => p.channel === c);
                            initial[c] = found?.executionMode ?? 'both';
                          }
                          setConsentDraftModes(initial);
                          setChannelConsentModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-2 py-0.5 hover:border-primary/50 transition cursor-pointer"
                        title="Configurar permisos de Bot Worker vs AIPosts para este canal"
                      >
                        <ChannelBadge channel={ch} compact />
                        <span className="text-[10px] font-semibold text-muted-foreground">
                          · {modeLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>

          {/* Barra contextual cuando se selecciona una Conexión */}
          {selectedEdge && (
            <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2 border-primary">
              <div className="flex items-center gap-2 text-xs">
                <Badge tone="lila">Conexión seleccionada</Badge>
                <span className="font-mono text-muted-foreground">
                  {selectedEdge.source} → {selectedEdge.target}
                </span>
                <Input
                  value={selectedEdge.label ?? ''}
                  onChange={(e) => {
                    const newLabel = e.target.value;
                    const nextEdges = activeFlow.edges.map((ed) =>
                      ed.id === selectedEdge.id ? { ...ed, label: newLabel } : ed
                    );
                    setDraftFlow({ ...activeFlow, edges: nextEdges });
                    setEdges((eds) =>
                      eds.map((ed) =>
                        ed.id === selectedEdge.id ? { ...ed, label: newLabel } : ed
                      )
                    );
                  }}
                  placeholder="Etiqueta (ej. Sí / No / Comprar)"
                  className="h-8 w-44 text-xs"
                />
              </div>
              <Button variant="danger" size="sm" onClick={() => handleDeleteEdge(selectedEdge.id)}>
                <Link2Off className="w-3.5 h-3.5" />
                <span>Eliminar conexión</span>
              </Button>
            </Card>
          )}

          {/* VISTA MÓVIL (/m) vs DESKTOP */}
          {isMobile ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Button variant="secondary" size="sm" onClick={() => handleAddNode('message')}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Nodo</span>
                </Button>
                <Button variant="accent" size="sm" onClick={() => setIsSimulatorOpen(true)}>
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Probar Chat</span>
                </Button>
              </div>
              {activeFlow.nodes.map((node, index, arr) => (
                <React.Fragment key={node.id}>
                  <Card padding="none" className="overflow-hidden">
                    <div className={`h-1.5 w-full ${NODE_ACCENT_BAR[node.type] ?? 'bg-primary'}`} />
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge tone={node.type === 'trigger' ? 'lila' : 'lime'}>
                          Paso {index + 1} · {NODE_BADGE_LABEL[node.type] ?? node.type}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedNodeId(node.id);
                            setConfigModalNode(node);
                            setIsConfigModalOpen(true);
                          }}
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Configurar</span>
                        </Button>
                      </div>
                      <h3 className="text-sm font-bold font-display">{node.title}</h3>
                      <p className="text-xs text-muted-foreground">{node.body}</p>
                    </div>
                  </Card>
                  {index < arr.length - 1 && (
                    <div className="flex justify-center">
                      <ArrowDown className="w-4 h-4 text-primary" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          ) : (
            /* VISTA DESKTOP: Barra Lateral de Nodos + Lienzo React Flow Robusto */
            <div className="space-y-4">
              <div className="flex items-stretch gap-4">
                {/* Barra lateral de nodos con Drag & Drop y Clic directo (Inicia contraída por defecto al cargar cada bot) */}
                <BotNodePalette key={activeFlow.id} onAddNode={(type) => handleAddNode(type)} />

                {/* Lienzo React Flow Expandido con renderizado verificado */}
                <FlowCanvasArea
                  nodes={nodes}
                  edges={edges}
                  nodeTypes={nodeTypes}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onConnect={handleConnect}
                  onNodeClick={(id) => {
                    setSelectedNodeId(id);
                    setSelectedEdgeId(null);
                  }}
                  onEdgeClick={(id) => {
                    setSelectedEdgeId(id);
                  }}
                  onNodeDragStop={handleNodeDragStop}
                  onDropNodeAtPosition={(type, pos) => handleAddNode(type, pos)}
                  onAutoOrganize={handleAutoOrganizeCanvas}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* ======================================================================== */}
      {/* MODAL DE CONFIGURACIÓN DE NODO (Requerimiento Urgente) */}
      {/* Se abre automáticamente al hacer clic/arrastrar un nodo o pulsar (⚙️) */}
      {/* ======================================================================== */}
      {configModalNode && (
        <ModalDialog
          open={isConfigModalOpen}
          maxWidth="2xl"
          title={`Configurar Nodo: ${configModalNode.title}`}
          subtitle={`Edita los textos, variables {{...}}, imagen y opciones de este paso (${NODE_BADGE_LABEL[configModalNode.type] ?? configModalNode.type})`}
          onClose={() => setIsConfigModalOpen(false)}
        >
          <div className="space-y-4">
            <BotNodeInspector
              node={configModalNode}
              allFlows={flows}
              products={products}
              branches={branches}
              variables={variables}
              agents={agents}
              onChangeNode={handleUpdateNode}
              onDeleteNode={handleDeleteNode}
              onDuplicateNode={handleDuplicateNode}
            />

            <div className="flex items-center justify-between pt-3 border-t border-border">
              {configModalNode.type !== 'trigger' ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDeleteNode(configModalNode.id)}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                  <span>Eliminar este nodo</span>
                </Button>
              ) : (
                <span className="text-[11px] text-muted-foreground font-mono">
                  Nodo raíz del bot
                </span>
              )}

              <Button
                variant="accent"
                size="sm"
                onClick={() => {
                  setIsConfigModalOpen(false);
                  toast.success(`Configuración de "${configModalNode.title}" guardada.`);
                }}
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                <span>Guardar Configuración</span>
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Modal de Permiso y Cesión de Canal (Bot Worker vs AIPosts vs Ambos) */}
      {channelConsentModalOpen && activeFlow && (
        <ModalDialog
          open={channelConsentModalOpen}
          onClose={() => setChannelConsentModalOpen(false)}
          title="Permisos de Bot por Canal"
          subtitle="Elige si cada canal usará solo AIPosts (desactivando el Bot Worker), ambos bots juntos o solo el Worker."
        >
          <div className="space-y-3 text-xs">
            {activeFlow.channels.map((ch) => {
              const mode = consentDraftModes[ch] ?? 'both';
              const channelLabel =
                ch === 'whatsapp'
                  ? 'WhatsApp (tiene Bot Worker Kalixto)'
                  : ch === 'instagram'
                    ? 'Instagram (DMs y Comentarios)'
                    : ch === 'facebook'
                      ? 'Facebook (Messenger y Comentarios)'
                      : ch;
              return (
                <div key={ch} className="p-3 rounded-xl bg-background border border-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{channelLabel}</span>
                    <ChannelBadge channel={ch} compact />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'aiposts_only',
                          title: 'Ceder a AIPosts',
                          desc: 'Desactiva Bot Worker',
                        },
                        {
                          id: 'both',
                          title: 'Usar ambos bots',
                          desc: 'AIPosts + Worker/IA',
                        },
                        {
                          id: 'worker_only',
                          title: 'Solo Bot Worker',
                          desc: 'Pausa flujos AIPosts',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConsentDraftModes((prev) => ({
                            ...prev,
                            [ch]: opt.id,
                          }))
                        }
                        className={`text-left p-2 rounded-xl border transition cursor-pointer ${
                          mode === opt.id
                            ? 'bg-secondary border-primary text-foreground'
                            : 'bg-card border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <div className="font-bold text-[11px]">{opt.title}</div>
                        <div className="text-[10px] opacity-80">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setChannelConsentModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={async () => {
                  try {
                    for (const ch of activeFlow.channels) {
                      const mode = consentDraftModes[ch] ?? 'both';
                      await saveChannelPolicy.mutateAsync({
                        channel: ch,
                        executionMode: mode,
                        grantedByUser: true,
                      });
                    }
                    if (activeFlow.status !== 'active') {
                      const res = await toggleFlow.mutateAsync(activeFlow.id);
                      setDraftFlow(res);
                    }
                    setChannelConsentModalOpen(false);
                    toast.success('Permisos de canal guardados y Bot AIPosts activado.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Error guardando permisos de canal');
                  }
                }}
              >
                Confirmar permisos y Activar Bot
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* ======================================================================== */}
      {/* SIMULADOR DESPLEGABLE EN SLIDE-OVER CON BOTÓN "X" */}
      {/* ======================================================================== */}
      {isSimulatorOpen && activeFlow && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-background/60 backdrop-blur-xs transition-opacity cursor-pointer"
            onClick={() => setIsSimulatorOpen(false)}
          />

          <div className="relative w-full max-w-md sm:max-w-lg h-full bg-card border-l border-border shadow-2xl z-10 flex flex-col p-4 animate-drawer-up sm:animate-fade-fast">
            <BotLiveSimulator
              activeFlow={activeFlow}
              allFlows={flows}
              products={products}
              branches={branches}
              paymentMethods={paymentMethods}
              variables={variables}
              agents={agents}
              onClose={() => setIsSimulatorOpen(false)}
              onSwitchFlow={(targetId) => {
                const found = flows.find((f) => f.id === targetId);
                if (found) {
                  setSelectedFlowId(found.id);
                  setDraftFlow(JSON.parse(JSON.stringify(found)) as AutomationFlow);
                }
              }}
              onOrderCreated={(ord) => createOrder.mutate(ord)}
            />
          </div>
        </div>
      )}

      {/* MODAL EDITAR DATOS DEL BOT */}
      {activeFlow && (
        <ModalDialog
          open={editBotModalOpen}
          title={`Editar Bot "${activeFlow.name}"`}
          subtitle="Modifica el nombre, descripción, palabras clave y canales habilitados"
          onClose={() => setEditBotModalOpen(false)}
        >
          <form onSubmit={handleSaveEditBot} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold mb-1">Nombre del Bot</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nombre del Bot"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Descripción del objetivo</label>
              <Textarea
                rows={2}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="¿Para qué sirve este bot?"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Palabras clave de activación (separadas por coma)</label>
              <Input
                value={editKeywords}
                onChange={(e) => setEditKeywords(e.target.value)}
                placeholder="PRECIO, CATÁLOGO, SUCURSALES"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Redes habilitadas para este bot</label>
              <div className="flex flex-wrap gap-2">
                {(['whatsapp', 'instagram', 'facebook', 'tiktok'] as SocialChannelType[]).map((ch) => {
                  const active = editChannels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() =>
                        setEditChannels((prev) =>
                          prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-secondary border-primary text-secondary-foreground'
                          : 'bg-background border-border text-muted-foreground'
                      }`}
                    >
                      {ch === 'whatsapp'
                        ? 'WhatsApp'
                        : ch === 'instagram'
                          ? 'Instagram'
                          : ch === 'facebook'
                            ? 'Facebook'
                            : 'TikTok'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setEditBotModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent">
                Guardar Cambios
              </Button>
            </div>
          </form>
        </ModalDialog>
      )}

      {/* Modal de Permiso y Cesión de Canal (Bot Worker vs AIPosts vs Ambos) */}
      {channelConsentModalOpen && activeFlow && (
        <ModalDialog
          open={channelConsentModalOpen}
          onClose={() => setChannelConsentModalOpen(false)}
          title="Permisos de Bot por Canal"
          subtitle="Elige si cada canal usará solo AIPosts (desactivando el Bot Worker), ambos bots juntos o solo el Worker."
        >
          <div className="space-y-3 text-xs">
            {activeFlow.channels.map((ch) => {
              const mode = consentDraftModes[ch] ?? 'both';
              const channelLabel =
                ch === 'whatsapp'
                  ? 'WhatsApp (tiene Bot Worker Kalixto)'
                  : ch === 'instagram'
                    ? 'Instagram (DMs y Comentarios)'
                    : ch === 'facebook'
                      ? 'Facebook (Messenger y Comentarios)'
                      : ch;
              return (
                <div key={ch} className="p-3 rounded-xl bg-background border border-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{channelLabel}</span>
                    <ChannelBadge channel={ch} compact />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'aiposts_only',
                          title: 'Ceder a AIPosts',
                          desc: 'Desactiva Bot Worker',
                        },
                        {
                          id: 'both',
                          title: 'Usar ambos bots',
                          desc: 'AIPosts + Worker/IA',
                        },
                        {
                          id: 'worker_only',
                          title: 'Solo Bot Worker',
                          desc: 'Pausa flujos AIPosts',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConsentDraftModes((prev) => ({
                            ...prev,
                            [ch]: opt.id,
                          }))
                        }
                        className={`text-left p-2 rounded-xl border transition cursor-pointer ${
                          mode === opt.id
                            ? 'bg-secondary border-primary text-foreground'
                            : 'bg-card border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <div className="font-bold text-[11px]">{opt.title}</div>
                        <div className="text-[10px] opacity-80">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setChannelConsentModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={async () => {
                  try {
                    for (const ch of activeFlow.channels) {
                      const mode = consentDraftModes[ch] ?? 'both';
                      await saveChannelPolicy.mutateAsync({
                        channel: ch,
                        executionMode: mode,
                        grantedByUser: true,
                      });
                    }
                    if (activeFlow.status !== 'active') {
                      const res = await toggleFlow.mutateAsync(activeFlow.id);
                      setDraftFlow(res);
                    }
                    setChannelConsentModalOpen(false);
                    toast.success('Permisos de canal guardados y Bot AIPosts activado.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Error guardando permisos de canal');
                  }
                }}
              >
                Confirmar permisos y Activar Bot
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* MODAL ELIMINAR BOT CON CONFIRMACIÓN POR NOMBRE */}
      {activeFlow && (
        <ModalDialog
          open={deleteConfirmOpen}
          title={`Eliminar bot "${activeFlow.name}"`}
          subtitle="Esta acción no se puede deshacer. Escribe el nombre exacto para confirmar."
          onClose={() => {
            setDeleteConfirmOpen(false);
            setDeleteTypedName('');
          }}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs space-y-1">
              <p className="font-bold">⚠️ Confirmación de Seguridad</p>
              <p>
                Para eliminar permanentemente el bot{' '}
                <strong>"{activeFlow.name}"</strong> y todas sus conexiones, escribe su nombre exacto a continuación:
              </p>
            </div>

            <div>
              <label className="block font-semibold mb-1">Escribe "{activeFlow.name}":</label>
              <Input
                value={deleteTypedName}
                onChange={(e) => setDeleteTypedName(e.target.value)}
                placeholder={activeFlow.name}
                className="font-mono text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setDeleteTypedName('');
                }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={deleteTypedName.trim() !== activeFlow.name.trim()}
                onClick={async () => {
                  await deleteFlow.mutateAsync(activeFlow.id);
                  const remaining = flows.filter((f) => f.id !== activeFlow.id);
                  if (remaining[0]) {
                    setSelectedFlowId(remaining[0].id);
                    setDraftFlow(remaining[0]);
                  }
                  setDeleteConfirmOpen(false);
                  setDeleteTypedName('');
                  toast.success(`Bot "${activeFlow.name}" eliminado correctamente.`);
                }}
              >
                Confirmar y Eliminar
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Modal de Permiso y Cesión de Canal (Bot Worker vs AIPosts vs Ambos) */}
      {channelConsentModalOpen && activeFlow && (
        <ModalDialog
          open={channelConsentModalOpen}
          onClose={() => setChannelConsentModalOpen(false)}
          title="Permisos de Bot por Canal"
          subtitle="Elige si cada canal usará solo AIPosts (desactivando el Bot Worker), ambos bots juntos o solo el Worker."
        >
          <div className="space-y-3 text-xs">
            {activeFlow.channels.map((ch) => {
              const mode = consentDraftModes[ch] ?? 'both';
              const channelLabel =
                ch === 'whatsapp'
                  ? 'WhatsApp (tiene Bot Worker Kalixto)'
                  : ch === 'instagram'
                    ? 'Instagram (DMs y Comentarios)'
                    : ch === 'facebook'
                      ? 'Facebook (Messenger y Comentarios)'
                      : ch;
              return (
                <div key={ch} className="p-3 rounded-xl bg-background border border-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{channelLabel}</span>
                    <ChannelBadge channel={ch} compact />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'aiposts_only',
                          title: 'Ceder a AIPosts',
                          desc: 'Desactiva Bot Worker',
                        },
                        {
                          id: 'both',
                          title: 'Usar ambos bots',
                          desc: 'AIPosts + Worker/IA',
                        },
                        {
                          id: 'worker_only',
                          title: 'Solo Bot Worker',
                          desc: 'Pausa flujos AIPosts',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConsentDraftModes((prev) => ({
                            ...prev,
                            [ch]: opt.id,
                          }))
                        }
                        className={`text-left p-2 rounded-xl border transition cursor-pointer ${
                          mode === opt.id
                            ? 'bg-secondary border-primary text-foreground'
                            : 'bg-card border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <div className="font-bold text-[11px]">{opt.title}</div>
                        <div className="text-[10px] opacity-80">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setChannelConsentModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={async () => {
                  try {
                    for (const ch of activeFlow.channels) {
                      const mode = consentDraftModes[ch] ?? 'both';
                      await saveChannelPolicy.mutateAsync({
                        channel: ch,
                        executionMode: mode,
                        grantedByUser: true,
                      });
                    }
                    if (activeFlow.status !== 'active') {
                      const res = await toggleFlow.mutateAsync(activeFlow.id);
                      setDraftFlow(res);
                    }
                    setChannelConsentModalOpen(false);
                    toast.success('Permisos de canal guardados y Bot AIPosts activado.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Error guardando permisos de canal');
                  }
                }}
              >
                Confirmar permisos y Activar Bot
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* MODAL CREAR NUEVO BOT */}
      <ModalDialog
        open={createBotModalOpen}
        title="Crear Nuevo Bot"
        subtitle="El disparador elegido será el inicio obligatorio de tu bot"
        onClose={() => setCreateBotModalOpen(false)}
      >
        <form onSubmit={handleCreateCustomBot} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1">Nombre del Bot</label>
            <Input
              value={newBotName}
              onChange={(e) => setNewBotName(e.target.value)}
              placeholder="Ej: Bot Consulta de Sucursales y Pedidos"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">
              Disparador de Inicio del Bot (Organizado por Categoría)
            </label>
            <select
              value={newBotTrigger}
              onChange={(e) => setNewBotTrigger(e.target.value as BotTriggerType)}
              className="w-full rounded-xl bg-background border border-border px-3 py-2.5 text-xs font-semibold"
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
          </div>

          <div>
            <label className="block font-semibold mb-1">Palabras clave o evento activador</label>
            <Input
              value={newBotKeywords}
              onChange={(e) => setNewBotKeywords(e.target.value)}
              placeholder="PRECIO, CATÁLOGO, DIRECCIÓN, COMPRAR"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Redes donde responderá este Bot</label>
            <div className="flex flex-wrap gap-2">
              {(['whatsapp', 'instagram', 'facebook', 'tiktok'] as SocialChannelType[]).map((ch) => {
                const active = newBotChannels.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() =>
                      setNewBotChannels((prev) =>
                        prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-secondary border-primary text-secondary-foreground'
                        : 'bg-background border-border text-muted-foreground'
                    }`}
                  >
                    {ch === 'whatsapp'
                      ? 'WhatsApp'
                      : ch === 'instagram'
                        ? 'Instagram'
                        : ch === 'facebook'
                          ? 'Facebook'
                          : 'TikTok'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="ghost" onClick={() => setCreateBotModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent">
              Crear y Abrir en Lienzo
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* MODAL NUEVA O EDITAR VARIABLE PRE-GUARDADA */}
      <ModalDialog
        open={varModalOpen}
        title={editingVar ? `Editar Variable {{${editingVar.key}}}` : 'Guardar Variable del Bot'}
        subtitle={
          editingVar
            ? 'Modifica los valores pre-guardados, tipo de dato o etiqueta descriptiva'
            : 'Podrás cargarla o devolverla en cualquier nodo usando {{clave}}'
        }
        onClose={() => {
          setVarModalOpen(false);
          setEditingVar(null);
        }}
      >
        <form onSubmit={submitVar(onSaveVariable)} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Clave (sin llaves)</label>
              <Input placeholder="ej: promo_viernes" {...regVar('key')} />
              {varErrors.key && <p className="text-destructive mt-1">{varErrors.key.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Tipo de variable</label>
              <select
                {...regVar('valueType')}
                className="w-full rounded-xl bg-background border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="text">Texto</option>
                <option value="number">Número</option>
                <option value="array">Lista / Catálogo de Productos</option>
                <option value="url">Enlace / Imagen URL</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Etiqueta descriptiva</label>
            <Input placeholder="Promoción especial de viernes" {...regVar('label')} />
          </div>
          <div>
            <label className="block font-semibold mb-1">Valor pre-guardado</label>
            <Textarea rows={3} {...regVar('defaultValue')} />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setVarModalOpen(false);
                setEditingVar(null);
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="accent">
              {editingVar ? 'Guardar Cambios' : 'Guardar Variable'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* MODAL VER VARIABLE PERSONALIZADA */}
      {viewingCustomVar && (
        <ModalDialog
          open={Boolean(viewingCustomVar)}
          title={`Variable: {{${viewingCustomVar.key}}}`}
          subtitle={viewingCustomVar.label}
          maxWidth="xl"
          onClose={() => setViewingCustomVar(null)}
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                  Token para inyectar en nodos
                </span>
                <div className="font-mono text-sm font-bold text-primary select-all">
                  {`{{${viewingCustomVar.key}}}`}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard.writeText(`{{${viewingCustomVar.key}}}`);
                  toast.success(`Token {{${viewingCustomVar.key}}} copiado al portapapeles.`);
                }}
              >
                <Copy className="w-3.5 h-3.5 mr-1" />
                <span>Copiar Token</span>
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-[10px] text-muted-foreground font-semibold">Tipo de Dato</span>
                <div className="font-bold text-xs mt-0.5">
                  {viewingCustomVar.valueType === 'array'
                    ? 'Catálogo / Lista'
                    : viewingCustomVar.valueType === 'text'
                      ? 'Texto'
                      : viewingCustomVar.valueType === 'number'
                        ? 'Número'
                        : 'Enlace'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-[10px] text-muted-foreground font-semibold">Alcance en Bots</span>
                <div className="font-bold text-xs mt-0.5">
                  {viewingCustomVar.scope === 'global_presaved' ? 'Todos los Bots' : 'Por Bot'}
                </div>
              </div>
            </div>

            {viewingCustomVar.description && (
              <div>
                <span className="text-[11px] font-semibold text-muted-foreground">Descripción:</span>
                <p className="mt-0.5 text-xs text-foreground">{viewingCustomVar.description}</p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Valor Pre-guardado / Contenido:
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[11px]"
                  onClick={() => {
                    void navigator.clipboard.writeText(viewingCustomVar.defaultValue);
                    toast.success('Valor copiado al portapapeles.');
                  }}
                >
                  <Copy className="w-3 h-3 mr-1" />
                  <span>Copiar Valor</span>
                </Button>
              </div>
              <pre className="p-3 rounded-xl bg-background border border-border font-mono text-xs overflow-x-auto max-h-56 whitespace-pre-wrap select-all">
                {viewingCustomVar.valueType === 'array'
                  ? (() => {
                      try {
                        return JSON.stringify(JSON.parse(viewingCustomVar.defaultValue), null, 2);
                      } catch {
                        return viewingCustomVar.defaultValue;
                      }
                    })()
                  : viewingCustomVar.defaultValue}
              </pre>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const target = viewingCustomVar;
                  setViewingCustomVar(null);
                  handleStartEditVariable(target);
                }}
              >
                <Edit3 className="w-3.5 h-3.5 mr-1" />
                <span>Editar Variable</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setViewingCustomVar(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Modal de Permiso y Cesión de Canal (Bot Worker vs AIPosts vs Ambos) */}
      {channelConsentModalOpen && activeFlow && (
        <ModalDialog
          open={channelConsentModalOpen}
          onClose={() => setChannelConsentModalOpen(false)}
          title="Permisos de Bot por Canal"
          subtitle="Elige si cada canal usará solo AIPosts (desactivando el Bot Worker), ambos bots juntos o solo el Worker."
        >
          <div className="space-y-3 text-xs">
            {activeFlow.channels.map((ch) => {
              const mode = consentDraftModes[ch] ?? 'both';
              const channelLabel =
                ch === 'whatsapp'
                  ? 'WhatsApp (tiene Bot Worker Kalixto)'
                  : ch === 'instagram'
                    ? 'Instagram (DMs y Comentarios)'
                    : ch === 'facebook'
                      ? 'Facebook (Messenger y Comentarios)'
                      : ch;
              return (
                <div key={ch} className="p-3 rounded-xl bg-background border border-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{channelLabel}</span>
                    <ChannelBadge channel={ch} compact />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'aiposts_only',
                          title: 'Ceder a AIPosts',
                          desc: 'Desactiva Bot Worker',
                        },
                        {
                          id: 'both',
                          title: 'Usar ambos bots',
                          desc: 'AIPosts + Worker/IA',
                        },
                        {
                          id: 'worker_only',
                          title: 'Solo Bot Worker',
                          desc: 'Pausa flujos AIPosts',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConsentDraftModes((prev) => ({
                            ...prev,
                            [ch]: opt.id,
                          }))
                        }
                        className={`text-left p-2 rounded-xl border transition cursor-pointer ${
                          mode === opt.id
                            ? 'bg-secondary border-primary text-foreground'
                            : 'bg-card border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <div className="font-bold text-[11px]">{opt.title}</div>
                        <div className="text-[10px] opacity-80">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setChannelConsentModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={async () => {
                  try {
                    for (const ch of activeFlow.channels) {
                      const mode = consentDraftModes[ch] ?? 'both';
                      await saveChannelPolicy.mutateAsync({
                        channel: ch,
                        executionMode: mode,
                        grantedByUser: true,
                      });
                    }
                    if (activeFlow.status !== 'active') {
                      const res = await toggleFlow.mutateAsync(activeFlow.id);
                      setDraftFlow(res);
                    }
                    setChannelConsentModalOpen(false);
                    toast.success('Permisos de canal guardados y Bot AIPosts activado.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Error guardando permisos de canal');
                  }
                }}
              >
                Confirmar permisos y Activar Bot
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* MODAL VER VARIABLE DE SISTEMA (GLOBAL) */}
      {viewingSystemVar && (
        <ModalDialog
          open={Boolean(viewingSystemVar)}
          title={`Variable Global: ${viewingSystemVar.token}`}
          subtitle={viewingSystemVar.label}
          maxWidth="lg"
          onClose={() => setViewingSystemVar(null)}
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-primary/10 border border-primary/20">
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                  Token del Sistema
                </span>
                <div className="font-mono text-sm font-bold text-primary select-all">
                  {viewingSystemVar.token}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard.writeText(viewingSystemVar.token);
                  toast.success(`Token ${viewingSystemVar.token} copiado.`);
                }}
              >
                <Copy className="w-3.5 h-3.5 mr-1" />
                <span>Copiar Token</span>
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-[10px] text-muted-foreground font-semibold">Categoría</span>
                <div className="font-bold text-xs mt-0.5">{viewingSystemVar.category}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-[10px] text-muted-foreground font-semibold">Inyección</span>
                <div className="font-bold text-xs text-primary mt-0.5">Automática en runtime</div>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-muted-foreground">Descripción del Dato:</span>
              <p className="mt-0.5 text-xs text-foreground">
                {viewingSystemVar.description ?? viewingSystemVar.label}
              </p>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-muted-foreground">Ejemplo de Valor Inyectado:</span>
              <div className="mt-1 p-2.5 rounded-xl bg-background border border-border font-mono text-xs text-foreground">
                {viewingSystemVar.example}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-secondary/30 border border-border text-muted-foreground text-[11px]">
              💡 <strong>Instrucciones de uso:</strong> Escribe{' '}
              <span className="font-mono font-bold text-primary">{viewingSystemVar.token}</span> en cualquier
              mensaje de texto, respuesta rápida, catálogo o prompt del Asistente IA para que sea reemplazado al
              instante por los datos reales del cliente o de la tienda.
            </div>

            <div className="flex justify-end pt-2 border-t border-border">
              <Button variant="secondary" size="sm" onClick={() => setViewingSystemVar(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Modal de Permiso y Cesión de Canal (Bot Worker vs AIPosts vs Ambos) */}
      {channelConsentModalOpen && activeFlow && (
        <ModalDialog
          open={channelConsentModalOpen}
          onClose={() => setChannelConsentModalOpen(false)}
          title="Permisos de Bot por Canal"
          subtitle="Elige si cada canal usará solo AIPosts (desactivando el Bot Worker), ambos bots juntos o solo el Worker."
        >
          <div className="space-y-3 text-xs">
            {activeFlow.channels.map((ch) => {
              const mode = consentDraftModes[ch] ?? 'both';
              const channelLabel =
                ch === 'whatsapp'
                  ? 'WhatsApp (tiene Bot Worker Kalixto)'
                  : ch === 'instagram'
                    ? 'Instagram (DMs y Comentarios)'
                    : ch === 'facebook'
                      ? 'Facebook (Messenger y Comentarios)'
                      : ch;
              return (
                <div key={ch} className="p-3 rounded-xl bg-background border border-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{channelLabel}</span>
                    <ChannelBadge channel={ch} compact />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'aiposts_only',
                          title: 'Ceder a AIPosts',
                          desc: 'Desactiva Bot Worker',
                        },
                        {
                          id: 'both',
                          title: 'Usar ambos bots',
                          desc: 'AIPosts + Worker/IA',
                        },
                        {
                          id: 'worker_only',
                          title: 'Solo Bot Worker',
                          desc: 'Pausa flujos AIPosts',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConsentDraftModes((prev) => ({
                            ...prev,
                            [ch]: opt.id,
                          }))
                        }
                        className={`text-left p-2 rounded-xl border transition cursor-pointer ${
                          mode === opt.id
                            ? 'bg-secondary border-primary text-foreground'
                            : 'bg-card border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <div className="font-bold text-[11px]">{opt.title}</div>
                        <div className="text-[10px] opacity-80">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setChannelConsentModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={async () => {
                  try {
                    for (const ch of activeFlow.channels) {
                      const mode = consentDraftModes[ch] ?? 'both';
                      await saveChannelPolicy.mutateAsync({
                        channel: ch,
                        executionMode: mode,
                        grantedByUser: true,
                      });
                    }
                    if (activeFlow.status !== 'active') {
                      const res = await toggleFlow.mutateAsync(activeFlow.id);
                      setDraftFlow(res);
                    }
                    setChannelConsentModalOpen(false);
                    toast.success('Permisos de canal guardados y Bot AIPosts activado.');
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Error guardando permisos de canal');
                  }
                }}
              >
                Confirmar permisos y Activar Bot
              </Button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* DRAWER MÓVIL INSPECTOR */}
      <BottomDrawer
        open={mobileInspectorOpen}
        title="Editar Nodo del Bot"
        onClose={() => setMobileInspectorOpen(false)}
      >
        {selectedNode && (
          <BotNodeInspector
            node={selectedNode}
            allFlows={flows}
            products={products}
            branches={branches}
            variables={variables}
            agents={agents}
            onChangeNode={handleUpdateNode}
            onDeleteNode={handleDeleteNode}
            onDuplicateNode={handleDuplicateNode}
          />
        )}
      </BottomDrawer>
    </div>
  );
};

// ========================================================================
// EXPORTACIÓN PRINCIPAL ENVOLVIENDO CON REACT FLOW PROVIDER PERMANENTE
// ========================================================================
export const FlowsModule: React.FC = () => {
  return (
    <ReactFlowProvider>
      <FlowsModuleContent />
    </ReactFlowProvider>
  );
};
