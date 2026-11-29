import { useState } from 'react';
import type { StockHistoryEntry } from '../types';
import { formatStockQty } from '../utils/calculations';

interface StockHistoryScreenProps {
  history: StockHistoryEntry[];
  onBack: () => void;
  t: Record<string, string>;
}

type HistoryFilter = 'all' | 'deduction' | 'restock' | 'restore';

export function StockHistoryScreen({
  history,
  onBack,
  t,
}: StockHistoryScreenProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const filtered = history.filter((h) => {
    if (filter === 'all') return true;
    if (filter === 'restock') return h.type === 'restock' || h.type === 'adjustment';
    return h.type === filter;
  });

  return (
    <div className="flex flex-col gap-4 pb-6">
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
            {t.stockHistory}
          </h1>
        </div>
        <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-oat-cream/70 dark:bg-dark-surface-container-high text-espresso dark:text-dark-primary whitespace-nowrap shrink-0 tabular-nums">
          {history.length} events
        </span>
      </header>

      <div
        role="tablist"
        aria-label="Filter stock history"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
      >
        {(
          [
            { id: 'all', label: t.all },
            { id: 'deduction', label: 'Deductions' },
            { id: 'restock', label: 'Restocks' },
            { id: 'restore', label: 'Restorations' },
          ] as Array<{ id: HistoryFilter; label: string }>
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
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

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-8 text-center">
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No stock events in this category yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filtered.map((entry) => {
            const isPositive = entry.delta >= 0;
            const icon =
              entry.type === 'deduction'
                ? 'remove_shopping_cart'
                : entry.type === 'restore'
                ? 'undo'
                : 'add_box';

            return (
              <article
                key={entry.id}
                className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isPositive
                        ? 'bg-light-success-container/60 dark:bg-dark-success-container text-light-success dark:text-dark-success'
                        : 'bg-light-warning-container/60 dark:bg-dark-warning-container text-light-warning dark:text-dark-warning'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{icon}</span>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {entry.stockItemName}
                    </p>
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {entry.reason}
                    </p>
                  </div>
                </div>
                <div className="text-end shrink-0">
                  <p
                    className={`text-[14px] font-semibold tabular-nums whitespace-nowrap ${
                      isPositive
                        ? 'text-light-success dark:text-dark-success'
                        : 'text-light-warning dark:text-dark-warning'
                    }`}
                  >
                    {isPositive ? '+' : '-'}
                    {formatStockQty(Math.abs(entry.delta), entry.unit)}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    {entry.displayTime}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
