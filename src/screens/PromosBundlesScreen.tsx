import { useState } from 'react';
import type { LanguageCode, PackFormula, PromoBundle, StockItem } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import {
  IMAGES,
  buildPromoInstagramPost,
  calculatePromoMetrics,
  formatMAD,
  formatMADCompact,
  formatStockQty,
} from '../utils/calculations';

interface PromosBundlesScreenProps {
  promos: PromoBundle[];
  packs: PackFormula[];
  stockItems: StockItem[];
  language: LanguageCode;
  onBack: () => void;
  onOpenNewPromo: () => void;
  onOpenEditPromo: (promo: PromoBundle) => void;
  onDeletePromo: (promoId: string) => void;
  onShowToast: (msg: string) => void;
  t: Record<string, string>;
}

export function PromosBundlesScreen({
  promos,
  packs,
  stockItems,
  language,
  onBack,
  onOpenNewPromo,
  onOpenEditPromo,
  onDeletePromo,
  onShowToast,
  t,
}: PromosBundlesScreenProps) {
  const [expandedPromoIds, setExpandedPromoIds] = useState<Record<string, boolean>>({
    'promo-2plus1': true,
  });
  const [simCounts, setSimCounts] = useState<Record<string, number>>({});

  const toggleExpand = (id: string) => {
    setExpandedPromoIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getSimCount = (id: string) => simCounts[id] ?? 5;
  const setSimCount = (id: string, val: number) => {
    setSimCounts((prev) => ({ ...prev, [id]: Math.max(1, Math.min(50, val)) }));
  };

  const handleCopyPost = async (promo: PromoBundle) => {
    const metrics = calculatePromoMetrics(promo, packs, stockItems, getSimCount(promo.id));
    const text = buildPromoInstagramPost(promo, metrics, language);
    try {
      await navigator.clipboard.writeText(text);
      onShowToast(`${t.copiedToast}: ${promo.name} IG Post`);
    } catch {
      onShowToast(`${t.copiedToast}: ${promo.name} IG Post`);
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Contextual Task-Flow Header */}
      <header className="pt-4 md:pt-2 pb-1 flex items-center justify-between gap-3">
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
            {t.promosBundles}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenNewPromo}
          aria-label="Create new promo bundle"
          className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 md:px-4 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-roasted-cocoa dark:hover:opacity-90 transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span className="hidden md:inline text-[13px] font-semibold">New Bundle</span>
        </button>
      </header>

      {/* Promo Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 md:gap-4 items-start">
        {promos.map((promo) => {
          const simCount = getSimCount(promo.id);
          const metrics = calculatePromoMetrics(promo, packs, stockItems, simCount);
          const isExpanded = Boolean(expandedPromoIds[promo.id]);

          if (metrics.isBelowCost) {
            return (
              <article
                key={promo.id}
                className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-error/50 dark:border-dark-error/50 p-4 shadow-sm flex flex-col gap-3"
              >
                <header className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-title text-[16px] leading-[22px] font-semibold text-espresso dark:text-dark-on-surface truncate">
                      {promo.name}
                    </h2>
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Offer {formatMADCompact(promo.offerPrice)} • Calc Cost{' '}
                      {formatMAD(metrics.costPerBundle)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container whitespace-nowrap tabular-nums">
                      {formatMAD(metrics.profitPerBundle)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenEditPromo(promo)}
                      aria-label={`Edit ${promo.name}`}
                      className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-espresso dark:text-dark-primary"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePromo(promo.id)}
                      aria-label={`Delete ${promo.name}`}
                      className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-error dark:text-dark-error"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </header>

                <div className="rounded-xl bg-light-error-container/60 dark:bg-dark-error-container/70 p-2.5 flex items-center gap-2 text-light-on-error-container dark:text-dark-on-error-container">
                  <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                  <span className="text-[12px]">
                    Offer price is below calculated component cost.
                  </span>
                </div>
              </article>
            );
          }

          return (
            <article
              key={promo.id}
              className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 shadow-sm flex flex-col gap-3.5"
            >
              <header className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <ResilientImage
                    src={promo.image || IMAGES.granolaPouch}
                    alt={promo.name}
                    className="w-14 h-14 rounded-xl object-cover border border-light-outline-variant/50 dark:border-dark-outline-variant shrink-0"
                    fallbackIcon="redeem"
                  />
                  <div className="min-w-0">
                    <h2 className="font-title text-[16px] leading-[22px] font-semibold text-espresso dark:text-dark-on-surface truncate">
                      {promo.name}
                    </h2>
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {promo.subtitle}
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="font-title text-[16px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface">
                        {formatMADCompact(promo.offerPrice)}
                      </span>
                      {metrics.savingsPct > 0 && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container whitespace-nowrap">
                          Save {metrics.savingsPct}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenEditPromo(promo)}
                    aria-label={`Edit ${promo.name}`}
                    className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-espresso dark:text-dark-primary hover:bg-oat-cream/60"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePromo(promo.id)}
                    aria-label={`Delete ${promo.name}`}
                    className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-error dark:text-dark-error hover:bg-light-error-container/30"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              </header>

              {/* Value, Profit & Max Buildable Summary */}
              <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-light-outline-variant/40 dark:border-dark-outline-variant text-center">
                <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-2">
                  <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Regular
                  </p>
                  <p className="text-[14px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface">
                    {formatMADCompact(metrics.regularPrice)}
                  </p>
                </div>
                <div className="rounded-xl bg-light-success-container/45 dark:bg-dark-success-container/60 p-2">
                  <p className="text-[12px] text-light-on-success-container dark:text-dark-on-success-container">
                    Est. Profit
                  </p>
                  <p className="text-[14px] font-semibold tabular-nums text-light-success dark:text-dark-success">
                    +{metrics.profitPerBundle.toFixed(1).replace(/\.0$/, '')} MAD
                  </p>
                </div>
                <div className="rounded-xl bg-oat-cream/60 dark:bg-dark-surface-container-highest p-2">
                  <p className="text-[12px] text-espresso dark:text-dark-primary">Buildable</p>
                  <p className="text-[14px] font-semibold tabular-nums text-espresso dark:text-dark-primary">
                    {metrics.maxBuildable} max
                  </p>
                </div>
              </div>

              {/* Expandable Promo Batch Simulation */}
              {isExpanded && (
                <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/50 dark:border-dark-outline-variant p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-espresso dark:text-dark-on-surface">
                        Simulate {simCount} bundles
                      </span>
                      <div className="inline-flex items-center gap-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => setSimCount(promo.id, simCount - 1)}
                          aria-label="Decrease simulated bundles"
                          className="w-5 h-5 rounded-full text-[12px] font-semibold text-espresso dark:text-dark-primary"
                        >
                          −
                        </button>
                        <span className="text-[11px] font-semibold tabular-nums px-1">
                          {simCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSimCount(promo.id, simCount + 1)}
                          aria-label="Increase simulated bundles"
                          className="w-5 h-5 rounded-full text-[12px] font-semibold text-espresso dark:text-dark-primary"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <span className="text-[11px] font-semibold tabular-nums text-light-success dark:text-dark-success">
                      +{formatMAD(metrics.batchProfit)} profit
                    </span>
                  </div>
                  <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Uses {metrics.batchTotalPacks} packs • Total cost {formatMAD(metrics.batchCost)}
                    {metrics.limitingComponentName &&
                    metrics.limitingStockLeftAfterBatch !== null &&
                    metrics.limitingStockUnit
                      ? ` • ${metrics.limitingComponentName} ${formatStockQty(
                          metrics.limitingStockLeftAfterBatch,
                          metrics.limitingStockUnit
                        )} left`
                      : ''}
                  </p>
                </div>
              )}

              <footer className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleExpand(promo.id)}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1 py-2 px-3.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-espresso dark:text-dark-on-surface text-[11px] font-semibold whitespace-nowrap hover:bg-light-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isExpanded ? 'expand_less' : 'expand_more'}
                  </span>
                  <span>Simulate</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyPost(promo)}
                  className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold whitespace-nowrap hover:bg-roasted-cocoa transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    content_copy
                  </span>
                  <span>Copy IG Promo Post</span>
                </button>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
