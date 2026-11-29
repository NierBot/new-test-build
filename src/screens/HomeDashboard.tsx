import { useState } from 'react';
import type { Order, ScreenId, StockItem } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { IMAGES, formatMADCompact } from '../utils/calculations';

interface HomeDashboardProps {
  orders: Order[];
  stockItems: StockItem[];
  onNavigate: (screen: ScreenId) => void;
  onOpenNewOrder: () => void;
  onOpenLowStockAlerts: () => void;
  onOpenStockFilterLow: () => void;
  onSelectOrder: (orderId: string) => void;
  t: Record<string, string>;
}

const WEEK_DAYS = [
  { day: 'Mon', dateKey: '2026-11-23' },
  { day: 'Tue', dateKey: '2026-11-24' },
  { day: 'Wed', dateKey: '2026-11-25' },
  { day: 'Thu', dateKey: '2026-11-26' },
  { day: 'Fri', dateKey: '2026-11-27' },
  { day: 'Sat', dateKey: '2026-11-28' },
  { day: 'Sun', dateKey: '2026-11-29' },
];

export function HomeDashboard({
  orders,
  stockItems,
  onNavigate,
  onOpenNewOrder,
  onOpenLowStockAlerts,
  onOpenStockFilterLow,
  onSelectOrder,
  t,
}: HomeDashboardProps) {
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(5);

  const todayOrders = orders.filter((o) => o.createdAt.startsWith('2026-11-29'));
  const todayRevenue = todayOrders.reduce((s, o) => s + o.totalRevenue, 0);
  const todayProfit = todayOrders.reduce((s, o) => s + (o.totalRevenue - o.totalCost), 0);
  const lowStockItems = stockItems.filter((item) => item.quantity < item.minThreshold);

  // Compute 7-day profit series from real orders
  const dailyData = WEEK_DAYS.map((wd) => {
    const dayOrders = orders.filter((o) => o.createdAt.startsWith(wd.dateKey));
    const profit = dayOrders.reduce((sum, o) => sum + (o.totalRevenue - o.totalCost), 0);
    return {
      ...wd,
      profit,
      count: dayOrders.length,
    };
  });

  const maxProfit = Math.max(2000, ...dailyData.map((d) => d.profit));
  const chartPoints = dailyData.map((d, i) => {
    const x = 36 + i * 46;
    const y = 92 - (d.profit / maxProfit) * 76;
    return { x, y, ...d };
  });

  const linePath = chartPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${chartPoints[chartPoints.length - 1].x},92 L${chartPoints[0].x},92 Z`;

  const peakPoint = chartPoints.reduce(
    (best, cur) => (cur.profit > best.profit ? cur : best),
    chartPoints[0]
  );

  const activePoint = hoveredDayIndex !== null ? chartPoints[hoveredDayIndex] : peakPoint;
  const recentOrders = orders.slice(0, 4);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Top Brand Header (Mobile matches Stitch; Desktop adds quick utility bar) */}
      <header className="pt-4 md:pt-2 pb-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 md:hidden">
          <div className="w-10 h-10 rounded-xl bg-oat-cream dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px] text-espresso dark:text-dark-primary">
              eco
            </span>
          </div>
          <div>
            <p className="font-headline text-[20px] leading-none font-semibold text-espresso dark:text-dark-on-surface">
              {t.brandShort}
            </p>
            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.brandFull}
            </p>
          </div>
        </div>

        <div className="hidden md:flex flex-col">
          <h1 className="font-headline text-[28px] leading-tight font-semibold text-espresso dark:text-dark-on-surface text-balance">
            {t.helloWarda}
          </h1>
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.businessOverview}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenLowStockAlerts}
            aria-label="Open low-stock notifications"
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toasted-almond"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {lowStockItems.length > 0 && (
              <span
                role="status"
                aria-label={`${lowStockItems.length} unread low stock alerts`}
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-light-error dark:bg-dark-error"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('more')}
            aria-label="Open settings"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toasted-almond"
          >
            <span className="material-symbols-outlined text-[20px]">settings</span>
          </button>
        </div>
      </header>

      {/* Greeting + Artisanal Granola Accent */}
      <section className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 md:p-5 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="md:hidden font-headline text-[28px] leading-[34px] font-semibold tracking-[-0.25px] text-espresso dark:text-dark-on-surface text-balance">
            {t.helloWarda}
          </h1>
          <p className="hidden md:block font-headline text-[22px] leading-[28px] font-semibold text-espresso dark:text-dark-on-surface">
            Small-Batch Production Overview
          </p>
          <p className="text-[14px] leading-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.businessOverview} · {todayOrders.length} active batches today
          </p>
        </div>
        <ResilientImage
          src={IMAGES.bowlHeader}
          alt="Artisanal honey almond granola bowl"
          className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-cover border border-light-outline-variant/60 dark:border-dark-outline-variant shrink-0"
          fallbackIcon="breakfast_dining"
        />
      </section>

      {/* 2x2 KPI Summary Grid (4 cols on desktop, 2 cols on mobile) */}
      <section
        aria-label="Today's summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-stretch"
      >
        {/* KPI 1: Today's Orders */}
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-start h-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 shadow-sm flex flex-col justify-between gap-2.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="w-8 h-8 rounded-lg bg-oat-cream/70 dark:bg-dark-surface-container-high flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px] text-espresso dark:text-dark-primary">
                inventory_2
              </span>
            </span>
            <span className="text-[11px] font-semibold tracking-[0.25px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.today}
            </span>
          </div>
          <div>
            <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {orders.length}
            </p>
            <p className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.todaysOrders}
            </p>
          </div>
        </button>

        {/* KPI 2: Order Revenue */}
        <button
          type="button"
          onClick={() => onNavigate('ledger')}
          className="text-start h-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 shadow-sm flex flex-col justify-between gap-2.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="w-8 h-8 rounded-lg bg-oat-cream/70 dark:bg-dark-surface-container-high flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px] text-roasted-cocoa dark:text-dark-secondary">
                payments
              </span>
            </span>
            <span className="text-[11px] font-semibold tracking-[0.25px] text-light-success dark:text-dark-success">
              +14%
            </span>
          </div>
          <div>
            <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatMADCompact(todayRevenue)}
            </p>
            <p className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.orderRevenue}
            </p>
          </div>
        </button>

        {/* KPI 3: Est. Net Profit */}
        <button
          type="button"
          onClick={() => onNavigate('ledger')}
          className="text-start h-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3.5 shadow-sm flex flex-col justify-between gap-2.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="w-8 h-8 rounded-lg bg-light-success-container/70 dark:bg-dark-success-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px] text-light-success dark:text-dark-success">
                trending_up
              </span>
            </span>
            <span className="text-[11px] font-semibold tracking-[0.25px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.estNet}
            </span>
          </div>
          <div>
            <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {formatMADCompact(todayProfit)}
            </p>
            <p className="text-[12px] leading-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.estNetProfit}
            </p>
          </div>
        </button>

        {/* KPI 4: Low Stock Alerts */}
        <button
          type="button"
          onClick={onOpenStockFilterLow}
          className="text-start h-full rounded-2xl bg-light-warning-container/50 dark:bg-dark-warning-container/70 border border-light-warning/30 dark:border-dark-warning/40 p-3.5 shadow-sm flex flex-col justify-between gap-2.5 hover:bg-light-warning-container/80 dark:hover:bg-dark-warning-container transition-colors duration-150"
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="w-8 h-8 rounded-lg bg-light-warning-container dark:bg-dark-warning-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px] text-light-warning dark:text-dark-warning">
                warning
              </span>
            </span>
            <span className="text-[11px] font-semibold tracking-[0.25px] text-light-warning dark:text-dark-warning">
              {t.action}
            </span>
          </div>
          <div>
            <p className="font-title text-[20px] leading-[26px] font-semibold tabular-nums text-light-on-warning-container dark:text-dark-on-warning-container">
              {lowStockItems.length}
            </p>
            <p className="text-[12px] leading-[16px] text-light-on-warning-container/90 dark:text-dark-on-warning-container">
              {t.lowStockAlerts}
            </p>
          </div>
        </button>
      </section>

      {/* Main Responsive Split: Chart + Shortcuts on Left, Recent Orders on Right (on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4 md:gap-6">
          {/* 7-Day Profit Trend Chart Card */}
          <section className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 shadow-sm flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {t.profitTrend7d}
                </h2>
                <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activePoint
                    ? `${activePoint.day} · ${activePoint.count} orders · ${t.paidPendingNet}`
                    : t.paidPendingNet}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shrink-0 whitespace-nowrap">
                <span className="text-[11px] font-semibold tabular-nums whitespace-nowrap">
                  {formatMADCompact(activePoint ? activePoint.profit : todayProfit)}
                </span>
              </span>
            </header>

            <div className="w-full pt-1">
              <svg
                viewBox="0 0 320 116"
                className="w-full h-32 md:h-44 overflow-visible"
                role="img"
                aria-label="Seven-day profit trend from Monday to Sunday"
              >
                <defs>
                  <linearGradient id="profitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A78D78" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#E1D4C2" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {/* Horizontal Grid Lines */}
                <line
                  x1="28"
                  y1="16"
                  x2="312"
                  y2="16"
                  className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <line
                  x1="28"
                  y1="54"
                  x2="312"
                  y2="54"
                  className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <line
                  x1="28"
                  y1="92"
                  x2="312"
                  y2="92"
                  className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
                  strokeWidth="1"
                />

                {/* Y-Axis Labels */}
                <text
                  x="0"
                  y="20"
                  className="fill-light-outline dark:fill-dark-outline"
                  fontFamily="Recursive, sans-serif"
                  fontSize="10"
                >
                  {(maxProfit / 1000).toFixed(1).replace(/\.0$/, '')}k
                </text>
                <text
                  x="0"
                  y="58"
                  className="fill-light-outline dark:fill-dark-outline"
                  fontFamily="Recursive, sans-serif"
                  fontSize="10"
                >
                  {(maxProfit / 2000).toFixed(1).replace(/\.0$/, '')}k
                </text>
                <text
                  x="6"
                  y="95"
                  className="fill-light-outline dark:fill-dark-outline"
                  fontFamily="Recursive, sans-serif"
                  fontSize="10"
                >
                  0
                </text>

                {/* Area & Trend Line */}
                <path d={areaPath} fill="url(#profitAreaGrad)" />
                <path
                  d={linePath}
                  fill="none"
                  className="stroke-roasted-cocoa dark:stroke-dark-secondary"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Interactive Data Points */}
                {chartPoints.map((pt, idx) => {
                  const isActive =
                    hoveredDayIndex !== null
                      ? hoveredDayIndex === idx
                      : pt.day === peakPoint.day;
                  return (
                    <g
                      key={pt.day}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDayIndex(idx)}
                      onClick={() => setHoveredDayIndex(idx)}
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5 : 3.5}
                        className={
                          isActive
                            ? 'fill-espresso dark:fill-dark-primary stroke-light-surface dark:stroke-dark-surface'
                            : 'fill-light-surface dark:fill-dark-surface stroke-roasted-cocoa dark:stroke-dark-secondary'
                        }
                        strokeWidth="2"
                      />
                      <text
                        x={pt.x}
                        y="110"
                        textAnchor="middle"
                        className={
                          isActive
                            ? 'fill-espresso dark:fill-dark-primary font-bold'
                            : 'fill-light-on-surface-variant dark:fill-dark-on-surface-variant'
                        }
                        fontFamily="Recursive, sans-serif"
                        fontSize="10"
                      >
                        {pt.day}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          {/* Shortcuts to Key Areas */}
          <section aria-label="Quick shortcuts" className="flex flex-col gap-2">
            <h2 className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              {t.quickShortcuts}
            </h2>
            <div className="grid grid-cols-3 gap-2 items-stretch">
              <button
                type="button"
                onClick={onOpenNewOrder}
                className="h-full min-h-[64px] rounded-xl bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary p-3 flex flex-col items-center justify-center gap-1 text-center hover:bg-roasted-cocoa dark:hover:opacity-90 transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
                <span className="text-[11px] font-semibold tracking-[0.25px] whitespace-nowrap">
                  {t.newOrder}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('pack-calculator')}
                className="h-full min-h-[64px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface p-3 flex flex-col items-center justify-center gap-1 text-center hover:bg-oat-cream/50 dark:hover:bg-dark-surface-container-high transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-[20px] text-roasted-cocoa dark:text-dark-secondary">
                  calculate
                </span>
                <span className="text-[11px] font-semibold tracking-[0.25px] whitespace-nowrap">
                  {t.packs}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('promos')}
                className="h-full min-h-[64px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface p-3 flex flex-col items-center justify-center gap-1 text-center hover:bg-oat-cream/50 dark:hover:bg-dark-surface-container-high transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-[20px] text-roasted-cocoa dark:text-dark-secondary">
                  redeem
                </span>
                <span className="text-[11px] font-semibold tracking-[0.25px] whitespace-nowrap">
                  {t.promos}
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Recent Orders List */}
        <section aria-label="Recent orders" className="lg:col-span-5 flex flex-col gap-2.5">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-title text-[16px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              {t.recentOrders}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-roasted-cocoa dark:text-dark-secondary hover:underline py-1"
            >
              <span className="text-[11px] font-semibold tracking-[0.25px]">{t.seeAll}</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </header>

          <div className="flex flex-col gap-2">
            {recentOrders.map((order) => {
              const isCompleted = order.stages.delivered && order.stages.paid;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order.id)}
                  className="w-full text-start rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant p-3 flex items-center justify-between gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-150"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ResilientImage
                      src={order.image || IMAGES.jarProduct}
                      alt={order.customerName}
                      className="w-12 h-12 rounded-xl object-cover border border-light-outline-variant/50 dark:border-dark-outline-variant shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-[13px] font-medium text-espresso dark:text-dark-on-surface">
                        {order.orderNumber}
                      </p>
                      <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {order.customerName} • {order.city}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[14px] font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                      {formatMADCompact(order.totalRevenue)}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                        isCompleted
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                      }`}
                    >
                      {isCompleted ? t.filterCompleted : t.filterInProgress}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
