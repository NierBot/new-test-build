import type {
  PackFormula,
  PromoBundle,
  StockItem,
  Order,
  ManualLedgerEntry,
  LanguageCode,
} from '../types';

export const IMAGES = {
  bowlHeader: '/src/assets/images/granola_bowl_header_1795960763017.jpg',
  jarProduct: '/src/assets/images/granola_jar_product_1795960764910.jpg',
  rolledOats: '/src/assets/images/rolled_oats_1795960763649.jpg',
  rawHoney: '/src/assets/images/raw_honey_1795960764150.jpg',
  roastedAlmonds: '/src/assets/images/roasted_almonds_1795960764618.jpg',
  granolaPouch: '/src/assets/images/granola_pouch_1795960764850.jpg',
};

export function formatMAD(value: number, decimals = 2): string {
  const fixed = Number.isFinite(value) ? value : 0;
  const formatted =
    decimals === 0
      ? Math.round(fixed).toLocaleString('en-US')
      : fixed.toLocaleString('en-US', {
          minimumFractionDigits: fixed % 1 === 0 && decimals === 0 ? 0 : decimals,
          maximumFractionDigits: decimals,
        });
  return `${formatted} MAD`;
}

export function formatMADCompact(value: number): string {
  const fixed = Number.isFinite(value) ? value : 0;
  if (Math.abs(fixed % 1) < 0.005) {
    return `${Math.round(fixed).toLocaleString('en-US')} MAD`;
  }
  return `${fixed.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} MAD`;
}

export function formatStockQty(qty: number, unit: 'g' | 'pcs'): string {
  if (unit === 'pcs') {
    return `${Math.round(qty).toLocaleString('en-US')} pcs`;
  }
  if (Math.abs(qty) >= 1000) {
    const kg = qty / 1000;
    const str = Number.isInteger(kg) ? kg.toString() : kg.toFixed(2).replace(/\.?0+$/, '');
    return `${str} kg`;
  }
  return `${Math.round(qty).toLocaleString('en-US')} g`;
}

export function getUnitCost(item: StockItem): number {
  if (!item.supplierPackSize || item.supplierPackSize <= 0) return 0;
  return item.supplierPackCost / item.supplierPackSize;
}

export interface IngredientBreakdownRow {
  stockItem: StockItem;
  amountPerPack: number;
  totalRequired: number;
  batchCost: number;
  unitCost: number;
  packsOpened: number;
  leftoverInOpenedPack: number;
  stockAfterBatch: number;
  shortage: number;
  maxBuildableFromThis: number;
}

export interface PackSimulationResult {
  ingredientCostPerPack: number;
  totalCostPerPack: number;
  netProfitPerPack: number;
  grossMarginPct: number;
  batchRevenue: number;
  batchCost: number;
  batchProfit: number;
  maxBuildable: number;
  limitingItem: StockItem | null;
  breakdown: IngredientBreakdownRow[];
}

export function calculatePackMetrics(
  pack: PackFormula,
  stockItems: StockItem[],
  batchSize = 1
): PackSimulationResult {
  const stockMap = new Map(stockItems.map((s) => [s.id, s]));
  let ingredientCostPerPack = 0;
  let maxBuildable = Infinity;
  let limitingItem: StockItem | null = null;
  const breakdown: IngredientBreakdownRow[] = [];

  for (const ing of pack.ingredients) {
    const item = stockMap.get(ing.stockItemId);
    if (!item || ing.amountPerPack <= 0) continue;

    const unitCost = getUnitCost(item);
    const lineCostPerPack = ing.amountPerPack * unitCost;
    ingredientCostPerPack += lineCostPerPack;

    const totalRequired = ing.amountPerPack * batchSize;
    const batchCost = lineCostPerPack * batchSize;

    const packSize = item.supplierPackSize > 0 ? item.supplierPackSize : totalRequired || 1;
    const packsOpened = totalRequired > 0 ? Math.ceil(totalRequired / packSize) : 0;
    const leftoverInOpenedPack = packsOpened * packSize - totalRequired;
    const stockAfterBatch = item.quantity - totalRequired;
    const shortage = stockAfterBatch < 0 ? Math.abs(stockAfterBatch) : 0;
    const buildable = Math.floor(Math.max(0, item.quantity) / ing.amountPerPack);

    if (buildable < maxBuildable) {
      maxBuildable = buildable;
      limitingItem = item;
    }

    breakdown.push({
      stockItem: item,
      amountPerPack: ing.amountPerPack,
      totalRequired,
      batchCost,
      unitCost,
      packsOpened,
      leftoverInOpenedPack,
      stockAfterBatch,
      shortage,
      maxBuildableFromThis: buildable,
    });
  }

  if (maxBuildable === Infinity) maxBuildable = 0;

  const totalCostPerPack = ingredientCostPerPack + (pack.overheadPerPack || 0);
  const netProfitPerPack = pack.sellingPrice - totalCostPerPack;
  const grossMarginPct =
    pack.sellingPrice > 0 ? (netProfitPerPack / pack.sellingPrice) * 100 : 0;

  return {
    ingredientCostPerPack,
    totalCostPerPack,
    netProfitPerPack,
    grossMarginPct,
    batchRevenue: pack.sellingPrice * batchSize,
    batchCost: totalCostPerPack * batchSize,
    batchProfit: netProfitPerPack * batchSize,
    maxBuildable,
    limitingItem,
    breakdown,
  };
}

export interface PromoSimulationResult {
  regularPrice: number;
  savingsAmount: number;
  savingsPct: number;
  costPerBundle: number;
  profitPerBundle: number;
  isBelowCost: boolean;
  maxBuildable: number;
  limitingComponentName: string | null;
  totalPacksInBundle: number;
  batchCost: number;
  batchProfit: number;
  batchTotalPacks: number;
  limitingStockLeftAfterBatch: number | null;
  limitingStockUnit: 'g' | 'pcs' | null;
}

export function calculatePromoMetrics(
  promo: PromoBundle,
  packs: PackFormula[],
  stockItems: StockItem[],
  batchCount = 5
): PromoSimulationResult {
  const packMap = new Map(packs.map((p) => [p.id, p]));
  const stockMap = new Map(stockItems.map((s) => [s.id, s]));

  let regularPrice = 0;
  let costPerBundle = 0;
  let totalPacksInBundle = 0;

  // Aggregate total stock requirements per stockItemId for 1 bundle
  const reqPerStock = new Map<string, number>();

  for (const item of promo.items) {
    const pack = packMap.get(item.packId);
    if (!pack || item.quantity <= 0) continue;
    const metrics = calculatePackMetrics(pack, stockItems, 1);
    regularPrice += pack.sellingPrice * item.quantity;
    costPerBundle += metrics.totalCostPerPack * item.quantity;
    totalPacksInBundle += item.quantity;

    for (const ing of pack.ingredients) {
      reqPerStock.set(
        ing.stockItemId,
        (reqPerStock.get(ing.stockItemId) || 0) + ing.amountPerPack * item.quantity
      );
    }
  }

  if (promo.extraPackagingStockId && promo.extraPackagingQty && promo.extraPackagingQty > 0) {
    const pkg = stockMap.get(promo.extraPackagingStockId);
    if (pkg) {
      costPerBundle += getUnitCost(pkg) * promo.extraPackagingQty;
      regularPrice += getUnitCost(pkg) * promo.extraPackagingQty;
      reqPerStock.set(
        pkg.id,
        (reqPerStock.get(pkg.id) || 0) + promo.extraPackagingQty
      );
    }
  }

  let maxBuildable = Infinity;
  let limitingStock: StockItem | null = null;
  let limitingReqPerBundle = 0;

  for (const [stockId, qtyNeeded] of reqPerStock.entries()) {
    const stock = stockMap.get(stockId);
    if (!stock || qtyNeeded <= 0) continue;
    const possible = Math.floor(Math.max(0, stock.quantity) / qtyNeeded);
    if (possible < maxBuildable) {
      maxBuildable = possible;
      limitingStock = stock;
      limitingReqPerBundle = qtyNeeded;
    }
  }

  if (maxBuildable === Infinity) maxBuildable = 0;

  const savingsAmount = Math.max(0, regularPrice - promo.offerPrice);
  const savingsPct = regularPrice > 0 ? Math.round((savingsAmount / regularPrice) * 100) : 0;
  const profitPerBundle = promo.offerPrice - costPerBundle;

  const limitingStockLeftAfterBatch =
    limitingStock !== null
      ? Math.max(0, limitingStock.quantity - limitingReqPerBundle * batchCount)
      : null;

  return {
    regularPrice,
    savingsAmount,
    savingsPct,
    costPerBundle,
    profitPerBundle,
    isBelowCost: profitPerBundle < 0,
    maxBuildable,
    limitingComponentName: limitingStock?.name || null,
    totalPacksInBundle,
    batchCost: costPerBundle * batchCount,
    batchProfit: profitPerBundle * batchCount,
    batchTotalPacks: totalPacksInBundle * batchCount,
    limitingStockLeftAfterBatch,
    limitingStockUnit: limitingStock?.unit || null,
  };
}

export function buildOrderInstagramDM(order: Order, lang: LanguageCode): string {
  const itemLines = order.items.map((it) => `• ${it.quantity}× ${it.name}`).join('\n');
  if (lang === 'FR') {
    const stageText = order.stages.delivered
      ? 'livrée'
      : order.stages.packed
      ? 'emballée et prête pour la livraison'
      : order.stages.baking
      ? 'en cours de cuisson au four'
      : 'confirmée';
    return `Bonjour ${order.customerName} ! 🥣✨\nMerci pour votre commande ${order.orderNumber} chez Warda's Crunshy Granola :\n${itemLines}\nTotal : ${formatMADCompact(order.totalRevenue)}\nStatut : Votre commande est ${stageText} (${order.city}).`;
  }
  if (lang === 'AR') {
    return `مرحباً ${order.customerName}! 🥣✨\nشكراً لطلبك رقم ${order.orderNumber} من Warda's Crunshy Granola:\n${itemLines}\nالمجموع: ${formatMADCompact(order.totalRevenue)}\nالمدينة: ${order.city}`;
  }
  const stageText = order.stages.delivered
    ? 'delivered'
    : order.stages.packed
    ? 'packed and ready for delivery'
    : order.stages.baking
    ? 'freshly baking in the oven'
    : 'confirmed';
  return `Hi ${order.customerName}! 🥣✨\nThank you for your order ${order.orderNumber} with Warda's Crunshy Granola:\n${itemLines}\nTotal: ${formatMADCompact(order.totalRevenue)}\nUpdate: Your batch is ${stageText} (${order.city}).`;
}

export function buildPromoInstagramPost(
  promo: PromoBundle,
  metrics: PromoSimulationResult,
  lang: LanguageCode
): string {
  if (lang === 'FR') {
    return `✨ OFFRE SPÉCIALE : ${promo.name} ✨\n${promo.subtitle}\n💰 Prix promo : ${formatMADCompact(promo.offerPrice)} (au lieu de ${formatMADCompact(metrics.regularPrice)} — Économisez ${metrics.savingsPct}% !)\n📩 Commandez par DM dès maintenant !`;
  }
  if (lang === 'AR') {
    return `✨ عرض خاص: ${promo.name} ✨\n${promo.subtitle}\n💰 السعر: ${formatMADCompact(promo.offerPrice)} (بدلاً من ${formatMADCompact(metrics.regularPrice)} — وفر ${metrics.savingsPct}%!)\n📩 للطلب راسلونا عبر الرسائل الخاصة!`;
  }
  return `✨ SPECIAL BUNDLE: ${promo.name} ✨\n${promo.subtitle}\n🥣 Artisanal small-batch crunchy granola\n💰 Bundle Price: ${formatMADCompact(promo.offerPrice)} (Regular ${formatMADCompact(metrics.regularPrice)} — Save ${metrics.savingsPct}%!)\n📩 DM us to order fresh today!`;
}

export type LedgerPeriod = 'today' | '7d' | '30d' | 'all';

export function isWithinPeriod(isoDate: string, period: LedgerPeriod, referenceNow = new Date('2026-11-29T15:00:00Z')): boolean {
  if (period === 'all') return true;
  const date = new Date(isoDate);
  const diffMs = referenceNow.getTime() - date.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (period === 'today') {
    return date.toISOString().slice(0, 10) === referenceNow.toISOString().slice(0, 10);
  }
  if (period === '7d') return diffDays <= 7 && diffDays >= -1;
  if (period === '30d') return diffDays <= 30 && diffDays >= -1;
  return true;
}

export function computeLedgerSummary(
  orders: Order[],
  manualEntries: ManualLedgerEntry[],
  period: LedgerPeriod
) {
  const filteredOrders = orders.filter((o) => isWithinPeriod(o.createdAt, period));
  const filteredManual = manualEntries.filter((e) => isWithinPeriod(e.createdAt, period));

  const paidOrders = filteredOrders.filter((o) => o.stages.paid);
  const unpaidOrders = filteredOrders.filter((o) => !o.stages.paid);

  const orderRevenue = filteredOrders.reduce((sum, o) => sum + o.totalRevenue, 0);
  const orderCosts = filteredOrders.reduce((sum, o) => sum + o.totalCost, 0);

  const manualIncome = filteredManual
    .filter((e) => e.type === 'income')
    .reduce((sum, e) => sum + e.amount, 0);
  const manualExpenses = filteredManual
    .filter((e) => e.type === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);

  const paidOrderProfit = paidOrders.reduce(
    (sum, o) => sum + (o.totalRevenue - o.totalCost),
    0
  );
  const pendingProfit = unpaidOrders.reduce(
    (sum, o) => sum + (o.totalRevenue - o.totalCost),
    0
  );

  const collectedProfit = paidOrderProfit + manualIncome - manualExpenses;
  const totalRevenue = orderRevenue + manualIncome;
  const totalCosts = orderCosts + manualExpenses;

  return {
    collectedProfit,
    pendingProfit,
    totalRevenue,
    totalCosts,
    filteredOrders,
    filteredManual,
  };
}
