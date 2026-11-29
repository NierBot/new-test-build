import { useMemo, useState } from 'react';
import type { LanguageCode, Order, OrderStages } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { IMAGES, buildOrderInstagramDM, formatMADCompact } from '../utils/calculations';

type OrderFilter = 'all' | 'in_progress' | 'baking' | 'unpaid' | 'completed';

interface OrdersScreenProps {
  orders: Order[];
  language: LanguageCode;
  highlightedOrderId?: string | null;
  onOpenNewOrder: () => void;
  onToggleStage: (orderId: string, stage: keyof OrderStages) => void;
  onToggleStockDeduction: (orderId: string) => void;
  onShowToast: (msg: string) => void;
  t: Record<string, string>;
}

export function OrdersScreen({
  orders,
  language,
  highlightedOrderId,
  onOpenNewOrder,
  onToggleStage,
  onToggleStockDeduction,
  onShowToast,
  t,
}: OrdersScreenProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrderFilter>('all');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (q) {
        const match =
          order.customerName.toLowerCase().includes(q) ||
          order.handle.toLowerCase().includes(q) ||
          order.orderNumber.toLowerCase().includes(q) ||
          order.city.toLowerCase().includes(q);
        if (!match) return false;
      }

      const isCompleted = order.stages.delivered && order.stages.paid;
      if (filter === 'completed') return isCompleted;
      if (filter === 'in_progress') return !isCompleted;
      if (filter === 'baking') return order.stages.baking && !order.stages.packed;
      if (filter === 'unpaid') return !order.stages.paid;
      return true;
    });
  }, [orders, search, filter]);

  const handleCopyDM = async (order: Order) => {
    const dm = buildOrderInstagramDM(order, language);
    try {
      await navigator.clipboard.writeText(dm);
      onShowToast(`${t.copiedToast}: ${order.orderNumber} IG DM`);
    } catch {
      onShowToast(`${t.copiedToast}: ${order.orderNumber} IG DM`);
    }
  };

  const tabs: Array<{ id: OrderFilter; label: string }> = [
    { id: 'all', label: `${t.filterAll} (${orders.length})` },
    { id: 'in_progress', label: t.filterInProgress },
    { id: 'baking', label: t.filterBaking },
    { id: 'unpaid', label: t.filterUnpaid },
    { id: 'completed', label: t.filterCompleted },
  ];

  return (
    <div className="flex flex-col gap-3.5 md:gap-5">
      {/* Top Screen Header */}
      <header className="pt-4 md:pt-2 pb-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-espresso dark:text-dark-primary">
            inventory_2
          </span>
          <h1 className="font-headline text-[26px] leading-[32px] font-semibold tracking-[-0.25px] text-espresso dark:text-dark-on-surface">
            {t.ordersTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenNewOrder}
          aria-label="Create new order"
          className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 md:px-4 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-roasted-cocoa dark:hover:opacity-90 transition-colors duration-150 whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span className="hidden md:inline text-[13px] font-semibold">{t.newOrder}</span>
        </button>
      </header>

      {/* Search & Filter Row */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <span className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search orders by customer, handle, order number, or city"
            placeholder={t.searchOrdersPlaceholder}
            className="w-full ps-10 pe-4 py-2.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[14px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-2 focus:ring-toasted-almond"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter orders by status"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
        >
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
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
      </div>

      {/* Order Cards Grid */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-8 text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[32px] text-light-outline dark:text-dark-outline">
            receipt_long
          </span>
          <p className="font-title text-[16px] font-semibold text-espresso dark:text-dark-on-surface">
            No matching orders
          </p>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Try clearing your search or create a new customer order.
          </p>
        </div>
      ) : (
        <section
          aria-label="Order list"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4"
        >
          {filteredOrders.map((order) => {
            const netProfit = order.totalRevenue - order.totalCost;
            const isHighlighted = highlightedOrderId === order.id;

            const stageButtons: Array<{
              key: keyof OrderStages;
              label: string;
              activeClass: string;
            }> = [
              {
                key: 'baking',
                label: t.stageBaking,
                activeClass:
                  'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container',
              },
              {
                key: 'packed',
                label: t.stagePacked,
                activeClass:
                  'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container',
              },
              {
                key: 'delivered',
                label: t.stageDelivered,
                activeClass:
                  'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container',
              },
              {
                key: 'paid',
                label: t.stagePaid,
                activeClass:
                  'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container',
              },
            ];

            return (
              <article
                key={order.id}
                className={`rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border p-3.5 shadow-sm flex flex-col justify-between gap-3 transition-colors ${
                  isHighlighted
                    ? 'border-roasted-cocoa dark:border-dark-primary ring-2 ring-toasted-almond/40'
                    : 'border-light-outline-variant/60 dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <header className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ResilientImage
                        src={order.image || IMAGES.jarProduct}
                        alt={order.customerName}
                        className="w-12 h-12 rounded-xl object-cover border border-light-outline-variant/50 dark:border-dark-outline-variant shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-mono text-[13px] font-medium text-espresso dark:text-dark-primary">
                          {order.orderNumber}
                        </p>
                        <p className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                          {order.customerName}
                        </p>
                        <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {order.handle} • {order.city}
                        </p>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <p className="font-title text-[16px] leading-[22px] font-semibold tabular-nums text-espresso dark:text-dark-on-surface whitespace-nowrap">
                        {formatMADCompact(order.totalRevenue)}
                      </p>
                      <p
                        className={`text-[12px] tabular-nums whitespace-nowrap ${
                          order.stages.paid
                            ? 'text-light-success dark:text-dark-success'
                            : 'text-light-warning dark:text-dark-warning'
                        }`}
                      >
                        +{formatMADCompact(netProfit).replace(' MAD', '')} MAD{' '}
                        {order.stages.paid ? 'net' : 'est.'}
                      </p>
                    </div>
                  </header>

                  {/* Line Items Summary */}
                  <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {order.items.map((it) => `${it.quantity}× ${it.name}`).join(' · ')}
                  </p>

                  {/* 4 Order Stage Toggles */}
                  <div
                    className="grid grid-cols-4 gap-1.5"
                    role="group"
                    aria-label={`Order stages for ${order.orderNumber}`}
                  >
                    {stageButtons.map((st) => {
                      const pressed = order.stages[st.key];
                      return (
                        <button
                          key={st.key}
                          type="button"
                          aria-pressed={pressed}
                          onClick={() => onToggleStage(order.id, st.key)}
                          className={`min-h-[34px] py-1 px-1 rounded-full text-[11px] font-semibold text-center whitespace-nowrap transition-colors ${
                            pressed
                              ? st.activeClass
                              : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-oat-cream/60 dark:hover:bg-dark-surface-bright'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Footer Actions */}
                <footer className="flex items-center gap-2 pt-2.5 border-t border-light-outline-variant/40 dark:border-dark-outline-variant">
                  <button
                    type="button"
                    onClick={() => handleCopyDM(order)}
                    className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-[11px] font-semibold whitespace-nowrap hover:bg-light-surface-container dark:hover:bg-dark-surface-bright transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      send
                    </span>
                    <span>{t.copyIgDm}</span>
                  </button>

                  {order.stockDeducted ? (
                    <button
                      type="button"
                      onClick={() => onToggleStockDeduction(order.id)}
                      className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-oat-cream/70 dark:bg-dark-surface-container-highest text-espresso dark:text-dark-primary text-[11px] font-semibold whitespace-nowrap hover:bg-oat-cream dark:hover:bg-dark-surface-bright transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {order.stages.delivered ? 'undo' : 'check_circle'}
                      </span>
                      <span>
                        {order.stages.delivered ? t.restoreStock : t.deducted}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleStockDeduction(order.id)}
                      className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold whitespace-nowrap hover:bg-roasted-cocoa dark:hover:opacity-90 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        inventory_2
                      </span>
                      <span>{t.deductStock}</span>
                    </button>
                  )}
                </footer>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
