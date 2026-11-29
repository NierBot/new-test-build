import type { StockItem } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { formatStockQty, getUnitCost } from '../utils/calculations';

export type StockFilter = 'all' | 'ingredient' | 'packaging' | 'low';

interface StockScreenProps {
  stockItems: StockItem[];
  activeFilter: StockFilter;
  onFilterChange: (filter: StockFilter) => void;
  onOpenNewItem: () => void;
  onOpenModifyStock: (stockItemId?: string) => void;
  t: Record<string, string>;
}

export function StockScreen({
  stockItems,
  activeFilter,
  onFilterChange,
  onOpenNewItem,
  onOpenModifyStock,
  t,
}: StockScreenProps) {
  const lowStockItems = stockItems.filter((s) => s.quantity < s.minThreshold);

  const filteredItems = stockItems.filter((item) => {
    if (activeFilter === 'ingredient') return item.category === 'ingredient';
    if (activeFilter === 'packaging') return item.category === 'packaging';
    if (activeFilter === 'low') return item.quantity < item.minThreshold;
    return true;
  });

  // Sort low-stock first when viewing all
  const sortedItems = [...filteredItems].sort((a, b) => {
    const aLow = a.quantity < a.minThreshold ? 0 : 1;
    const bLow = b.quantity < b.minThreshold ? 0 : 1;
    return aLow - bLow;
  });

  const tabs: Array<{ id: StockFilter; label: string }> = [
    { id: 'all', label: t.all },
    { id: 'ingredient', label: t.ingredients },
    { id: 'packaging', label: t.packaging },
    { id: 'low', label: `${t.lowStock} (${lowStockItems.length})` },
  ];

  return (
    <div className="flex flex-col gap-3.5 md:gap-5">
      {/* Header */}
      <header className="pt-4 md:pt-2 pb-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-espresso dark:text-dark-primary">
            inventory_2
          </span>
          <h1 className="font-headline text-[26px] leading-[32px] font-semibold tracking-[-0.25px] text-espresso dark:text-dark-on-surface">
            {t.stockTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenNewItem}
          aria-label="Register new ingredient or supply"
          className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 md:px-4 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-roasted-cocoa dark:hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span className="hidden md:inline text-[13px] font-semibold">New Component</span>
        </button>
      </header>

      {/* Category & Status Filter Pills */}
      <div
        role="tablist"
        aria-label="Filter stock by category"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
      >
        {tabs.map((tab) => {
          const active = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onFilterChange(tab.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-[11px] font-semibold tracking-[0.25px] whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant/60 dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Low-Stock Alert Banner */}
      {lowStockItems.length > 0 && activeFilter !== 'low' && (
        <button
          type="button"
          onClick={() => onFilterChange('low')}
          className="w-full rounded-2xl bg-light-warning-container/60 dark:bg-dark-warning-container/70 border border-light-warning/35 dark:border-dark-warning/40 p-3 flex items-center justify-between gap-2 hover:bg-light-warning-container dark:hover:bg-dark-warning-container transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-[20px] text-light-warning dark:text-dark-warning shrink-0">
              warning
            </span>
            <span className="text-[14px] font-semibold text-light-on-warning-container dark:text-dark-on-warning-container truncate">
              {t.lowStockAlerts} ({lowStockItems.length})
            </span>
          </div>
          <span className="text-[11px] font-semibold text-light-warning dark:text-dark-warning whitespace-nowrap shrink-0">
            {t.filterItems}
          </span>
        </button>
      )}

      {/* Stock Items List */}
      <section
        aria-label="Inventory items"
        className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3"
      >
        {sortedItems.map((item) => {
          const isLow = item.quantity < item.minThreshold;
          const unitCost = getUnitCost(item);
          const perKgOrPc =
            item.unit === 'g'
              ? `${(unitCost * 1000).toFixed(2)} MAD/kg`
              : `${unitCost.toFixed(2)} MAD/pc`;
          const secondaryMetric =
            item.unit === 'g'
              ? `${unitCost.toFixed(2)} MAD/g`
              : t.packaging;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenModifyStock(item.id)}
              className={`w-full text-start rounded-2xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                isLow
                  ? 'bg-light-warning-container/25 dark:bg-dark-warning-container/35 border-light-warning/40 dark:border-dark-warning/40 hover:bg-light-warning-container/40'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant/60 dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ResilientImage
                  src={item.image}
                  alt={item.name}
                  className="w-12 h-12 rounded-xl object-cover border border-light-outline-variant/50 dark:border-dark-outline-variant shrink-0"
                  fallbackIcon={item.category === 'packaging' ? 'package_2' : 'grain'}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.name}
                    </p>
                    {isLow && (
                      <span
                        className="material-symbols-outlined text-[16px] text-light-warning dark:text-dark-warning shrink-0"
                        aria-label="Low stock"
                      >
                        warning
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {item.supplierPackLabel} • {perKgOrPc}
                  </p>
                </div>
              </div>

              <div className="text-end shrink-0">
                <p
                  className={`text-[14px] font-semibold tabular-nums whitespace-nowrap ${
                    isLow
                      ? 'text-light-warning dark:text-dark-warning'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {formatStockQty(item.quantity, item.unit)}
                </p>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap tabular-nums">
                  {isLow
                    ? `Min ${formatStockQty(item.minThreshold, item.unit)}`
                    : secondaryMetric}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Primary Action: Modify Stock Quantity */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => onOpenModifyStock()}
          className="w-full md:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-roasted-cocoa dark:hover:opacity-90 transition-colors font-semibold text-[14px]"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add_circle
          </span>
          <span>{t.modifyStockQty}</span>
        </button>
      </div>
    </div>
  );
}
