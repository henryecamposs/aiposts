// Fecha y hora: 2026-11-29 07:33:45-04:00
// Motor de Estadísticas Analíticas del CRM de Clientes (Clasificación, LTV, Productos Comprados, En Camino y Bloqueados)

import type { Contact, ContactCrmCategory, CrmAnalyticsSummary } from '../types/index.js';

export function computeCrmAnalytics(contacts: Contact[]): CrmAnalyticsSummary {
  const breakdown: Record<ContactCrmCategory, number> = {
    lead: 0,
    purchased: 0,
    vip: 0,
    order_in_transit: 0,
    difficult: 0,
    wholesale: 0,
    blocked: 0,
  };

  let purchasedContactsCount = 0;
  let inTransitContactsCount = 0;
  let difficultContactsCount = 0;
  let blockedContactsCount = 0;
  let vipContactsCount = 0;
  let totalRevenueUsd = 0;
  let totalOrdersCount = 0;

  const productAgg = new Map<
    string,
    { productId: string; productName: string; totalUnits: number; totalRevenueUsd: number }
  >();

  for (const c of contacts) {
    const cats = new Set<ContactCrmCategory>(c.crmCategories ?? ['lead']);
    if (c.isBlocked) cats.add('blocked');
    if ((c.purchasedProducts ?? []).length > 0) cats.add('purchased');

    for (const cat of cats) {
      breakdown[cat] = (breakdown[cat] ?? 0) + 1;
    }

    if (cats.has('purchased')) purchasedContactsCount += 1;
    if (cats.has('order_in_transit')) inTransitContactsCount += 1;
    if (cats.has('difficult')) difficultContactsCount += 1;
    if (cats.has('blocked') || c.isBlocked) blockedContactsCount += 1;
    if (cats.has('vip')) vipContactsCount += 1;

    for (const item of c.purchasedProducts ?? []) {
      const lineTotal = item.quantity * item.unitPriceUsd;
      totalRevenueUsd += lineTotal;
      totalOrdersCount += 1;
      const prev = productAgg.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        totalUnits: 0,
        totalRevenueUsd: 0,
      };
      prev.totalUnits += item.quantity;
      prev.totalRevenueUsd += lineTotal;
      productAgg.set(item.productId, prev);
    }
  }

  const totalContacts = contacts.length;
  const purchasedConversionPercent =
    totalContacts > 0 ? Math.round((purchasedContactsCount / totalContacts) * 100) : 0;
  const averageTicketUsd =
    purchasedContactsCount > 0 ? Math.round((totalRevenueUsd / purchasedContactsCount) * 100) / 100 : 0;

  const topPurchasedProducts = Array.from(productAgg.values())
    .sort((a, b) => b.totalRevenueUsd - a.totalRevenueUsd)
    .slice(0, 5);

  return {
    totalContacts,
    purchasedContactsCount,
    purchasedConversionPercent,
    inTransitContactsCount,
    difficultContactsCount,
    blockedContactsCount,
    vipContactsCount,
    totalRevenueUsd: Math.round(totalRevenueUsd * 100) / 100,
    averageTicketUsd,
    categoryBreakdown: breakdown,
    topPurchasedProducts,
  };
}
