// Fecha y hora: 2026-11-29 07:31:10-04:00
// Plugin Local: Adaptador Multi-Red de Catálogos y Variables Array (Instagram, WhatsApp, Facebook, Web Widget)

import type {
  ApiOutputFieldMapping,
  ApiOutputFieldType,
  BotChannelType,
  BotInteractiveCard,
  CarouselConfig,
  ChannelAdaptedPayload,
  StoreBranch,
  StoreProduct,
} from '../types/index.js';

export function resolveJsonPath(obj: unknown, path: string): unknown {
  if (!path || path === '.' || path === '$') return obj;
  const parts = path.split('.').map((p) => p.trim()).filter(Boolean);
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return cur;
}

/**
 * Mapea un array proveniente de una API o Tienda según el orden y tipo (image | text | number | url | rating)
 * indicado por el usuario en el nodo api_request
 */
export function buildOrderedTypedOutputs(
  items: Record<string, unknown>[],
  mappings: ApiOutputFieldMapping[]
): Array<{ type: ApiOutputFieldType; label: string; value: string }> {
  const sortedMappings = [...mappings].sort((a, b) => a.order - b.order);
  const output: Array<{ type: ApiOutputFieldType; label: string; value: string }> = [];

  for (const item of items.slice(0, 6)) {
    for (const m of sortedMappings) {
      const rawVal = resolveJsonPath(item, m.jsonPath) ?? item[m.jsonPath];
      if (rawVal === undefined || rawVal === null || rawVal === '') continue;

      let formatted = String(rawVal);
      if (m.fieldType === 'number') {
        const num = Number(rawVal);
        formatted = Number.isFinite(num) ? `$${num.toFixed(2)}` : String(rawVal);
      } else if (m.fieldType === 'rating') {
        const num = Number(rawVal);
        formatted = Number.isFinite(num) ? `${num.toFixed(1)} ★` : `${rawVal} ★`;
      }

      output.push({
        type: m.fieldType,
        label: m.label,
        value: formatted,
      });
    }
  }

  return output;
}

/**
 * Convierte productos de Tienda o elementos de una Variable Array del sistema en tarjetas normalizadas
 */
export function normalizeCatalogCards(params: {
  rawItems: Record<string, unknown>[];
  config?: CarouselConfig;
  branches?: StoreBranch[];
}): BotInteractiveCard[] {
  const { rawItems, config, branches = [] } = params;
  const max = config?.maxItems ?? 6;
  const fm = config?.fieldMap ?? {
    title: 'name',
    subtitle: 'description',
    price: 'priceUsd',
    imageUrl: 'imageUrl',
    rating: 'rating',
    stock: 'stock',
    category: 'category',
  };

  const sorted = [...rawItems].sort((a, b) => {
    const posA = Number(a.position ?? 999);
    const posB = Number(b.position ?? 999);
    return posA - posB;
  });

  return sorted.slice(0, max).map((item, idx) => {
    const id = String(item.id ?? item.sku ?? `card-${idx + 1}`);
    const title = String(item[fm.title] ?? item.name ?? item.title ?? `Producto #${idx + 1}`);
    const subtitle = String(item[fm.subtitle] ?? item.description ?? item.subtitle ?? '');
    const rawPrice = item[fm.price] ?? item.priceUsd ?? item.price;
    const priceUsd = rawPrice !== undefined ? Number(rawPrice) : undefined;
    const imageUrl = String(item[fm.imageUrl] ?? item.imageUrl ?? item.image ?? '');
    const category = String(item[fm.category ?? 'category'] ?? item.category ?? 'General');
    const rawRating = item[fm.rating ?? 'rating'] ?? item.rating;
    const rating = rawRating !== undefined ? Number(rawRating) : 4.8;
    const rawStock = item[fm.stock ?? 'stock'] ?? item.stock;
    const stock = rawStock !== undefined ? Number(rawStock) : undefined;
    const position = item.position !== undefined ? Number(item.position) : idx + 1;

    let branchStockLabel: string | undefined;
    const branchStockObj = item.branchStock as Record<string, number> | undefined;
    if (branchStockObj && typeof branchStockObj === 'object') {
      if (config?.branchIdForStock && branchStockObj[config.branchIdForStock] !== undefined) {
        const br = branches.find((b) => b.id === config.branchIdForStock);
        branchStockLabel = `${branchStockObj[config.branchIdForStock]} disp. en ${br?.name ?? 'sucursal'}`;
      } else {
        const parts = Object.entries(branchStockObj)
          .slice(0, 2)
          .map(([bId, qty]) => {
            const br = branches.find((b) => b.id === bId);
            return `${br ? br.city : bId}: ${qty}`;
          });
        if (parts.length > 0) branchStockLabel = `Stock sedes: ${parts.join(' · ')}`;
      }
    }

    return {
      id,
      productId: String(item.id ?? id),
      title,
      subtitle,
      priceUsd: Number.isFinite(priceUsd) ? priceUsd : undefined,
      imageUrl: imageUrl || undefined,
      category,
      rating: Number.isFinite(rating) ? rating : 4.8,
      stock: Number.isFinite(stock) ? stock : undefined,
      branchStockLabel,
      position,
      primaryButtonLabel: config?.primaryButtonLabel ?? 'Comprar ahora',
      primaryButtonAction: config?.primaryButtonAction ?? 'buy_now',
      secondaryButtonLabel: 'Agregar al carrito',
      targetBotId: config?.targetBuyBotId ?? 'flow-bot-compras',
    };
  });
}

/**
 * Plugin Adaptador Multi-Red:
 * Formatea la misma variable array o catálogo de Tienda de manera nativa distinta para
 * Instagram, WhatsApp, Facebook Messenger y Web Widget
 */
export function adaptCatalogForChannel(params: {
  channel: BotChannelType;
  cards: BotInteractiveCard[];
  orderedTypedOutputs?: Array<{ type: ApiOutputFieldType; label: string; value: string }>;
}): ChannelAdaptedPayload {
  const { channel, cards, orderedTypedOutputs } = params;

  if (channel === 'whatsapp') {
    return {
      channel: 'whatsapp',
      presentationKind: 'whatsapp_interactive_list',
      headerText: `📋 Catálogo Interactivo WhatsApp (${cards.length} opciones con stock verificado)`,
      protocolSummary:
        'Formato nativo WhatsApp: Interactive List Message + bloques secuenciales Imagen/Precio con máximo 3 botones CTA por mensaje.',
      cards: cards.map((c) => ({
        ...c,
        title: `${c.position ? `#${c.position} ` : ''}${c.title}`,
        subtitle: `${c.priceUsd !== undefined ? `$${c.priceUsd.toFixed(2)}` : ''} · ★ ${c.rating ?? 4.9} · ${
          c.branchStockLabel ?? `Stock: ${c.stock ?? 0}`
        }`,
      })),
      orderedTypedOutputs,
    };
  }

  if (channel === 'instagram') {
    return {
      channel: 'instagram',
      presentationKind: 'instagram_generic_carousel',
      headerText: `✨ Carrusel Deslizable Instagram DM (${Math.min(cards.length, 10)} tarjetas 1:1)`,
      protocolSummary:
        'Formato nativo Instagram: Generic Template Carousel horizontal (relación 1:1, máx. 10 tarjetas con botones Postback Comprar / Carrito).',
      cards: cards.slice(0, 10),
      orderedTypedOutputs,
    };
  }

  if (channel === 'facebook') {
    return {
      channel: 'facebook',
      presentationKind: 'facebook_messenger_carousel',
      headerText: `💬 Galería Messenger (${cards.length} productos disponibles)`,
      protocolSummary:
        'Formato nativo Facebook Messenger: Generic Template con imagen destacada, categoría, valoración y botones Postback + Web URL.',
      cards,
      orderedTypedOutputs,
    };
  }

  return {
    channel: 'web_widget',
    presentationKind: 'web_rich_catalog_grid',
    headerText: `🛍️ Tienda en Vivo (${cards.length} productos · Compra directa en el chat)`,
    protocolSummary:
      'Formato nativo Web Widget: Tarjetas ricas con stock desglosado por sucursal, valoración ★, posición y carrito instantáneo.',
    cards,
    orderedTypedOutputs,
  };
}

export function storeProductsToRawArray(products: StoreProduct[]): Record<string, unknown>[] {
  return [...products]
    .filter((p) => p.active)
    .sort((a, b) => a.position - b.position)
    .map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      description: p.description,
      priceUsd: p.priceUsd,
      stock: p.stock,
      branchStock: p.branchStock,
      category: p.category,
      imageUrl: p.imageUrl,
      rating: p.rating,
      position: p.position,
    }));
}
