import type { ScreenId } from '../types';

interface DesktopSidebarProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onOpenNewOrder: () => void;
  lowStockCount: number;
  labels: {
    brandShort: string;
    brandFull: string;
    home: string;
    orders: string;
    ledger: string;
    stock: string;
    more: string;
    packsCalculator: string;
    promosBundles: string;
    popularity: string;
    stockHistory: string;
    newOrder: string;
    kitchenOffers: string;
  };
}

export function DesktopSidebar({
  activeScreen,
  onNavigate,
  onOpenNewOrder,
  lowStockCount,
  labels,
}: DesktopSidebarProps) {
  const primaryItems: Array<{
    id: ScreenId;
    label: string;
    icon: string;
    badge?: number;
  }> = [
    { id: 'home', label: labels.home, icon: 'home' },
    { id: 'orders', label: labels.orders, icon: 'receipt_long' },
    { id: 'ledger', label: labels.ledger, icon: 'monitoring' },
    { id: 'stock', label: labels.stock, icon: 'inventory_2', badge: lowStockCount },
    { id: 'more', label: labels.more, icon: 'apps' },
  ];

  const kitchenTools: Array<{ id: ScreenId; label: string; icon: string }> = [
    { id: 'pack-calculator', label: labels.packsCalculator, icon: 'calculate' },
    { id: 'promos', label: labels.promosBundles, icon: 'redeem' },
    { id: 'popularity', label: labels.popularity, icon: 'star' },
    { id: 'stock-history', label: labels.stockHistory, icon: 'history' },
  ];

  return (
    <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 border-e border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container-low px-4 py-6 justify-between sticky top-0 h-screen">
      <div className="flex flex-col gap-6">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 text-start px-2 py-1 rounded-xl hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-oat-cream dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px] text-espresso dark:text-dark-primary">
              eco
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-headline text-[20px] leading-none font-semibold text-espresso dark:text-dark-on-surface truncate">
              {labels.brandShort}
            </p>
            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-1">
              {labels.brandFull}
            </p>
          </div>
        </button>

        {/* Primary Action */}
        <button
          type="button"
          onClick={onOpenNewOrder}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-roasted-cocoa dark:hover:opacity-90 font-semibold text-[14px] transition-colors whitespace-nowrap shrink-0 shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
          <span>{labels.newOrder}</span>
        </button>

        {/* Main Navigation */}
        <nav aria-label="Desktop primary navigation" className="flex flex-col gap-1">
          {primaryItems.map((item) => {
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-[14px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-oat-cream/80 dark:bg-dark-surface-container-high text-espresso dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-espresso dark:hover:text-dark-on-surface'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 ${
                      active ? 'material-symbols-filled' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-[11px] font-semibold tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Kitchen & Tools */}
        <div className="flex flex-col gap-1.5 pt-3 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
          <p className="px-3 text-[11px] font-semibold tracking-[0.25px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {labels.kitchenOffers}
          </p>
          {kitchenTools.map((tool) => {
            const active = activeScreen === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-3 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-oat-cream/80 dark:bg-dark-surface-container-high text-espresso dark:text-dark-primary font-semibold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-espresso dark:hover:text-dark-on-surface'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    active ? 'material-symbols-filled' : ''
                  }`}
                >
                  {tool.icon}
                </span>
                <span className="truncate">{tool.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-3 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <p className="font-semibold text-espresso dark:text-dark-on-surface">Small-Batch Kitchen</p>
        <p className="mt-0.5">Casablanca • Local Persistence</p>
      </div>
    </aside>
  );
}
