import { useMemo, useState } from 'react';
import type { Order, PackFormula, PromoBundle } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { IMAGES, formatMADCompact } from '../utils/calculations';

type PopularityFilter = 'all' | 'products' | 'promos';

interface PopularityScreenProps {
  orders: Order[];
  packs: PackFormula[];
  promos: PromoBundle[];
  onBack: () => void;
  t: Record<string, string>;
}

export function PopularityScreen({
  orders,
  packs,
  promos,
  onBack,
  t,
}: PopularityScreenProps) {
  const [filter, setFilter] = useState<PopularityFilter>('all');

  const analytics = useMemo(() => {
    const packMap = new Map(packs.map((p) => [p.id, p]));
    const promoMap = new Map(promos.map((p) => [p.id, p]));

    const packStats = new Map<
      string,
      { id: string; name: string; solo: number; inPromos: number; image?: string }
    >();
    const promoStats = new Map<
      string,
      {
        id: string;
        name: string;
        ordersCount: number;
        packsIncluded: number;
        revenue: number;
        image?: string;
      }
    >();

    for (const p of packs) {
      packStats.set(p.id, {
        id: p.id,
        name: p.shortLabel || p.name,
        solo: 0,
        inPromos: 0,
        image: p.image,
      });
    }

    for (const pr of promos) {
      promoStats.set(pr.id, {
        id: pr.id,
        name: pr.name,
        ordersCount: 0,
        packsIncluded: 0,
        revenue: 0,
        image: pr.image,
      });
    }

    let totalSoloPacks = 0;
    let totalPromoPacks = 0;
    let totalPromoBundles = 0;
    let totalPromoRevenue = 0;

    for (const order of orders) {
      for (const item of order.items) {
        if (item.type === 'pack') {
          totalSoloPacks += item.quantity;
          const existing = packStats.get(item.refId) || {
            id: item.refId,
            name: item.name,
            solo: 0,
            inPromos: 0,
            image: packMap.get(item.refId)?.image,
          };
          existing.solo += item.quantity;
          packStats.set(item.refId, existing);
        } else if (item.type === 'promo') {
          totalPromoBundles += item.quantity;
          totalPromoRevenue += item.quantity * item.unitPrice;
          const promo = promoMap.get(item.refId);
          const packsPerBundle = promo
            ? promo.items.reduce((sum, pi) => sum + pi.quantity, 0)
            : 0;
          const totalIncluded = packsPerBundle * item.quantity;
          totalPromoPacks += totalIncluded;

          const existingPr = promoStats.get(item.refId) || {
            id: item.refId,
            name: item.name,
            ordersCount: 0,
            packsIncluded: 0,
            revenue: 0,
            image: promo?.image,
          };
          existingPr.ordersCount += item.quantity;
          existingPr.packsIncluded += totalIncluded;
          existingPr.revenue += item.quantity * item.unitPrice;
          promoStats.set(item.refId, existingPr);

          if (promo) {
            for (const pi of promo.items) {
              const qtyInPromo = pi.quantity * item.quantity;
              const existingPk = packStats.get(pi.packId) || {
                id: pi.packId,
                name: packMap.get(pi.packId)?.shortLabel || pi.packId,
                solo: 0,
                inPromos: 0,
                image: packMap.get(pi.packId)?.image,
              };
              existingPk.inPromos += qtyInPromo;
              packStats.set(pi.packId, existingPk);
            }
          }
        }
      }
    }

    const sortedPacks = Array.from(packStats.values())
      .map((p) => ({ ...p, total: p.solo + p.inPromos }))
      .filter((p) => p.total > 0)
      .sort((a, b) => b.total - a.total);

    const sortedPromos = Array.from(promoStats.values())
      .filter((p) => p.ordersCount > 0)
      .sort((a, b) => b.ordersCount - a.ordersCount);

    const maxPackTotal = Math.max(1, ...sortedPacks.map((p) => p.total));

    return {
      totalPacksSold: totalSoloPacks + totalPromoPacks,
      totalSoloPacks,
      totalPromoPacks,
      totalPromoBundles,
      totalPromoRevenue,
      sortedPacks,
      sortedPromos,
      maxPackTotal,
    };
  }, [orders, packs, promos]);

  const barColors = [
    'bg-espresso dark:bg-dark-primary',
    'bg-roasted-cocoa dark:bg-dark-secondary',
    'bg-toasted-almond dark:bg-dark-tertiary',
    'bg-warm-oat dark:bg-dark-outline',
  ];

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Contextual Header */}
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
            {t.popularity}
          </h1>
        </div>
        <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-oat-cream/70 dark:bg-dark-surface-container-high text-espresso dark:text-dark-primary whitespace-nowrap shrink-0">
          All-Time
        </span>
      </header>

      {/* All-Time Summary KPIs */}
      <section aria-label="All-time totals" className="grid grid-cols-2 gap-3 items-stretch">
        <article className="h-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex flex-col justify-between gap-1">
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Total Packs Sold
          </span>
          <p className="font-title text-[22px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface">
            {analytics.totalPacksSold}
          </p>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {analytics.totalSoloPacks} solo + {analytics.totalPromoPacks} in promos
          </span>
        </article>
        <article className="h-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex flex-col justify-between gap-1">
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Promo Bundles
          </span>
          <p className="font-title text-[22px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface">
            {analytics.totalPromoBundles}
          </p>
          <span className="text-[12px] text-light-success dark:text-dark-success tabular-nums">
            {formatMADCompact(analytics.totalPromoRevenue)} revenue
          </span>
        </article>
      </section>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Popularity category"
        className="grid grid-cols-3 md:inline-grid md:w-fit gap-2"
      >
        {(
          [
            { id: 'all', label: t.all },
            { id: 'products', label: 'Products' },
            { id: 'promos', label: t.promos },
          ] as Array<{ id: PopularityFilter; label: string }>
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] py-1.5 px-4 rounded-full text-[11px] font-semibold text-center whitespace-nowrap transition-colors ${
                active
                  ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant/60 dark:border-dark-outline-variant'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Top Products Section */}
        {(filter === 'all' || filter === 'products') && (
          <section aria-label="Top selling products" className="flex flex-col gap-2.5">
            <header className="flex items-center justify-between">
              <h2 className="font-title text-[16px] font-semibold text-espresso dark:text-dark-on-surface">
                {t.topProducts}
              </h2>
              <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Solo + promo packs
              </span>
            </header>

            <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 flex flex-col gap-3.5">
              {analytics.sortedPacks.map((item, idx) => {
                const pct = Math.round((item.total / analytics.maxPackTotal) * 100);
                return (
                  <div key={item.id}>
                    {idx > 0 && (
                      <hr className="border-light-outline-variant/40 dark:border-dark-outline-variant mb-3.5" />
                    )}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ResilientImage
                            src={item.image || IMAGES.jarProduct}
                            alt={item.name}
                            className="w-10 h-10 rounded-xl object-cover border border-light-outline-variant/50 dark:border-dark-outline-variant shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-espresso dark:text-dark-on-surface truncate">
                              {item.name}
                            </p>
                            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {item.solo} solo • {item.inPromos} in promos
                            </p>
                          </div>
                        </div>
                        <span className="font-title text-[16px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface whitespace-nowrap shrink-0">
                          {item.total} packs
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Top Promos Section */}
        {(filter === 'all' || filter === 'promos') && (
          <section aria-label="Top promotional bundles" className="flex flex-col gap-2.5">
            <h2 className="font-title text-[16px] font-semibold text-espresso dark:text-dark-on-surface">
              {t.topPromos}
            </h2>

            <div className="flex flex-col gap-2">
              {analytics.sortedPromos.map((pr, idx) => (
                <article
                  key={pr.id}
                  className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {idx === 0 || !pr.image ? (
                      <span className="w-10 h-10 rounded-xl bg-oat-cream/70 dark:bg-dark-surface-container-high flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px] text-espresso dark:text-dark-primary">
                          redeem
                        </span>
                      </span>
                    ) : (
                      <ResilientImage
                        src={pr.image}
                        alt={pr.name}
                        className="w-10 h-10 rounded-xl object-cover border border-light-outline-variant/50 dark:border-dark-outline-variant shrink-0"
                        fallbackIcon="redeem"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-espresso dark:text-dark-on-surface truncate">
                        {pr.name}
                      </p>
                      <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {pr.packsIncluded} packs included
                      </p>
                    </div>
                  </div>

                  <div className="text-end shrink-0">
                    <p className="text-[14px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface whitespace-nowrap">
                      {pr.ordersCount} orders
                    </p>
                    <p className="text-[12px] tabular-nums text-light-success dark:text-dark-success whitespace-nowrap">
                      {formatMADCompact(pr.revenue)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
