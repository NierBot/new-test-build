import { useState } from 'react';
import type { ManualLedgerEntry, Order } from '../types';
import {
  type LedgerPeriod,
  computeLedgerSummary,
  formatMADCompact,
} from '../utils/calculations';

interface ProfitLedgerScreenProps {
  orders: Order[];
  ledgerEntries: ManualLedgerEntry[];
  onOpenAddEntry: () => void;
  onDeleteManualEntry: (id: string) => void;
  t: Record<string, string>;
}

export function ProfitLedgerScreen({
  orders,
  ledgerEntries,
  onOpenAddEntry,
  onDeleteManualEntry,
  t,
}: ProfitLedgerScreenProps) {
  const [period, setPeriod] = useState<LedgerPeriod>('today');

  const summary = computeLedgerSummary(orders, ledgerEntries, period);

  // Merge orders & manual entries sorted chronologically (newest first)
  const combinedRows = [
    ...summary.filteredOrders.map((o) => ({
      kind: 'order' as const,
      id: o.id,
      createdAt: o.createdAt,
      displayTime: o.displayTime,
      order: o,
    })),
    ...summary.filteredManual.map((e) => ({
      kind: 'manual' as const,
      id: e.id,
      createdAt: e.createdAt,
      displayTime: e.displayTime,
      entry: e,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const periods: Array<{ id: LedgerPeriod; label: string }> = [
    { id: 'today', label: t.periodToday },
    { id: '7d', label: t.period7d },
    { id: '30d', label: t.period30d },
    { id: 'all', label: t.periodAll },
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Header */}
      <header className="pt-4 md:pt-2 pb-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-espresso dark:text-dark-primary">
            monitoring
          </span>
          <h1 className="font-headline text-[26px] leading-[32px] font-semibold tracking-[-0.25px] text-espresso dark:text-dark-on-surface">
            {t.ledgerTitle}
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenAddEntry}
          aria-label="Add manual income or expense entry"
          className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 md:px-4 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-roasted-cocoa dark:hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span className="hidden md:inline text-[13px] font-semibold">Manual Entry</span>
        </button>
      </header>

      {/* Period Filter Pills */}
      <div
        role="tablist"
        aria-label="Ledger period"
        className="grid grid-cols-4 md:inline-grid md:w-fit gap-1.5"
      >
        {periods.map((p) => {
          const active = period === p.id;
          return (
            <button
              key={p.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setPeriod(p.id)}
              className={`min-h-[38px] py-2 px-3 rounded-full text-[11px] font-semibold tracking-[0.25px] text-center whitespace-nowrap transition-colors ${
                active
                  ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant/60 dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* 2x2 Ledger Summary Cards (4 cols on desktop) */}
      <section
        aria-label="Profit summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-stretch"
      >
        <article className="h-full rounded-2xl bg-light-success-container/45 dark:bg-dark-success-container/75 border border-light-success/25 dark:border-dark-success/30 p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-light-success dark:text-dark-success">
              check_circle
            </span>
            <span className="text-[12px] text-light-on-success-container dark:text-dark-on-success-container">
              {t.collectedProfit}
            </span>
          </div>
          <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-success-container dark:text-dark-on-success-container">
            {formatMADCompact(summary.collectedProfit)}
          </p>
        </article>

        <article className="h-full rounded-2xl bg-light-warning-container/45 dark:bg-dark-warning-container/75 border border-light-warning/25 dark:border-dark-warning/30 p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-light-warning dark:text-dark-warning">
              schedule
            </span>
            <span className="text-[12px] text-light-on-warning-container dark:text-dark-on-warning-container">
              {t.pendingProfit}
            </span>
          </div>
          <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-warning-container dark:text-dark-on-warning-container">
            {formatMADCompact(summary.pendingProfit)}
          </p>
        </article>

        <article className="h-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-roasted-cocoa dark:text-dark-secondary">
              payments
            </span>
            <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.totalRevenue}
            </span>
          </div>
          <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatMADCompact(summary.totalRevenue)}
          </p>
        </article>

        <article className="h-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-espresso dark:text-dark-primary">
              receipt
            </span>
            <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.totalCosts}
            </span>
          </div>
          <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatMADCompact(summary.totalCosts)}
          </p>
        </article>
      </section>

      {/* Combined Ledger Entries */}
      <section aria-label="Transactions" className="flex flex-col gap-2.5">
        <header className="flex items-center justify-between gap-2">
          <h2 className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            {t.transactions}
          </h2>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.ordersManualEntries}
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {combinedRows.map((row) => {
            if (row.kind === 'order') {
              const o = row.order;
              const profit = o.totalRevenue - o.totalCost;
              const isPaid = o.stages.paid;
              return (
                <article
                  key={`o-${o.id}`}
                  className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isPaid
                          ? 'bg-oat-cream/60 dark:bg-dark-surface-container-high text-espresso dark:text-dark-primary'
                          : 'bg-light-warning-container/60 dark:bg-dark-warning-container text-light-warning dark:text-dark-warning'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {isPaid ? 'shopping_bag' : 'schedule'}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        Order {o.orderNumber} {!isPaid ? '(Pending)' : ''}
                      </p>
                      <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        Rev {Math.round(o.totalRevenue)} • Cost {Math.round(o.totalCost)} MAD
                      </p>
                    </div>
                  </div>
                  <div className="text-end shrink-0">
                    <p
                      className={`text-[14px] font-semibold tabular-nums whitespace-nowrap ${
                        isPaid
                          ? 'text-light-success dark:text-dark-success'
                          : 'text-light-warning dark:text-dark-warning'
                      }`}
                    >
                      +{formatMADCompact(profit)}
                    </p>
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {o.displayTime}
                    </p>
                  </div>
                </article>
              );
            }

            const e = row.entry;
            const isIncome = e.type === 'income';
            return (
              <article
                key={`m-${e.id}`}
                className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isIncome
                        ? 'bg-light-success-container/60 dark:bg-dark-success-container text-light-success dark:text-dark-success'
                        : 'bg-light-error-container/60 dark:bg-dark-error-container text-light-error dark:text-dark-error'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {isIncome ? 'storefront' : 'campaign'}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {e.title}
                    </p>
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {e.note}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-end">
                    <p
                      className={`text-[14px] font-semibold tabular-nums whitespace-nowrap ${
                        isIncome
                          ? 'text-light-success dark:text-dark-success'
                          : 'text-light-error dark:text-dark-error'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatMADCompact(e.amount)}
                    </p>
                    <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {e.displayTime}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteManualEntry(e.id)}
                    aria-label={`Delete ${e.title}`}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-light-outline dark:text-dark-outline hover:text-light-error dark:hover:text-dark-error hover:bg-light-error-container/30 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
