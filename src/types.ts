export type ScreenId =
  | 'home'
  | 'orders'
  | 'ledger'
  | 'stock'
  | 'more'
  | 'pack-calculator'
  | 'promos'
  | 'popularity'
  | 'stock-history';

export type LanguageCode = 'EN' | 'FR' | 'AR';
export type ThemeMode = 'light' | 'dark';

export type StockCategory = 'ingredient' | 'packaging';
export type StockUnit = 'g' | 'pcs';

export interface StockItem {
  id: string;
  name: string;
  category: StockCategory;
  unit: StockUnit;
  /** Quantity currently in stock (grams or pieces) */
  quantity: number;
  /** Minimum alert threshold (grams or pieces) */
  minThreshold: number;
  /** Supplier pack size (e.g. 5000g for 5kg bag, or 100 pcs) */
  supplierPackSize: number;
  /** Label for supplier pack (e.g. "5 kg pack", "1 kg jar", "100 pcs") */
  supplierPackLabel: string;
  /** Cost per supplier pack in MAD */
  supplierPackCost: number;
  image?: string;
}

export interface PackIngredient {
  stockItemId: string;
  amountPerPack: number;
}

export interface PackFormula {
  id: string;
  name: string;
  shortLabel: string;
  weightGrams: number;
  sellingPrice: number;
  overheadPerPack: number;
  image?: string;
  ingredients: PackIngredient[];
}

export interface PromoBundleItem {
  packId: string;
  quantity: number;
}

export interface PromoBundle {
  id: string;
  name: string;
  subtitle: string;
  offerPrice: number;
  extraPackagingStockId?: string;
  extraPackagingQty?: number;
  image?: string;
  items: PromoBundleItem[];
}

export interface OrderStages {
  baking: boolean;
  packed: boolean;
  delivered: boolean;
  paid: boolean;
}

export interface OrderLineItem {
  type: 'pack' | 'promo';
  refId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
}

export interface Order {
  id: string;
  orderNumber: string; // e.g. #W-101
  customerName: string;
  handle: string;
  city: string;
  createdAt: string; // ISO date string
  displayTime: string;
  totalRevenue: number;
  totalCost: number;
  stages: OrderStages;
  stockDeducted: boolean;
  items: OrderLineItem[];
  image?: string;
}

export interface ManualLedgerEntry {
  id: string;
  type: 'income' | 'expense';
  title: string;
  note: string;
  category: string;
  amount: number;
  createdAt: string; // ISO date string
  displayTime: string;
}

export interface StockHistoryEntry {
  id: string;
  stockItemId: string;
  stockItemName: string;
  unit: StockUnit;
  delta: number; // negative for deduction, positive for restock/restore
  reason: string;
  type: 'deduction' | 'restock' | 'restore' | 'adjustment';
  createdAt: string;
  displayTime: string;
}

export interface AppSettings {
  language: LanguageCode;
  theme: ThemeMode;
}

export interface AppDataState {
  stockItems: StockItem[];
  packs: PackFormula[];
  promos: PromoBundle[];
  orders: Order[];
  ledgerEntries: ManualLedgerEntry[];
  stockHistory: StockHistoryEntry[];
  settings: AppSettings;
}
