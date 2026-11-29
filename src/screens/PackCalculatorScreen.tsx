import { useEffect, useState } from 'react';
import type { PackFormula, StockItem } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import {
  IMAGES,
  calculatePackMetrics,
  formatMAD,
  formatStockQty,
} from '../utils/calculations';

interface PackCalculatorScreenProps {
  packs: PackFormula[];
  stockItems: StockItem[];
  onBack: () => void;
  onUpdatePack: (updated: PackFormula) => void;
  onDeletePack: (packId: string) => void;
  onOpenNewPack: () => void;
  onOpenEditPack: (pack: PackFormula) => void;
  onOpenAddIngredient: (pack: PackFormula) => void;
  onAddPackToOrder: (packId: string, qty: number) => void;
  onShowToast: (msg: string) => void;
  t: Record<string, string>;
}

export function PackCalculatorScreen({
  packs,
  stockItems,
  onBack,
  onUpdatePack,
  onDeletePack,
  onOpenNewPack,
  onOpenEditPack,
  onOpenAddIngredient,
  onAddPackToOrder,
  onShowToast,
  t,
}: PackCalculatorScreenProps) {
  const [selectedPackId, setSelectedPackId] = useState<string>(packs[0]?.id || '');
  const [batchQty, setBatchQty] = useState<number>(5);

  const selectedPack = packs.find((p) => p.id === selectedPackId) || packs[0];

  const [priceDraft, setPriceDraft] = useState<string>(
    selectedPack ? selectedPack.sellingPrice.toFixed(2) : '0.00'
  );
  const [overheadDraft, setOverheadDraft] = useState<string>(
    selectedPack ? selectedPack.overheadPerPack.toFixed(2) : '0.00'
  );

  useEffect(() => {
    if (selectedPack) {
      setPriceDraft(selectedPack.sellingPrice.toFixed(2));
      setOverheadDraft(selectedPack.overheadPerPack.toFixed(2));
    }
  }, [selectedPack?.id, selectedPack?.sellingPrice, selectedPack?.overheadPerPack]);

  if (!selectedPack) {
    return (
      <div className="flex flex-col gap-4 pt-4">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to More"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-espresso dark:text-dark-primary"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <h1 className="font-headline text-[26px] font-semibold text-espresso dark:text-dark-on-surface">
              {t.packCalculatorTitle}
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenNewPack}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>{t.newPack}</span>
          </button>
        </header>
        <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          No pack formulas yet. Create your first granola pack formula.
        </p>
      </div>
    );
  }

  const parsedPrice = Math.max(0, parseFloat(priceDraft) || 0);
  const parsedOverhead = Math.max(0, parseFloat(overheadDraft) || 0);

  const livePack: PackFormula = {
    ...selectedPack,
    sellingPrice: parsedPrice,
    overheadPerPack: parsedOverhead,
  };

  const metrics = calculatePackMetrics(livePack, stockItems, batchQty);
  const marginBarPct = Math.max(0, Math.min(100, metrics.grossMarginPct));

  const handleSaveFormula = () => {
    onUpdatePack(livePack);
    onShowToast(`Saved ${livePack.name} formula`);
  };

  const handleRemoveIngredient = (stockItemId: string) => {
    onUpdatePack({
      ...livePack,
      ingredients: livePack.ingredients.filter((i) => i.stockItemId !== stockItemId),
    });
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Contextual Task-Flow Header */}
      <header className="pt-4 md:pt-2 pb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to More"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-espresso dark:text-dark-primary shrink-0 hover:bg-light-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <h1 className="font-headline text-[26px] leading-[32px] font-semibold tracking-[-0.25px] text-espresso dark:text-dark-on-surface truncate">
            {t.packCalculatorTitle}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNewPack}
            aria-label="Add new pack formula"
            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold whitespace-nowrap hover:bg-roasted-cocoa transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              add
            </span>
            <span>{t.newPack}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (packs.length <= 1) {
                onShowToast('Keep at least one pack formula');
                return;
              }
              const nextPack = packs.find((p) => p.id !== selectedPack.id);
              onDeletePack(selectedPack.id);
              if (nextPack) setSelectedPackId(nextPack.id);
            }}
            aria-label="Delete selected pack formula"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-error dark:text-dark-error hover:bg-light-error-container/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">delete</span>
          </button>
        </div>
      </header>

      {/* Saved Pack Formulas Selector */}
      <div
        role="tablist"
        aria-label="Saved pack formulas"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
      >
        {packs.map((p) => {
          const active = p.id === selectedPack.id;
          return (
            <button
              key={p.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setSelectedPackId(p.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-[11px] font-semibold tracking-[0.25px] whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant/60 dark:border-dark-outline-variant hover:bg-light-surface-container'
              }`}
            >
              {p.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Responsive 2-column grid on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Editable Pack Details, Selling Price & Overhead */}
          <section
            aria-label="Pack formula and pricing"
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 flex flex-col gap-3.5"
          >
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ResilientImage
                  src={livePack.image || IMAGES.jarProduct}
                  alt={livePack.name}
                  className="w-12 h-12 rounded-xl object-cover border border-light-outline-variant/50 dark:border-dark-outline-variant shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-title text-[16px] leading-[22px] font-semibold text-espresso dark:text-dark-on-surface truncate">
                    {livePack.name}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {livePack.weightGrams}g net • {livePack.ingredients.length} components
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenEditPack(livePack)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-oat-cream/70 dark:bg-dark-surface-container-high text-espresso dark:text-dark-primary text-[11px] font-semibold whitespace-nowrap shrink-0 hover:bg-oat-cream transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  edit
                </span>
                <span>Modify</span>
              </button>
            </header>

            <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-light-outline-variant/40 dark:border-dark-outline-variant">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.sellingPriceMad}
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={priceDraft}
                  onChange={(e) => setPriceDraft(e.target.value)}
                  aria-label="Selling Price in MAD"
                  className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[13px] font-medium tabular-nums text-espresso dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-toasted-almond"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.overheadPack}
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={overheadDraft}
                  onChange={(e) => setOverheadDraft(e.target.value)}
                  aria-label="Optional overhead per pack in MAD"
                  className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[13px] font-medium tabular-nums text-espresso dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-toasted-almond"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onAddPackToOrder(livePack.id, batchQty)}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-espresso dark:text-dark-on-surface text-[11px] font-semibold whitespace-nowrap hover:bg-light-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add_shopping_cart
                </span>
                <span>{t.addToOrder}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveFormula}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-oat-cream/70 dark:bg-dark-surface-container-highest text-espresso dark:text-dark-primary text-[11px] font-semibold whitespace-nowrap hover:bg-oat-cream transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  save
                </span>
                <span>{t.saveFormula}</span>
              </button>
            </div>
          </section>

          {/* Batch Quantity Stepper + Simulate */}
          <section aria-label="Batch simulation controls" className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant px-3 py-1">
              <button
                type="button"
                onClick={() => setBatchQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease packs"
                className="w-8 h-8 rounded-full flex items-center justify-center text-espresso dark:text-dark-primary font-semibold text-[16px] hover:bg-oat-cream/50"
              >
                −
              </button>
              <span className="font-title text-[16px] font-semibold tabular-nums px-2 text-espresso dark:text-dark-on-surface">
                {batchQty}
              </span>
              <button
                type="button"
                onClick={() => setBatchQty((q) => Math.min(100, q + 1))}
                aria-label="Increase packs"
                className="w-8 h-8 rounded-full flex items-center justify-center text-espresso dark:text-dark-primary font-semibold text-[16px] hover:bg-oat-cream/50"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onShowToast(
                  `Simulated ${batchQty} × ${livePack.name}: ${formatMAD(metrics.batchProfit)} net`
                )
              }
              className="flex-1 min-h-[42px] py-2.5 px-4 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold text-center whitespace-nowrap hover:bg-roasted-cocoa transition-colors"
            >
              Simulate {batchQty} {batchQty === 1 ? 'Pack' : 'Packs'}
            </button>
          </section>

          {/* Unit & Batch Profit Metrics */}
          <section
            aria-label="Simulation metrics"
            className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 flex flex-col gap-3.5"
          >
            <header className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-espresso dark:text-dark-on-surface">
                {t.profitCostBreakdown}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap tabular-nums ${
                  metrics.maxBuildable < batchQty
                    ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                    : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                }`}
              >
                Max buildable: {metrics.maxBuildable}
              </span>
            </header>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Paid / Pack (Ingr + OH)
                </p>
                <p className="font-title text-[16px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {formatMAD(metrics.totalCostPerPack)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Net Profit / Pack
                </p>
                <p
                  className={`font-title text-[16px] font-semibold tabular-nums ${
                    metrics.netProfitPerPack >= 0
                      ? 'text-light-success dark:text-dark-success'
                      : 'text-light-error dark:text-dark-error'
                  }`}
                >
                  {formatMAD(metrics.netProfitPerPack)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Batch Paid ({batchQty} packs)
                </p>
                <p className="font-title text-[16px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {formatMAD(metrics.batchCost)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Batch Net Profit
                </p>
                <p
                  className={`font-title text-[16px] font-semibold tabular-nums ${
                    metrics.batchProfit >= 0
                      ? 'text-light-success dark:text-dark-success'
                      : 'text-light-error dark:text-dark-error'
                  }`}
                >
                  {formatMAD(metrics.batchProfit)}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pt-2.5 border-t border-light-outline-variant/40 dark:border-dark-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Gross Margin (Sell {parsedPrice.toFixed(0)} vs Paid{' '}
                  {metrics.totalCostPerPack.toFixed(2)})
                </span>
                <span
                  className={`text-[14px] font-semibold tabular-nums ${
                    metrics.grossMarginPct >= 0
                      ? 'text-light-success dark:text-dark-success'
                      : 'text-light-error dark:text-dark-error'
                  }`}
                >
                  {metrics.grossMarginPct.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    metrics.grossMarginPct >= 0
                      ? 'bg-light-success dark:bg-dark-success'
                      : 'bg-light-error dark:bg-dark-error'
                  }`}
                  style={{ width: `${marginBarPct}%` }}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Formula Ingredients, Supplier Packs & Leftover Breakdown */}
        <section
          aria-label="Component leftover breakdown"
          className="lg:col-span-6 flex flex-col gap-2.5"
        >
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.ingredientsLeftovers}
              </h2>
              {metrics.limitingItem && (
                <p className="text-[12px] text-light-warning dark:text-dark-warning">
                  Limiting component: {metrics.limitingItem.name}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenAddIngredient(livePack)}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-espresso dark:text-dark-primary text-[11px] font-semibold whitespace-nowrap shrink-0 hover:bg-light-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                add
              </span>
              <span>Ingredient</span>
            </button>
          </header>

          <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex flex-col gap-3">
            {metrics.breakdown.length === 0 ? (
              <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant py-4 text-center">
                No ingredients linked yet. Tap + Ingredient to add components.
              </p>
            ) : (
              metrics.breakdown.map((row, idx) => {
                const { stockItem } = row;
                const unitLabel = stockItem.unit === 'pcs' ? 'pc' : 'g';
                const packUnitNoun =
                  stockItem.unit === 'pcs'
                    ? 'bundle'
                    : stockItem.supplierPackLabel.includes('jar')
                    ? 'jar'
                    : stockItem.supplierPackLabel.includes('bag')
                    ? 'bag'
                    : 'pack';

                return (
                  <div key={stockItem.id}>
                    {idx > 0 && (
                      <hr className="border-light-outline-variant/40 dark:border-dark-outline-variant mb-3" />
                    )}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ResilientImage
                          src={stockItem.image}
                          alt={stockItem.name}
                          className="w-9 h-9 rounded-lg object-cover shrink-0 border border-light-outline-variant/40"
                          fallbackIcon={
                            stockItem.category === 'packaging' ? 'package_2' : 'grain'
                          }
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                            {stockItem.name} ({row.amountPerPack} {unitLabel}/pack)
                          </p>
                          <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Use {formatStockQty(row.totalRequired, stockItem.unit)} •{' '}
                            {row.packsOpened} {packUnitNoun} opened •{' '}
                            {formatStockQty(row.leftoverInOpenedPack, stockItem.unit)}{' '}
                            {packUnitNoun} left
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5 shrink-0">
                        <div className="text-end">
                          <p className="text-[11px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface whitespace-nowrap">
                            {formatMAD(row.batchCost)}
                          </p>
                          {row.shortage > 0 ? (
                            <p className="text-[11px] font-semibold tabular-nums text-light-warning dark:text-dark-warning whitespace-nowrap">
                              -{formatStockQty(row.shortage, stockItem.unit)} short
                            </p>
                          ) : (
                            <p className="text-[11px] font-semibold tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                              {formatStockQty(row.stockAfterBatch, stockItem.unit)} stock
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredient(stockItem.id)}
                          aria-label={`Remove ${stockItem.name}`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-light-outline hover:text-light-error transition-colors"
                        >
                          <span className="material-symbols-outlined text-[15px]">close</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
