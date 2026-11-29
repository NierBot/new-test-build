import { useState, type ReactNode } from 'react';
import type {
  ManualLedgerEntry,
  Order,
  OrderLineItem,
  PackFormula,
  PromoBundle,
  PromoBundleItem,
  StockCategory,
  StockItem,
  StockUnit,
} from '../types';
import {
  IMAGES,
  calculatePackMetrics,
  calculatePromoMetrics,
  formatMADCompact,
  formatStockQty,
} from '../utils/calculations';

function SheetBackdrop({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-xs p-0 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-t-3xl md:rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant shadow-xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="md:hidden w-10 h-1.5 bg-light-outline-variant dark:bg-dark-outline-variant rounded-full mx-auto mt-3 mb-1 shrink-0" />
        <header className="px-5 py-3.5 border-b border-light-outline-variant/50 dark:border-dark-outline-variant flex items-center justify-between gap-3 shrink-0">
          <h2 className="font-headline text-[22px] font-semibold text-espresso dark:text-dark-on-surface">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-oat-cream/60"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </header>
        <div className="p-5 overflow-y-auto flex flex-col gap-4">{children}</div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. New Order Modal                                                         */
/* -------------------------------------------------------------------------- */
export function NewOrderModal({
  packs,
  promos,
  stockItems,
  nextOrderNumber,
  initialPackId,
  initialPackQty,
  onClose,
  onCreateOrder,
}: {
  packs: PackFormula[];
  promos: PromoBundle[];
  stockItems: StockItem[];
  nextOrderNumber: string;
  initialPackId?: string;
  initialPackQty?: number;
  onClose: () => void;
  onCreateOrder: (order: Omit<Order, 'id' | 'createdAt' | 'displayTime'>, deductNow: boolean) => void;
}) {
  const [customerName, setCustomerName] = useState('');
  const [handle, setHandle] = useState('@');
  const [city, setCity] = useState('Casablanca');
  const [deductNow, setDeductNow] = useState(false);

  const [packCounts, setPackCounts] = useState<Record<string, number>>(() => {
    if (initialPackId) {
      return { [initialPackId]: initialPackQty || 1 };
    }
    return packs[0] ? { [packs[0].id]: 1 } : {};
  });
  const [promoCounts, setPromoCounts] = useState<Record<string, number>>({});

  const lineItems: OrderLineItem[] = [];
  for (const p of packs) {
    const qty = packCounts[p.id] || 0;
    if (qty > 0) {
      const m = calculatePackMetrics(p, stockItems, 1);
      lineItems.push({
        type: 'pack',
        refId: p.id,
        name: p.name,
        quantity: qty,
        unitPrice: p.sellingPrice,
        unitCost: m.totalCostPerPack,
      });
    }
  }
  for (const pr of promos) {
    const qty = promoCounts[pr.id] || 0;
    if (qty > 0) {
      const m = calculatePromoMetrics(pr, packs, stockItems, 1);
      lineItems.push({
        type: 'promo',
        refId: pr.id,
        name: pr.name,
        quantity: qty,
        unitPrice: pr.offerPrice,
        unitCost: m.costPerBundle,
      });
    }
  }

  const totalRevenue = lineItems.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  const totalCost = lineItems.reduce((s, it) => s + it.unitCost * it.quantity, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || lineItems.length === 0) return;
    const cleanHandle = handle.trim().startsWith('@')
      ? handle.trim()
      : `@${handle.trim() || 'customer'}`;
    onCreateOrder(
      {
        orderNumber: nextOrderNumber,
        customerName: customerName.trim(),
        handle: cleanHandle,
        city: city.trim() || 'Casablanca',
        totalRevenue,
        totalCost,
        stages: { baking: true, packed: false, delivered: false, paid: false },
        stockDeducted: false,
        items: lineItems,
        image: IMAGES.jarProduct,
      },
      deductNow
    );
    onClose();
  };

  return (
    <SheetBackdrop title={`New Order (${nextOrderNumber})`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Customer Name *
            </span>
            <input
              type="text"
              required
              placeholder="e.g. Amina Benjelloun"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-toasted-almond"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Instagram Handle
            </span>
            <input
              type="text"
              placeholder="@handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-toasted-almond"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              City
            </span>
            <input
              type="text"
              placeholder="Casablanca"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-toasted-almond"
            />
          </label>
        </div>

        {/* Select Solo Packs */}
        <div className="flex flex-col gap-2">
          <p className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Granola Packs
          </p>
          <div className="flex flex-col gap-1.5">
            {packs.map((p) => {
              const qty = packCounts[p.id] || 0;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 border border-light-outline-variant/50 dark:border-dark-outline-variant"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-espresso dark:text-dark-on-surface truncate">
                      {p.shortLabel}
                    </p>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {formatMADCompact(p.sellingPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPackCounts((prev) => ({
                          ...prev,
                          [p.id]: Math.max(0, (prev[p.id] || 0) - 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 text-espresso dark:text-dark-primary font-semibold"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-[13px] font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPackCounts((prev) => ({
                          ...prev,
                          [p.id]: (prev[p.id] || 0) + 1,
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Select Promo Bundles */}
        <div className="flex flex-col gap-2">
          <p className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Promo Bundles
          </p>
          <div className="flex flex-col gap-1.5">
            {promos.map((pr) => {
              const qty = promoCounts[pr.id] || 0;
              return (
                <div
                  key={pr.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 border border-light-outline-variant/50 dark:border-dark-outline-variant"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-espresso dark:text-dark-on-surface truncate">
                      {pr.name}
                    </p>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {formatMADCompact(pr.offerPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPromoCounts((prev) => ({
                          ...prev,
                          [pr.id]: Math.max(0, (prev[pr.id] || 0) - 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 text-espresso dark:text-dark-primary font-semibold"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-[13px] font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPromoCounts((prev) => ({
                          ...prev,
                          [pr.id]: (prev[pr.id] || 0) + 1,
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-[13px] text-light-on-surface dark:text-dark-on-surface cursor-pointer">
          <input
            type="checkbox"
            checked={deductNow}
            onChange={(e) => setDeductNow(e.target.checked)}
            className="rounded border-light-outline text-espresso focus:ring-toasted-almond"
          />
          <span>Deduct ingredient &amp; packaging stock immediately</span>
        </label>

        <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
          <div>
            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Order Total ({lineItems.length} items)
            </p>
            <p className="font-title text-[18px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface">
              {formatMADCompact(totalRevenue)}{' '}
              <span className="text-[12px] text-light-success dark:text-dark-success">
                (+{formatMADCompact(totalRevenue - totalCost)} est.)
              </span>
            </p>
          </div>
          <button
            type="submit"
            disabled={!customerName.trim() || lineItems.length === 0}
            className="min-h-[42px] px-5 py-2.5 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[13px] disabled:opacity-40 hover:bg-roasted-cocoa transition-colors"
          >
            Create Order
          </button>
        </div>
      </form>
    </SheetBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Manual Ledger Entry Modal                                               */
/* -------------------------------------------------------------------------- */
export function ManualLedgerModal({
  onClose,
  onAddEntry,
}: {
  onClose: () => void;
  onAddEntry: (entry: Omit<ManualLedgerEntry, 'id' | 'createdAt' | 'displayTime'>) => void;
}) {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Marketing');
  const [amount, setAmount] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!title.trim() || !Number.isFinite(num) || num <= 0) return;
    onAddEntry({
      type,
      title: title.trim(),
      category: category.trim() || (type === 'income' ? 'Sales' : 'Operations'),
      note: `Manual ${type} • ${category.trim() || 'Kitchen'}`,
      amount: num,
    });
    onClose();
  };

  return (
    <SheetBackdrop title="Add Ledger Entry" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setType('expense');
              setCategory('Marketing');
            }}
            className={`min-h-[40px] rounded-full text-[12px] font-semibold transition-colors ${
              type === 'expense'
                ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant'
            }`}
          >
            Expense (-)
          </button>
          <button
            type="button"
            onClick={() => {
              setType('income');
              setCategory('Walk-up sales');
            }}
            className={`min-h-[40px] rounded-full text-[12px] font-semibold transition-colors ${
              type === 'income'
                ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant'
            }`}
          >
            Income (+)
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Title *
          </span>
          <input
            type="text"
            required
            placeholder={type === 'expense' ? 'e.g. Instagram Ads' : 'e.g. Weekend Market Stall'}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Amount (MAD) *
            </span>
            <input
              type="number"
              required
              min="1"
              step="0.5"
              placeholder="200"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[14px] tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Note / Category
            </span>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
            />
          </label>
        </div>

        <button
          type="submit"
          className="mt-1 min-h-[44px] rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[14px] hover:bg-roasted-cocoa transition-colors"
        >
          Save Entry
        </button>
      </form>
    </SheetBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Modify Stock Quantity Modal                                             */
/* -------------------------------------------------------------------------- */
export function ModifyStockModal({
  stockItems,
  initialStockId,
  onClose,
  onModifyStock,
}: {
  stockItems: StockItem[];
  initialStockId?: string;
  onClose: () => void;
  onModifyStock: (
    stockItemId: string,
    mode: 'add' | 'subtract' | 'set',
    amount: number,
    reason: string
  ) => void;
}) {
  const [selectedId, setSelectedId] = useState(initialStockId || stockItems[0]?.id || '');
  const [mode, setMode] = useState<'add' | 'subtract' | 'set'>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('Supplier restock');

  const selectedItem = stockItems.find((s) => s.id === selectedId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!selectedItem || !Number.isFinite(val) || val < 0) return;
    onModifyStock(selectedId, mode, val, reason.trim() || 'Manual stock update');
    onClose();
  };

  return (
    <SheetBackdrop title="Modify Stock Quantity" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Component
          </span>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
          >
            {stockItems.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatStockQty(s.quantity, s.unit)})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'add', label: 'Restock (+)' },
              { id: 'subtract', label: 'Deduct (−)' },
              { id: 'set', label: 'Set Exact' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setReason(
                  m.id === 'add'
                    ? 'Supplier restock'
                    : m.id === 'subtract'
                    ? 'Kitchen waste / test batch'
                    : 'Physical inventory count'
                );
              }}
              className={`min-h-[38px] rounded-full text-[12px] font-semibold transition-colors ${
                mode === m.id
                  ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Quantity ({selectedItem?.unit === 'pcs' ? 'pieces' : 'grams'}) *
          </span>
          <input
            type="number"
            required
            min="0"
            step="1"
            placeholder={selectedItem?.unit === 'pcs' ? 'e.g. 50' : 'e.g. 2000'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[14px] tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Note / Reason
          </span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
          />
        </label>

        <button
          type="submit"
          className="mt-1 min-h-[44px] rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[14px] hover:bg-roasted-cocoa transition-colors"
        >
          Apply Stock Change
        </button>
      </form>
    </SheetBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. New Stock Item Modal                                                    */
/* -------------------------------------------------------------------------- */
export function NewStockItemModal({
  onClose,
  onCreateStockItem,
}: {
  onClose: () => void;
  onCreateStockItem: (item: Omit<StockItem, 'id'>) => void;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<StockCategory>('ingredient');
  const [unit, setUnit] = useState<StockUnit>('g');
  const [quantity, setQuantity] = useState('1000');
  const [minThreshold, setMinThreshold] = useState('500');
  const [supplierPackSize, setSupplierPackSize] = useState('1000');
  const [supplierPackLabel, setSupplierPackLabel] = useState('1 kg bag');
  const [supplierPackCost, setSupplierPackCost] = useState('45');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateStockItem({
      name: name.trim(),
      category,
      unit,
      quantity: Math.max(0, parseFloat(quantity) || 0),
      minThreshold: Math.max(0, parseFloat(minThreshold) || 0),
      supplierPackSize: Math.max(1, parseFloat(supplierPackSize) || 1),
      supplierPackLabel: supplierPackLabel.trim() || (unit === 'pcs' ? '100 pcs' : '1 kg'),
      supplierPackCost: Math.max(0, parseFloat(supplierPackCost) || 0),
      image: category === 'packaging' ? IMAGES.granolaPouch : IMAGES.rolledOats,
    });
    onClose();
  };

  return (
    <SheetBackdrop title="Register New Component" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Component Name *
          </span>
          <input
            type="text"
            required
            placeholder="e.g. Pumpkin Seeds"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-[14px]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setCategory('ingredient');
              setUnit('g');
              setSupplierPackLabel('1 kg bag');
            }}
            className={`min-h-[38px] rounded-full text-[12px] font-semibold ${
              category === 'ingredient'
                ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant'
            }`}
          >
            Ingredient (g)
          </button>
          <button
            type="button"
            onClick={() => {
              setCategory('packaging');
              setUnit('pcs');
              setSupplierPackSize('100');
              setSupplierPackLabel('100 pcs');
              setQuantity('100');
              setMinThreshold('25');
            }}
            className={`min-h-[38px] rounded-full text-[12px] font-semibold ${
              category === 'packaging'
                ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant'
            }`}
          >
            Packaging (pcs)
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-light-on-surface-variant">
              Initial Stock ({unit})
            </span>
            <input
              type="number"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[13px] tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-light-on-surface-variant">
              Low-Stock Alert ({unit})
            </span>
            <input
              type="number"
              min="0"
              value={minThreshold}
              onChange={(e) => setMinThreshold(e.target.value)}
              className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[13px] tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-light-on-surface-variant">
              Supplier Pack ({unit})
            </span>
            <input
              type="number"
              min="1"
              value={supplierPackSize}
              onChange={(e) => setSupplierPackSize(e.target.value)}
              className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[13px] tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-light-on-surface-variant">
              Pack Cost (MAD)
            </span>
            <input
              type="number"
              min="0"
              step="0.5"
              value={supplierPackCost}
              onChange={(e) => setSupplierPackCost(e.target.value)}
              className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[13px] tabular-nums"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] text-light-on-surface-variant">
            Supplier Pack Label
          </span>
          <input
            type="text"
            value={supplierPackLabel}
            onChange={(e) => setSupplierPackLabel(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant text-[14px]"
          />
        </label>

        <button
          type="submit"
          className="mt-1 min-h-[44px] rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[14px] hover:bg-roasted-cocoa transition-colors"
        >
          Save Component
        </button>
      </form>
    </SheetBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Pack Formula Modal (New / Edit)                                         */
/* -------------------------------------------------------------------------- */
export function PackFormModal({
  editingPack,
  stockItems,
  onClose,
  onSavePack,
}: {
  editingPack: PackFormula | null;
  stockItems: StockItem[];
  onClose: () => void;
  onSavePack: (pack: PackFormula) => void;
}) {
  const [name, setName] = useState(editingPack?.name || '');
  const [weightGrams, setWeightGrams] = useState(
    editingPack ? String(editingPack.weightGrams) : '300'
  );
  const [sellingPrice, setSellingPrice] = useState(
    editingPack ? String(editingPack.sellingPrice) : '48'
  );
  const [overhead, setOverhead] = useState(
    editingPack ? String(editingPack.overheadPerPack) : '2.5'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const w = Math.max(50, parseInt(weightGrams, 10) || 300);
    const short = `${name.trim().split(' ').slice(0, 2).join(' ')} (${w}g)`;
    const defaultIngredients =
      editingPack?.ingredients ||
      stockItems.slice(0, 2).map((s) => ({
        stockItemId: s.id,
        amountPerPack: s.unit === 'pcs' ? 1 : 100,
      }));

    onSavePack({
      id: editingPack?.id || `pack-${Date.now()}`,
      name: name.trim(),
      shortLabel: short,
      weightGrams: w,
      sellingPrice: Math.max(0, parseFloat(sellingPrice) || 0),
      overheadPerPack: Math.max(0, parseFloat(overhead) || 0),
      image: editingPack?.image || IMAGES.jarProduct,
      ingredients: defaultIngredients,
    });
    onClose();
  };

  return (
    <SheetBackdrop
      title={editingPack ? `Edit ${editingPack.name}` : 'New Pack Formula'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant">
            Pack Name *
          </span>
          <input
            type="text"
            required
            placeholder="e.g. Pistachio Rose Crunch"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant text-[14px]"
          />
        </label>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-light-on-surface-variant">Weight (g)</span>
            <input
              type="number"
              min="50"
              value={weightGrams}
              onChange={(e) => setWeightGrams(e.target.value)}
              className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[13px] tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-light-on-surface-variant">Sell (MAD)</span>
            <input
              type="number"
              min="0"
              step="0.5"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[13px] tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-light-on-surface-variant">Overhead</span>
            <input
              type="number"
              min="0"
              step="0.5"
              value={overhead}
              onChange={(e) => setOverhead(e.target.value)}
              className="px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[13px] tabular-nums"
            />
          </label>
        </div>

        <button
          type="submit"
          className="mt-1 min-h-[44px] rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[14px]"
        >
          {editingPack ? 'Save Changes' : 'Create Pack Formula'}
        </button>
      </form>
    </SheetBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Add Ingredient to Pack Modal                                            */
/* -------------------------------------------------------------------------- */
export function AddPackIngredientModal({
  pack,
  stockItems,
  onClose,
  onAddIngredient,
}: {
  pack: PackFormula;
  stockItems: StockItem[];
  onClose: () => void;
  onAddIngredient: (packId: string, stockItemId: string, amountPerPack: number) => void;
}) {
  const [stockItemId, setStockItemId] = useState(stockItems[0]?.id || '');
  const [amount, setAmount] = useState('50');

  const chosen = stockItems.find((s) => s.id === stockItemId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!stockItemId || !Number.isFinite(val) || val <= 0) return;
    onAddIngredient(pack.id, stockItemId, val);
    onClose();
  };

  return (
    <SheetBackdrop title={`Add to ${pack.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant">
            Stock Component
          </span>
          <select
            value={stockItemId}
            onChange={(e) => {
              setStockItemId(e.target.value);
              const s = stockItems.find((x) => x.id === e.target.value);
              if (s?.unit === 'pcs') setAmount('1');
              else setAmount('50');
            }}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant text-[14px]"
          >
            {stockItems.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.unit})
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-light-on-surface-variant">
            Amount per Pack ({chosen?.unit || 'g'})
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[14px] tabular-nums"
          />
        </label>

        <button
          type="submit"
          className="mt-1 min-h-[44px] rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[14px]"
        >
          Add Component to Recipe
        </button>
      </form>
    </SheetBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Promo Bundle Modal (New / Edit)                                         */
/* -------------------------------------------------------------------------- */
export function PromoFormModal({
  editingPromo,
  packs,
  onClose,
  onSavePromo,
}: {
  editingPromo: PromoBundle | null;
  packs: PackFormula[];
  onClose: () => void;
  onSavePromo: (promo: PromoBundle) => void;
}) {
  const [name, setName] = useState(editingPromo?.name || '');
  const [offerPrice, setOfferPrice] = useState(
    editingPromo ? String(editingPromo.offerPrice) : '120'
  );
  const [packCounts, setPackCounts] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    if (editingPromo) {
      for (const it of editingPromo.items) map[it.packId] = it.quantity;
    } else if (packs[0]) {
      map[packs[0].id] = 2;
    }
    return map;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const items: PromoBundleItem[] = packs
      .map((p) => ({ packId: p.id, quantity: packCounts[p.id] || 0 }))
      .filter((i) => i.quantity > 0);
    if (!name.trim() || items.length === 0) return;

    const subtitle = items
      .map((it) => {
        const p = packs.find((x) => x.id === it.packId);
        return `${it.quantity} × ${p?.shortLabel || p?.name || 'Pack'}`;
      })
      .join(' + ');

    onSavePromo({
      id: editingPromo?.id || `promo-${Date.now()}`,
      name: name.trim(),
      subtitle,
      offerPrice: Math.max(0, parseFloat(offerPrice) || 0),
      extraPackagingStockId: editingPromo?.extraPackagingStockId,
      extraPackagingQty: editingPromo?.extraPackagingQty,
      image: editingPromo?.image || IMAGES.jarProduct,
      items,
    });
    onClose();
  };

  return (
    <SheetBackdrop
      title={editingPromo ? `Edit ${editingPromo.name}` : 'New Promo Bundle'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant">
              Promo Name *
            </span>
            <input
              type="text"
              required
              placeholder="e.g. Weekend Trio"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant text-[14px]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant">
              Offer Price (MAD) *
            </span>
            <input
              type="number"
              required
              min="1"
              step="0.5"
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant font-mono text-[14px] tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-semibold text-light-on-surface-variant">
            Included Packs
          </span>
          {packs.map((p) => {
            const qty = packCounts[p.id] || 0;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 border border-light-outline-variant/50"
              >
                <span className="text-[13px] font-semibold truncate">{p.shortLabel}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setPackCounts((prev) => ({
                        ...prev,
                        [p.id]: Math.max(0, (prev[p.id] || 0) - 1),
                      }))
                    }
                    className="w-7 h-7 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 font-semibold"
                  >
                    −
                  </button>
                  <span className="w-5 text-center text-[13px] font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPackCounts((prev) => ({
                        ...prev,
                        [p.id]: (prev[p.id] || 0) + 1,
                      }))
                    }
                    className="w-7 h-7 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          className="mt-1 min-h-[44px] rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[14px]"
        >
          {editingPromo ? 'Save Promo Bundle' : 'Create Promo Bundle'}
        </button>
      </form>
    </SheetBackdrop>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Low Stock Notifications Modal                                           */
/* -------------------------------------------------------------------------- */
export function LowStockNotificationsModal({
  lowStockItems,
  onClose,
  onQuickRestock,
}: {
  lowStockItems: StockItem[];
  onClose: () => void;
  onQuickRestock: (stockItemId: string) => void;
}) {
  return (
    <SheetBackdrop title="Low Stock Alerts" onClose={onClose}>
      {lowStockItems.length === 0 ? (
        <div className="py-6 text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[32px] text-light-success dark:text-dark-success">
            check_circle
          </span>
          <p className="text-[14px] font-semibold text-espresso dark:text-dark-on-surface">
            All ingredients &amp; packaging are well stocked
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {lowStockItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-light-warning-container/40 dark:bg-dark-warning-container/60 border border-light-warning/35 p-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-light-on-warning-container dark:text-dark-on-warning-container truncate">
                  {item.name}
                </p>
                <p className="text-[12px] text-light-on-warning-container/80 dark:text-dark-on-warning-container/80 tabular-nums">
                  {formatStockQty(item.quantity, item.unit)} left • Min{' '}
                  {formatStockQty(item.minThreshold, item.unit)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onQuickRestock(item.id)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold whitespace-nowrap shrink-0"
              >
                Restock
              </button>
            </div>
          ))}
        </div>
      )}
    </SheetBackdrop>
  );
}
