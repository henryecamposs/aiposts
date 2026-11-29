// Fecha y hora: 2026-11-29 07:32:00-04:00
// Motor Determinista de Grafos de Bots (BotGraphEngine) + Simulador Multi-Red + Memoria IA + Carrito + Auto-Layout

import type {
  AgentMember,
  ApiOutputFieldType,
  AutomationFlow,
  BotChannelType,
  BotInteractiveCard,
  BotSessionState,
  BotTriggerType,
  BotVariable,
  ChannelAdaptedPayload,
  ConditionRule,
  ContactCrmCategory,
  FlowEdge,
  FlowNode,
  PaymentMethodConfig,
  StoreBranch,
  StoreOrder,
  StoreProduct,
} from '../types/index.js';
import {
  INITIAL_AGENTS,
  INITIAL_BOT_VARIABLES,
  INITIAL_BRANCHES,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PRODUCTS,
} from '../data/bots-commerce-mocks.js';
import {
  adaptCatalogForChannel,
  buildOrderedTypedOutputs,
  normalizeCatalogCards,
  storeProductsToRawArray,
} from './channel-catalog-adapter.js';
import { formatCaracasTime } from './platform.js';

export interface SimulatedMessage {
  id: string;
  sender: 'user' | 'bot' | 'system';
  nodeId?: string;
  nodeType?: FlowNode['type'];
  text: string;
  mediaUrl?: string;
  quickReplies?: string[];
  tagAdded?: string;
  crmCategoryAdded?: ContactCrmCategory;
  cards?: BotInteractiveCard[];
  adaptedChannelPayload?: ChannelAdaptedPayload;
  orderedTypedOutputs?: Array<{ type: ApiOutputFieldType; label: string; value: string }>;
  assignedAgentName?: string;
  assignedDepartment?: string;
  createdOrder?: StoreOrder;
  switchedToBotName?: string;
  time: string;
}

export interface ExecuteBotTurnInput {
  flow: AutomationFlow;
  allFlows?: AutomationFlow[];
  session: BotSessionState;
  incomingText?: string;
  triggerOverride?: BotTriggerType;
  actionButtonPayload?: {
    actionType: 'add_to_cart' | 'buy_now' | 'goto_bot' | 'select_branch';
    productId?: string;
    branchId?: string;
    targetBotId?: string;
  };
  workspaceName?: string;
  contactName?: string;
  contactTags?: string[];
  contactCategories?: ContactCrmCategory[];
  products?: StoreProduct[];
  branches?: StoreBranch[];
  paymentMethods?: PaymentMethodConfig[];
  variables?: BotVariable[];
  agents?: AgentMember[];
}

export interface ExecuteBotTurnResult {
  messages: SimulatedMessage[];
  session: BotSessionState;
  activeFlow: AutomationFlow;
  createdOrder?: StoreOrder;
  crmCategoryApplied?: ContactCrmCategory;
  tagsApplied: string[];
}

export function createInitialBotSession(params: {
  workspaceId: string;
  botId: string;
  channel?: BotChannelType;
  variables?: BotVariable[];
  branches?: StoreBranch[];
}): BotSessionState {
  const {
    workspaceId,
    botId,
    channel = 'whatsapp',
    variables = INITIAL_BOT_VARIABLES,
    branches = INITIAL_BRANCHES,
  } = params;

  const initVars: Record<string, unknown> = {};
  for (const v of variables.filter((x) => x.workspaceId === workspaceId || x.workspaceId === 'ws-aipos')) {
    if (v.valueType === 'array' || v.valueType === 'json') {
      try {
        initVars[v.key] = JSON.parse(v.defaultValue);
      } catch {
        initVars[v.key] = v.defaultValue;
      }
    } else {
      initVars[v.key] = v.defaultValue;
    }
  }

  const wsBranches = branches.filter((b) => (b.workspaceId === workspaceId || b.workspaceId === 'ws-aipos') && b.active);
  const firstBranch = wsBranches[0] ?? null;

  return {
    sessionId: `sess-${Date.now().toString(36)}`,
    workspaceId,
    activeBotId: botId,
    channel,
    waitingNodeId: null,
    selectedBranchId: firstBranch?.id ?? null,
    variables: initVars,
    cart: [],
    conversationHistory: [],
    botPaused: false,
    visitedNodeIds: [],
  };
}

export function interpolateBotText(
  template: string,
  ctx: {
    session: BotSessionState;
    workspaceName?: string;
    contactName?: string;
    contactCategories?: ContactCrmCategory[];
    activeProduct?: StoreProduct;
    branches?: StoreBranch[];
    paymentMethods?: PaymentMethodConfig[];
  }
): string {
  if (!template) return '';
  const {
    session,
    workspaceName = 'AIPOS Suite',
    contactName = 'María González',
    contactCategories = ['vip', 'purchased'],
    activeProduct,
    branches = INITIAL_BRANCHES,
    paymentMethods = INITIAL_PAYMENT_METHODS,
  } = ctx;

  const wsBranches = branches.filter(
    (b) => (b.workspaceId === session.workspaceId || b.workspaceId === 'ws-aipos') && b.active
  );
  const selectedBranch =
    wsBranches.find((b) => b.id === session.selectedBranchId) ??
    wsBranches.find((b) =>
      String(session.variables['sucursal_elegida'] ?? '')
        .toLowerCase()
        .includes(b.city.toLowerCase())
    ) ??
    wsBranches[0];

  const prod = activeProduct ?? INITIAL_PRODUCTS[0];
  const branchStockQty =
    selectedBranch && prod?.branchStock?.[selectedBranch.id] !== undefined
      ? prod.branchStock[selectedBranch.id]
      : prod?.stock ?? 0;

  const cartQty = session.cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = session.cart.reduce((acc, item) => acc + item.priceUsd * item.quantity, 0);
  const cartSummary =
    session.cart.length > 0
      ? session.cart.map((i) => `${i.quantity}x ${i.name} ($${(i.priceUsd * i.quantity).toFixed(2)})`).join(' + ')
      : 'Sin artículos todavía';

  const activePayLabels = paymentMethods
    .filter((pm) => (pm.workspaceId === session.workspaceId || pm.workspaceId === 'ws-aipos') && pm.active)
    .map((pm) => pm.label)
    .join(', ');

  const lookup: Record<string, string> = {
    'negocio.nombre': workspaceName,
    'negocio.horario': String(session.variables['negocio.horario'] ?? 'Lun a Sáb 8:30 a. m. - 6:00 p. m.'),
    'sucursales.lista': wsBranches.map((b, i) => `${i + 1}. ${b.name} (${b.city})`).join('\n'),
    'sucursal.nombre': selectedBranch?.name ?? 'Sede Principal',
    'sucursal.direccion': selectedBranch?.address ?? 'Av. Francisco de Miranda, Caracas',
    'sucursal.horario': selectedBranch?.hours ?? '8:30 a. m. - 6:00 p. m.',
    'sucursal.maps': selectedBranch?.mapsUrl ?? 'https://maps.google.com',
    'sucursal.stock': `${branchStockQty} unidades disponibles en ${selectedBranch?.name ?? 'sede'}`,
    'pagos.metodos': activePayLabels || 'Pago Móvil, Zelle, Efectivo',
    'producto.nombre': prod?.name ?? 'Producto Destacado',
    'producto.sku': prod?.sku ?? 'SKU-001',
    'producto.precio': `$${(prod?.priceUsd ?? 49).toFixed(2)}`,
    'producto.stock': `${prod?.stock ?? 20} unidades`,
    'producto.sucursal.stock': `${branchStockQty} disp. en ${selectedBranch?.city ?? 'sucursal'}`,
    'producto.imagen': prod?.imageUrl ?? '',
    'producto.categoria': prod?.category ?? 'Catálogo General',
    'producto.valoracion': `${(prod?.rating ?? 4.9).toFixed(1)}`,
    'producto.posicion': `#${prod?.position ?? 1}`,
    'cliente.nombre': contactName,
    'cliente.categoria': contactCategories.join(', '),
    'cliente.productos_comprados': String(
      session.variables['cliente.productos_comprados'] ?? 'Licencia AIPOS Pro, Lector QR'
    ),
    ultima_respuesta: String(session.variables['ultima_respuesta'] ?? ''),
    'carrito.cantidad': String(cartQty),
    'carrito.total': `$${cartTotal.toFixed(2)}`,
    'carrito.resumen': cartSummary,
    'pedido.codigo': String(session.variables['pedido.codigo'] ?? 'ORD-2026-501'),
  };

  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, rawKey: string) => {
    const key = rawKey.trim();
    if (key in lookup) return lookup[key];
    const dyn = session.variables[key];
    if (Array.isArray(dyn)) return `[Array de ${dyn.length} ítems]`;
    if (dyn !== undefined && dyn !== null) return String(dyn);
    return `{{${key}}}`;
  });
}

export function evaluateConditionRule(
  rule: ConditionRule,
  session: BotSessionState,
  tags: string[],
  categories: ContactCrmCategory[]
): boolean {
  const rawVal =
    rule.variable === 'carrito.cantidad'
      ? session.cart.reduce((a, b) => a + b.quantity, 0)
      : session.variables[rule.variable] ?? session.variables['ultima_respuesta'] ?? '';
  const strVal = String(rawVal ?? '').toLowerCase();
  const target = String(rule.value ?? '').toLowerCase();

  switch (rule.operator) {
    case 'equals':
      return strVal === target;
    case 'not_equals':
      return strVal !== target;
    case 'contains':
      return strVal.includes(target);
    case 'gt':
      return Number(rawVal) > Number(rule.value);
    case 'lt':
      return Number(rawVal) < Number(rule.value);
    case 'exists':
      return Boolean(strVal && strVal !== 'false' && strVal !== 'null' && strVal !== 'undefined');
    case 'has_tag':
      return tags.some((t) => t.toLowerCase().includes(target));
    case 'has_crm_category':
      return categories.some((c) => c.toLowerCase() === target);
    default:
      return true;
  }
}

export function evaluateConditionNode(
  node: FlowNode,
  session: BotSessionState,
  tags: string[] = [],
  categories: ContactCrmCategory[] = []
): 'yes' | 'no' {
  const rules = node.conditionConfig?.rules ?? [];
  if (rules.length === 0) {
    const last = String(session.variables['ultima_respuesta'] ?? '').toLowerCase();
    if (last.includes('no') || last.includes('cancelar')) return 'no';
    return 'yes';
  }
  const logic = node.conditionConfig?.logic ?? 'AND';
  if (logic === 'OR') {
    return rules.some((r) => evaluateConditionRule(r, session, tags, categories)) ? 'yes' : 'no';
  }
  return rules.every((r) => evaluateConditionRule(r, session, tags, categories)) ? 'yes' : 'no';
}

function findNextNode(
  flow: AutomationFlow,
  currentNodeId: string,
  preferredHandle?: string
): FlowNode | undefined {
  const outgoing = flow.edges.filter((e) => e.source === currentNodeId);
  if (outgoing.length > 0) {
    const matchedEdge =
      (preferredHandle ? outgoing.find((e) => e.sourceHandle === preferredHandle) : undefined) ??
      (preferredHandle === 'yes'
        ? outgoing.find((e) => e.label?.toLowerCase().includes('sí') || e.label?.toLowerCase().includes('si'))
        : undefined) ??
      (preferredHandle === 'no'
        ? outgoing.find((e) => e.label?.toLowerCase().includes('no'))
        : undefined) ??
      outgoing[0];

    if (matchedEdge) {
      return flow.nodes.find((n) => n.id === matchedEdge.target);
    }
  }

  // Fallback secuencial para flujos simples sin handles explícitos
  if (preferredHandle === 'no') return undefined;
  const ordered = [...flow.nodes].sort((a, b) => a.orderIndex - b.orderIndex);
  const idx = ordered.findIndex((n) => n.id === currentNodeId);
  return idx >= 0 ? ordered[idx + 1] : undefined;
}

/**
 * Ejecuta un turno completo del motor de bots (100% determinista y agnóstico al DOM)
 */
export function executeBotTurn(input: ExecuteBotTurnInput): ExecuteBotTurnResult {
  const {
    flow,
    allFlows = [flow],
    incomingText = '',
    triggerOverride,
    actionButtonPayload,
    workspaceName = 'AIPOS Suite',
    contactName = 'María González',
    contactTags = ['VIP', 'Interesado'],
    contactCategories = ['vip', 'purchased'],
    products = INITIAL_PRODUCTS,
    branches = INITIAL_BRANCHES,
    paymentMethods = INITIAL_PAYMENT_METHODS,
    agents = INITIAL_AGENTS,
  } = input;

  const time = formatCaracasTime();
  const nextSession: BotSessionState = JSON.parse(JSON.stringify(input.session)) as BotSessionState;
  const messages: SimulatedMessage[] = [];
  const tagsApplied: string[] = [];
  let crmCategoryApplied: ContactCrmCategory | undefined;
  let createdOrder: StoreOrder | undefined;
  let currentFlow: AutomationFlow = flow;

  const wsProducts = products.filter(
    (p) => (p.workspaceId === currentFlow.workspaceId || p.workspaceId === 'ws-aipos') && p.active
  );
  const wsBranches = branches.filter(
    (b) => (b.workspaceId === currentFlow.workspaceId || b.workspaceId === 'ws-aipos') && b.active
  );

  // 1. Procesar acciones directas de botón (Agregar al carrito / Comprar ahora / Elegir sucursal / Ir a otro bot)
  if (actionButtonPayload) {
    if (actionButtonPayload.branchId) {
      const br = wsBranches.find((b) => b.id === actionButtonPayload.branchId);
      if (br) {
        nextSession.selectedBranchId = br.id;
        nextSession.variables['sucursal_elegida'] = br.name;
      }
    }

    if (
      (actionButtonPayload.actionType === 'add_to_cart' || actionButtonPayload.actionType === 'buy_now') &&
      actionButtonPayload.productId
    ) {
      const prod = wsProducts.find((p) => p.id === actionButtonPayload.productId) ?? wsProducts[0];
      if (prod) {
        const existing = nextSession.cart.find((c) => c.productId === prod.id);
        if (existing) {
          existing.quantity += 1;
        } else {
          nextSession.cart.push({
            productId: prod.id,
            sku: prod.sku,
            name: prod.name,
            priceUsd: prod.priceUsd,
            quantity: 1,
            imageUrl: prod.imageUrl,
            category: prod.category,
          });
        }
        messages.push({
          id: `sim-cart-add-${Date.now()}`,
          sender: 'bot',
          text: `🛒 Agregado al carrito: *${prod.name}* ($${prod.priceUsd.toFixed(2)}). Total actual: $${nextSession.cart
            .reduce((a, b) => a + b.priceUsd * b.quantity, 0)
            .toFixed(2)}.`,
          time,
        });
      }
    }

    if (
      (actionButtonPayload.actionType === 'buy_now' || actionButtonPayload.actionType === 'goto_bot') &&
      actionButtonPayload.targetBotId
    ) {
      const targetBot = allFlows.find((f) => f.id === actionButtonPayload.targetBotId);
      if (targetBot) {
        currentFlow = targetBot;
        nextSession.activeBotId = targetBot.id;
        nextSession.waitingNodeId = null;
        messages.push({
          id: `sim-switch-${Date.now()}`,
          sender: 'system',
          text: `↪️ Conectado automáticamente con "${targetBot.name}" conservando tu carrito y variables.`,
          switchedToBotName: targetBot.name,
          time,
        });
      }
    } else if (actionButtonPayload.actionType === 'add_to_cart') {
      return {
        messages,
        session: nextSession,
        activeFlow: currentFlow,
        tagsApplied,
      };
    }
  }

  const cleanText = incomingText.trim();
  if (cleanText) {
    nextSession.variables['ultima_respuesta'] = cleanText;
    nextSession.conversationHistory.push({
      role: 'user',
      text: cleanText,
      timestampIso: new Date().toISOString(),
    });
  }

  // 2. Determinar nodo de arranque (¿estábamos esperando respuesta en un user_input o iniciamos desde trigger?)
  let currentNode: FlowNode | undefined;

  if (nextSession.waitingNodeId) {
    const waitingNode = currentFlow.nodes.find((n) => n.id === nextSession.waitingNodeId);
    if (waitingNode && waitingNode.type === 'user_input') {
      const varName = waitingNode.userInputConfig?.variableName || 'respuesta_cliente';
      nextSession.variables[varName] = cleanText || 'Sede Caracas — Chacao';

      // Si era selector de sucursal, emparejar sede
      const matchedBranch = wsBranches.find(
        (b) =>
          cleanText.toLowerCase().includes(b.city.toLowerCase()) ||
          cleanText.toLowerCase().includes(b.name.toLowerCase())
      );
      if (matchedBranch) {
        nextSession.selectedBranchId = matchedBranch.id;
        nextSession.variables[varName] = matchedBranch.name;
      }

      nextSession.waitingNodeId = null;
      currentNode = findNextNode(currentFlow, waitingNode.id, 'out');
    }
  }

  if (!currentNode) {
    const triggerNode =
      currentFlow.nodes.find((n) => n.type === 'trigger') ??
      [...currentFlow.nodes].sort((a, b) => a.orderIndex - b.orderIndex)[0];

    if (!triggerNode) {
      return {
        messages: [
          {
            id: `sim-empty-${Date.now()}`,
            sender: 'bot',
            text: 'Este bot aún no tiene nodos configurados.',
            time,
          },
        ],
        session: nextSession,
        activeFlow: currentFlow,
        tagsApplied,
      };
    }

    // Verificar coincidencia de palabra clave solo cuando no es simulación de evento explícito ni salto de bot
    const keywords = triggerNode.triggerConfig?.keywords?.length
      ? triggerNode.triggerConfig.keywords
      : currentFlow.triggerKeywords;
    const tType = triggerNode.triggerConfig?.triggerType ?? currentFlow.triggerType;

    const isAutoEventTrigger =
      Boolean(triggerOverride) ||
      Boolean(actionButtonPayload) ||
      tType === 'whatsapp_welcome' ||
      tType === 'whatsapp_cart_checkout' ||
      tType === 'post_comment_or_like' ||
      tType === 'post_like_reaction' ||
      tType === 'new_follower' ||
      tType === 'bot_handoff' ||
      tType === 'incoming_webhook';

    const keywordMatched =
      isAutoEventTrigger ||
      keywords.length === 0 ||
      keywords.some((kw) => cleanText.toLowerCase().includes(kw.toLowerCase()));

    if (!keywordMatched) {
      return {
        messages: [
          {
            id: `sim-no-match-${Date.now()}`,
            sender: 'bot',
            text: `Para activar "${currentFlow.name}", escribe una de estas palabras: ${keywords
              .map((k) => `"${k.toUpperCase()}"`)
              .join(', ')} o usa los botones de simulación rápida arriba.`,
            time,
          },
        ],
        session: nextSession,
        activeFlow: currentFlow,
        tagsApplied,
      };
    }

    nextSession.visitedNodeIds.push(triggerNode.id);

    // Si es comentario o like a publicación específica y tiene respuesta pública automática
    if (triggerNode.triggerConfig?.autoPublicCommentReply) {
      messages.push({
        id: `sim-pub-reply-${Date.now()}`,
        sender: 'bot',
        nodeId: triggerNode.id,
        nodeType: 'trigger',
        text: `💬 [Respuesta automática en publicación ${
          triggerNode.triggerConfig.targetPostLabel ?? ''
        }]: ${interpolateBotText(triggerNode.triggerConfig.autoPublicCommentReply, {
          session: nextSession,
          workspaceName,
          contactName,
          contactCategories,
          branches: wsBranches,
          paymentMethods,
        })}`,
        time,
      });
    }

    currentNode = findNextNode(currentFlow, triggerNode.id, 'out');
  }

  // 3. Recorrer el grafo de forma determinista con límite anti-ciclos (máx 15 pasos por turno)
  let steps = 0;
  let activeProduct: StoreProduct | undefined = wsProducts[0];

  while (currentNode && steps < 15) {
    steps += 1;
    nextSession.visitedNodeIds.push(currentNode.id);

    const node = currentNode;

    if (node.type === 'message') {
      const text = interpolateBotText(node.body, {
        session: nextSession,
        workspaceName,
        contactName,
        contactCategories,
        activeProduct,
        branches: wsBranches,
        paymentMethods,
      });
      const btnLabels = (node.buttons ?? []).map((b) => b.label);
      const qReplies = [...(node.quickReplies ?? []), ...btnLabels].filter(
        (v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx
      );

      messages.push({
        id: `sim-${node.id}-${Date.now()}-${steps}`,
        sender: 'bot',
        nodeId: node.id,
        nodeType: node.type,
        text,
        mediaUrl: node.mediaUrl,
        quickReplies: qReplies.length > 0 ? qReplies : undefined,
        time,
      });
      currentNode = findNextNode(currentFlow, node.id, 'out');
      continue;
    }

    if (node.type === 'user_input') {
      const cfg = node.userInputConfig;
      let dynamicChoices = (cfg?.choices ?? []).map((c) => c.label);
      if (cfg?.validationType === 'branch_selector' || cfg?.branchOptionsFromStore) {
        dynamicChoices = wsBranches.map((b) => b.name);
      }

      const text = interpolateBotText(node.body || cfg?.prompt || 'Por favor indícanos tu respuesta:', {
        session: nextSession,
        workspaceName,
        contactName,
        contactCategories,
        activeProduct,
        branches: wsBranches,
        paymentMethods,
      });

      messages.push({
        id: `sim-${node.id}-${Date.now()}-${steps}`,
        sender: 'bot',
        nodeId: node.id,
        nodeType: node.type,
        text,
        quickReplies: dynamicChoices.length > 0 ? dynamicChoices : node.quickReplies,
        time,
      });

      // Detener el turno esperando la respuesta del cliente
      nextSession.waitingNodeId = node.id;
      break;
    }

    if (node.type === 'condition') {
      const branchResult = evaluateConditionNode(node, nextSession, contactTags, contactCategories);
      currentNode = findNextNode(currentFlow, node.id, branchResult);
      continue;
    }

    if (node.type === 'api_request') {
      const cfg = node.apiConfig;
      const saveVar = cfg?.saveToVariable || 'api_productos';
      let rawArray = storeProductsToRawArray(wsProducts);

      if (cfg?.storeCategoryFilter) {
        rawArray = rawArray.filter((item) =>
          String(item.category ?? '')
            .toLowerCase()
            .includes(cfg.storeCategoryFilter!.toLowerCase())
        );
      }
      if (cfg?.storeOnlyInStock) {
        rawArray = rawArray.filter((item) => Number(item.stock ?? 0) > 0);
      }

      nextSession.variables[saveVar] = rawArray;

      const mappings = cfg?.outputItemMapping ?? [
        { id: 'm1', order: 1, jsonPath: 'imageUrl', label: 'Imagen', fieldType: 'image' },
        { id: 'm2', order: 2, jsonPath: 'name', label: 'Producto', fieldType: 'text' },
        { id: 'm3', order: 3, jsonPath: 'priceUsd', label: 'Precio', fieldType: 'number' },
        { id: 'm4', order: 4, jsonPath: 'rating', label: 'Valoración', fieldType: 'rating' },
      ];
      const orderedTypedOutputs = buildOrderedTypedOutputs(rawArray, mappings);
      nextSession.variables[`${saveVar}_typed`] = orderedTypedOutputs;

      if (cfg?.emitItemsDirectly) {
        messages.push({
          id: `sim-api-${node.id}-${Date.now()}-${steps}`,
          sender: 'bot',
          nodeId: node.id,
          nodeType: 'api_request',
          text: `🔌 Respuesta API mapeada en variable array {{${saveVar}}} (${rawArray.length} elementos ordenados por posición):`,
          orderedTypedOutputs,
          time,
        });
      }

      currentNode = findNextNode(currentFlow, node.id, 'success');
      continue;
    }

    if (node.type === 'carousel') {
      const cfg = node.carouselConfig;
      const varName = cfg?.variableName || 'api_productos';
      const fromVar = nextSession.variables[varName];
      const rawItems: Record<string, unknown>[] =
        Array.isArray(fromVar) && fromVar.length > 0
          ? (fromVar as Record<string, unknown>[])
          : storeProductsToRawArray(wsProducts);

      const cards = normalizeCatalogCards({
        rawItems,
        config: cfg,
        branches: wsBranches,
      });

      const orderedTypedOutputs = nextSession.variables[`${varName}_typed`] as
        | Array<{ type: ApiOutputFieldType; label: string; value: string }>
        | undefined;

      const adapted = adaptCatalogForChannel({
        channel: nextSession.channel,
        cards,
        orderedTypedOutputs,
      });

      messages.push({
        id: `sim-carousel-${node.id}-${Date.now()}-${steps}`,
        sender: 'bot',
        nodeId: node.id,
        nodeType: 'carousel',
        text: adapted.headerText,
        cards: adapted.cards,
        adaptedChannelPayload: adapted,
        orderedTypedOutputs,
        time,
      });

      // El carrusel queda interactivo esperando que el usuario toque un producto o escriba
      break;
    }

    if (node.type === 'product_card') {
      const cfg = node.productCardConfig;
      const prod =
        wsProducts.find((p) => p.id === cfg?.productId) ??
        wsProducts.find((p) =>
          cleanText ? p.name.toLowerCase().includes(cleanText.toLowerCase()) : false
        ) ??
        wsProducts[0];

      activeProduct = prod;
      const selectedBranch =
        wsBranches.find((b) => b.id === (cfg?.branchIdForStock ?? nextSession.selectedBranchId)) ?? wsBranches[0];
      const branchQty =
        selectedBranch && prod?.branchStock?.[selectedBranch.id] !== undefined
          ? prod.branchStock[selectedBranch.id]
          : prod?.stock ?? 0;

      const card: BotInteractiveCard = {
        id: prod?.id ?? 'prod-card-1',
        productId: prod?.id,
        title: prod?.name ?? 'Producto Destacado',
        subtitle: `${prod?.category ?? 'Catálogo'} · Posición #${prod?.position ?? 1} · ${prod?.description ?? ''}`,
        priceUsd: prod?.priceUsd ?? 49,
        imageUrl: prod?.imageUrl,
        category: prod?.category,
        rating: prod?.rating ?? 4.9,
        stock: prod?.stock ?? 20,
        branchStockLabel: `${branchQty} disponibles en ${selectedBranch?.name ?? 'sucursal'}`,
        position: prod?.position ?? 1,
        primaryButtonLabel: cfg?.buyButtonLabel || 'Comprar ahora',
        primaryButtonAction: 'buy_now',
        secondaryButtonLabel: cfg?.enableAddToCart !== false ? 'Agregar al carrito' : undefined,
        targetBotId: cfg?.buyTargetBotId || 'flow-bot-compras',
      };

      messages.push({
        id: `sim-pcard-${node.id}-${Date.now()}-${steps}`,
        sender: 'bot',
        nodeId: node.id,
        nodeType: 'product_card',
        text: interpolateBotText(node.body, {
          session: nextSession,
          workspaceName,
          contactName,
          contactCategories,
          activeProduct: prod,
          branches: wsBranches,
          paymentMethods,
        }),
        cards: [card],
        time,
      });
      break;
    }

    if (node.type === 'ai_reply') {
      const cfg = node.aiConfig;
      const historyCount = nextSession.conversationHistory.length;
      const rawPrompt = cfg?.systemInstruction
        ? interpolateBotText(cfg.systemInstruction, {
            session: nextSession,
            workspaceName,
            contactName,
            contactCategories,
            activeProduct,
            branches: wsBranches,
            paymentMethods,
          })
        : '';

      let synthesized = interpolateBotText(node.body, {
        session: nextSession,
        workspaceName,
        contactName,
        contactCategories,
        activeProduct,
        branches: wsBranches,
        paymentMethods,
      });

      // Respuesta contextual inteligente basada en el System Instruction Prompt + Memoria + Catálogo + Sucursales
      const lowerIn = cleanText.toLowerCase();
      if (lowerIn.includes('direccion') || lowerIn.includes('dirección') || lowerIn.includes('sucursal')) {
        synthesized = `📍 Claro ${contactName}, tenemos ${wsBranches.length} sucursales activas:\n${wsBranches
          .map((b) => `• *${b.name}*: ${b.address} (${b.hours})`)
          .join('\n')}\n¿Cuál te queda más cerca para verificar el stock de esa sede?`;
      } else if (lowerIn.includes('catalogo') || lowerIn.includes('catálogo') || lowerIn.includes('producto')) {
        synthesized = `🛍️ En *${workspaceName}* tenemos disponibles hoy:\n${wsProducts
          .slice(0, 3)
          .map((p) => `• #${p.position} *${p.name}* — $${p.priceUsd.toFixed(2)} (★ ${p.rating} · Stock: ${p.stock})`)
          .join('\n')}\n¿Cuál deseas agregar a tu carrito?`;
      } else if (cfg?.keepConversationHistory && historyCount > 2) {
        const firstUserTurn = nextSession.conversationHistory.find((t) => t.role === 'user')?.text ?? '';
        synthesized = `${synthesized}\n\n🧠 *(Memoria activa · Turno #${historyCount} · Recordando tu consulta inicial sobre "${firstUserTurn}")*`;
      } else if (rawPrompt) {
        synthesized = `${synthesized}`;
      }

      if (cfg?.saveReplyToVariable) {
        nextSession.variables[cfg.saveReplyToVariable] = synthesized;
      }

      nextSession.conversationHistory.push({
        role: 'assistant',
        text: synthesized,
        timestampIso: new Date().toISOString(),
      });

      if (cfg?.maxHistoryTurns && nextSession.conversationHistory.length > cfg.maxHistoryTurns * 2) {
        nextSession.conversationHistory = nextSession.conversationHistory.slice(-cfg.maxHistoryTurns * 2);
      }

      messages.push({
        id: `sim-ai-${node.id}-${Date.now()}-${steps}`,
        sender: 'bot',
        nodeId: node.id,
        nodeType: 'ai_reply',
        text: synthesized,
        quickReplies: node.quickReplies,
        time,
      });

      currentNode = findNextNode(currentFlow, node.id, 'out');
      continue;
    }

    if (node.type === 'cart_checkout') {
      const cfg = node.cartConfig;
      // Si el carrito está vacío al probar checkout directo, pre-cargar el producto #1 para experiencia fluida
      if (nextSession.cart.length === 0) {
        const defaultProd = activeProduct ?? wsProducts[0];
        if (defaultProd) {
          nextSession.cart.push({
            productId: defaultProd.id,
            sku: defaultProd.sku,
            name: defaultProd.name,
            priceUsd: defaultProd.priceUsd,
            quantity: cfg?.quantity ?? 1,
            imageUrl: defaultProd.imageUrl,
            category: defaultProd.category,
          });
        }
      }

      const orderCode = `ORD-2026-${Math.floor(200 + Math.random() * 790)}`;
      nextSession.variables['pedido.codigo'] = orderCode;

      const selectedBranch =
        wsBranches.find((b) => b.id === nextSession.selectedBranchId) ?? wsBranches[0];
      const activePay =
        paymentMethods.find(
          (pm) => (pm.workspaceId === currentFlow.workspaceId || pm.workspaceId === 'ws-aipos') && pm.active
        ) ?? INITIAL_PAYMENT_METHODS[0];

      const totalUsd = nextSession.cart.reduce((acc, i) => acc + i.priceUsd * i.quantity, 0);

      if (cfg?.mode === 'checkout' || !cfg?.mode) {
        createdOrder = {
          id: `ord-${Date.now()}`,
          orderCode,
          workspaceId: currentFlow.workspaceId,
          contactName,
          contactHandle: '@cliente.chat',
          channel: nextSession.channel,
          items: [...nextSession.cart],
          totalUsd,
          deliveryType: 'branch_pickup',
          branchId: selectedBranch?.id,
          branchName: selectedBranch?.name,
          paymentMethodLabel: activePay?.label ?? 'Pago Móvil / Zelle',
          paymentReference: 'CONF-BOT',
          status: 'paid',
          createdAtLabel: `Hoy, ${time}`,
          createdAtIso: new Date().toISOString(),
        };
      }

      const bodyText = interpolateBotText(node.body, {
        session: nextSession,
        workspaceName,
        contactName,
        contactCategories,
        activeProduct,
        branches: wsBranches,
        paymentMethods,
      });

      const confirmText = cfg?.confirmationMessage
        ? `\n\n${interpolateBotText(cfg.confirmationMessage, {
            session: nextSession,
            workspaceName,
            contactName,
            contactCategories,
            activeProduct,
            branches: wsBranches,
            paymentMethods,
          })}`
        : '';

      messages.push({
        id: `sim-cart-${node.id}-${Date.now()}-${steps}`,
        sender: 'bot',
        nodeId: node.id,
        nodeType: 'cart_checkout',
        text: `${bodyText}${confirmText}`,
        createdOrder,
        time,
      });

      currentNode = findNextNode(currentFlow, node.id, 'confirmed');
      continue;
    }

    if (node.type === 'goto_bot') {
      const targetId = node.gotoBotConfig?.targetBotId;
      const targetBot = allFlows.find((f) => f.id === targetId && f.id !== currentFlow.id);
      if (targetBot) {
        currentFlow = targetBot;
        nextSession.activeBotId = targetBot.id;
        messages.push({
          id: `sim-goto-${node.id}-${Date.now()}-${steps}`,
          sender: 'system',
          nodeId: node.id,
          nodeType: 'goto_bot',
          text: `↪️ Saltando a "${targetBot.name}"...`,
          switchedToBotName: targetBot.name,
          time,
        });
        const targetTrigger =
          targetBot.nodes.find((n) => n.type === 'trigger') ??
          [...targetBot.nodes].sort((a, b) => a.orderIndex - b.orderIndex)[0];
        currentNode = targetTrigger ? findNextNode(targetBot, targetTrigger.id, 'out') : undefined;
        continue;
      }
      break;
    }

    if (node.type === 'assign_agent') {
      const cfg = node.assignAgentConfig;
      const dept = cfg?.department ?? 'ventas';
      const wsAgents = agents.filter(
        (a) => a.workspaceId === currentFlow.workspaceId || a.workspaceId === 'ws-aipos'
      );
      const deptAgents = wsAgents.filter((a) => a.department === dept);
      const chosen =
        (cfg?.agentId ? wsAgents.find((a) => a.id === cfg.agentId) : undefined) ??
        deptAgents.sort((a, b) => a.activeChatsCount - b.activeChatsCount)[0] ??
        wsAgents[0];

      nextSession.botPaused = cfg?.pauseBot ?? true;
      nextSession.assignedAgentName = chosen?.fullName ?? 'Henry Campos';
      nextSession.assignedDepartment = dept;

      const handoffText = interpolateBotText(cfg?.handoffMessage || node.body, {
        session: nextSession,
        workspaceName,
        contactName,
        contactCategories,
        activeProduct,
        branches: wsBranches,
        paymentMethods,
      });

      messages.push({
        id: `sim-agent-${node.id}-${Date.now()}-${steps}`,
        sender: 'bot',
        nodeId: node.id,
        nodeType: 'assign_agent',
        text: `👩‍💻 *Agente asignado: ${nextSession.assignedAgentName} (${dept.toUpperCase()})*\n${handoffText}`,
        assignedAgentName: nextSession.assignedAgentName,
        assignedDepartment: dept,
        time,
      });

      currentNode = findNextNode(currentFlow, node.id, 'out');
      continue;
    }

    if (node.type === 'action' || node.type === 'action_tag' || node.type === 'delay') {
      const cfg = node.actionConfig;
      const tagToApply = cfg?.tagName ?? node.tagToAdd;

      if (cfg?.actionKind === 'set_variable' && cfg.variableName) {
        nextSession.variables[cfg.variableName] = interpolateBotText(cfg.variableValue ?? '', {
          session: nextSession,
          workspaceName,
          contactName,
          contactCategories,
          activeProduct,
          branches: wsBranches,
          paymentMethods,
        });
      }

      if (cfg?.actionKind === 'show_variable' && cfg.variableName) {
        const val = nextSession.variables[cfg.variableName];
        messages.push({
          id: `sim-var-${node.id}-${Date.now()}-${steps}`,
          sender: 'bot',
          nodeId: node.id,
          nodeType: 'action',
          text: `📌 *${cfg.variableName}:* ${
            typeof val === 'object' ? JSON.stringify(val) : String(val ?? 'Sin valor')
          }`,
          time,
        });
      }

      if (cfg?.crmCategory) {
        crmCategoryApplied = cfg.crmCategory;
      }

      if (tagToApply) {
        tagsApplied.push(tagToApply);
        messages.push({
          id: `sim-tag-${node.id}-${Date.now()}-${steps}`,
          sender: 'bot',
          nodeId: node.id,
          nodeType: node.type,
          text: crmCategoryApplied
            ? `Cliente clasificado en CRM como "${crmCategoryApplied.toUpperCase()}" y etiquetado "${tagToApply}".`
            : `Cliente guardado automáticamente en "${tagToApply}".`,
          tagAdded: tagToApply,
          crmCategoryAdded: crmCategoryApplied,
          time,
        });
      }

      currentNode = findNextNode(currentFlow, node.id, 'out');
      continue;
    }

    currentNode = findNextNode(currentFlow, node.id, 'out');
  }

  return {
    messages,
    session: nextSession,
    activeFlow: currentFlow,
    createdOrder,
    crmCategoryApplied,
    tagsApplied,
  };
}

/**
 * Organizador automático jerárquico del lienzo (Auto-Layout izquierda -> derecha sin solapamientos)
 */
export function autoLayoutFlowNodes(nodes: FlowNode[], edges: FlowEdge[]): FlowNode[] {
  if (nodes.length === 0) return [];
  const levels = new Map<string, number>();
  const trigger = nodes.find((n) => n.type === 'trigger') ?? nodes[0];
  levels.set(trigger.id, 0);

  const queue: string[] = [trigger.id];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currLevel = levels.get(curr) ?? 0;
    const children = edges.filter((e) => e.source === curr).map((e) => e.target);
    for (const childId of children) {
      if (!levels.has(childId)) {
        levels.set(childId, currLevel + 1);
        queue.push(childId);
      }
    }
  }

  let maxLevel = Math.max(0, ...Array.from(levels.values()));
  for (const n of nodes) {
    if (!levels.has(n.id)) {
      maxLevel += 1;
      levels.set(n.id, maxLevel);
    }
  }

  const byLevel = new Map<number, FlowNode[]>();
  for (const n of nodes) {
    const lv = levels.get(n.id) ?? 0;
    const list = byLevel.get(lv) ?? [];
    list.push(n);
    byLevel.set(lv, list);
  }

  const horizontalGap = 330;
  const verticalGap = 215;

  return nodes.map((node, index) => {
    const lv = levels.get(node.id) ?? index;
    const siblings = byLevel.get(lv) ?? [node];
    const rowIdx = siblings.findIndex((s) => s.id === node.id);
    const totalHeight = (siblings.length - 1) * verticalGap;
    const startY = Math.max(40, 160 - totalHeight / 2);

    return {
      ...node,
      orderIndex: lv,
      position: {
        x: 40 + lv * horizontalGap,
        y: Math.round(startY + rowIdx * verticalGap),
      },
    };
  });
}

/**
 * Función de compatibilidad con pruebas previas y llamada rápida sin sesión externa
 */
export function runFlowSimulation(
  flow: AutomationFlow,
  incomingText: string,
  channel: BotChannelType = 'whatsapp'
): SimulatedMessage[] {
  const session = createInitialBotSession({
    workspaceId: flow.workspaceId,
    botId: flow.id,
    channel,
  });
  const result = executeBotTurn({
    flow,
    session,
    incomingText,
  });
  return result.messages;
}
